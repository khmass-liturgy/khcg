// Disk-backed clip renderer. Only a single output is staged at a time.
import { guitarRoom, reverbLevel, clipVolume } from './video-reverb.js?v=20261226-7';

function audioEffect(m,level,volume){
  const rooms=[];
  return sample=>{
    const {sampleRate,numberOfChannels,numberOfFrames,timestamp}=sample;
    const data=new Float32Array(numberOfChannels*numberOfFrames);
    for(let ch=0;ch<numberOfChannels;ch++){
      const plane=data.subarray(ch*numberOfFrames,(ch+1)*numberOfFrames);
      sample.copyTo(plane,{format:'f32-planar',planeIndex:ch});
      const mix=rooms[ch]??=guitarRoom(sampleRate,ch);
      mix(plane,plane,level,volume);
    }
    return new m.AudioSample({format:'f32-planar',data,sampleRate,numberOfChannels,timestamp});
  };
}

export function seconds(text){
  const value=String(text).trim();
  if(!/^(?:\d+:){0,2}\d+(?:\.\d{1,3})?$/.test(value)) return NaN;
  const parts=value.split(':').map(Number);
  if(parts.slice(1).some(x=>x>=60)) return NaN;
  return parts.reduce((sum,x)=>sum*60+x,0);
}
export function stamp(seconds){
  const ms=Math.round(seconds*1000);
  const pad=n=>String(n).padStart(2,'0');
  return [Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(pad).join(':')+
    (ms%1000 ? '.'+String(ms%1000).padStart(3,'0') : '');
}
export function safeName(text){
  return text.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').trim().slice(0,150);
}
export async function tempFile(){
  if(!navigator.storage?.getDirectory) throw Error('임시 디스크를 사용할 수 없습니다. 최신 PC Chrome 또는 Edge에서 열어 주세요.');
  const root=await navigator.storage.getDirectory();
  const dir=await root.getDirectoryHandle('khcg-video-cache',{create:true});
  const key=Date.now()+'-'+crypto.randomUUID();
  for await(const name of dir.keys()){
    if(Number(name.split('-')[0]) < Date.now()-86400000) await dir.removeEntry(name).catch(()=>{});
  }
  const handle=await dir.getFileHandle(key,{create:true});
  return {handle, remove:()=>dir.removeEntry(key).catch(()=>{})};
}

// Offsets are fractions of the output frame, independent of preview size or export quality.
export function framing({zoom=1,x=0,y=0}={}){
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  zoom=Number.isFinite(zoom)?clamp(Math.round(zoom*100)/100,0.5,4):1;
  const edge=Math.abs(zoom-1)/2;
  const offset=n=>edge&&Number.isFinite(n)?clamp(n,-edge,edge):0;
  return {zoom,x:offset(x),y:offset(y)};
}

export const CAPTION_SECONDS=20;
export function showCaption(clip,elapsed){
  return clip.always || elapsed<CAPTION_SECONDS;
}

function captionPainter(clip,width,height){
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  const ctx=canvas.getContext('2d',{alpha:false});
  const unit=Math.min(width,height)/720;
  const left=36*unit;
  const {zoom,x,y}=framing(clip.frame);
  const dx=width*((1-zoom)/2+x),dy=height*((1-zoom)/2+y);
  let first;
  return sample=>{
    first ??= sample.timestamp;
    if(zoom<1){
      ctx.fillStyle='#000';
      ctx.fillRect(0,0,width,height);
    }
    sample.draw(ctx,dx,dy,width*zoom,height*zoom);
    if(showCaption(clip,sample.timestamp-first)){
      const y=height-118*unit;
      ctx.fillStyle='rgba(19, 20, 17, .80)';
      ctx.fillRect(left,y,width-2*left,118*unit);
      ctx.fillStyle='#efc57c';
      ctx.fillRect(left,y,5*unit,118*unit);
      ctx.font='bold '+(36*unit)+'px "Malgun Gothic", sans-serif';
      ctx.fillText(clip.performer,left+26*unit,y+48*unit,width-2*left-52*unit);
      ctx.font=(28*unit)+'px "Malgun Gothic", sans-serif';
      ctx.fillStyle='#fffdf6';
      ctx.fillText(clip.song,left+26*unit,y+92*unit,width-2*left-52*unit);
    }
    return canvas;
  };
}

export async function renderClip(source,clip,quality,progress,signal){
  const m=await import('./vendor/mediabunny/mediabunny.min.mjs');
  const input=new m.Input({formats:m.ALL_FORMATS,source:new m.BlobSource(source)});
  let temp,stream,conversion;
  const stop=()=>conversion?.cancel().catch(()=>{});
  try{
    const video=await input.getPrimaryVideoTrack(), audio=await input.getPrimaryAudioTrack();
    if(!video || !await video.canDecode() || (audio && !await audio.canDecode()))
      throw Error('이 브라우저에서 원본을 해독할 수 없습니다. H.264/AAC 방식의 MP4를 권장합니다.');
    const w=await video.getDisplayWidth(), h=await video.getDisplayHeight();
    const factor=Math.min(1,quality/Math.min(w,h),Math.round(quality*16/9)/Math.max(w,h));
    const even=n=>Math.max(2,Math.round(n*factor/2)*2);
    const width=even(w),height=even(h);
    const bitrate=quality===720?2500000:5000000;
    const mp4=await m.canEncodeVideo('avc',{width,height,bitrate}) &&
      (!audio || await m.canEncodeAudio('aac',{numberOfChannels:2,sampleRate:48000,bitrate:160000}));
    const type=mp4?'video/mp4':'video/webm';
    const name=safeName(clip.date+' '+clip.performer+' - '+clip.song)+(mp4?'.mp4':'.webm');
    signal.throwIfAborted();
    temp=await tempFile();
    stream=await temp.handle.createWritable();
    const output=new m.Output({
      format:mp4?new m.Mp4OutputFormat({fastStart:false}):new m.WebMOutputFormat(),
      target:new m.StreamTarget(stream,{chunked:true, chunkSize:4*1024*1024})
    });
    const level=reverbLevel(clip.reverb),volume=clipVolume(clip.volume);
    conversion=await m.Conversion.init({
      input,output,tracks:'primary',tags:{},trim:{start:clip.start,end:clip.end},
      video:{width,height,fit:'contain',codec:mp4?'avc':'vp9',bitrate,
        process:captionPainter(clip,width,height),forceTranscode:true},
      audio:{codec:mp4?'aac':'opus',bitrate:160000,sampleRate:48000,numberOfChannels:2,forceTranscode:true,
        process:audio&&(level||volume!==100)?audioEffect(m,level,volume):undefined}
    });
    if(!conversion.isValid || !conversion.utilizedTracks.includes(video) ||
      (audio && !conversion.utilizedTracks.includes(audio)))
      throw Error('영상 또는 소리 변환이 지원되지 않습니다. 최신 PC Chrome 또는 Edge에서 시도해 주세요.');
    signal.throwIfAborted();
    signal.addEventListener('abort',stop,{once:true});
    conversion.onProgress=progress;
    await conversion.execute();
    signal.throwIfAborted();
    const blob=await temp.handle.getFile();
    if(!blob.size) throw Error('편집 결과가 비어 있습니다. 구간을 확인해 주세요.');
    return {file:new File([blob],name,{type}), remove:temp.remove};
  }catch(err){
    if(stream && !stream.locked) await stream.abort().catch(()=>{});
    if(temp) await temp.remove();
    throw err;
  }finally{
    signal.removeEventListener('abort',stop);
    input.dispose();
  }
}
