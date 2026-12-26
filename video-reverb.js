// Shared by the live AudioWorklet and the streaming encoder. All state is per clip.
export function reverbLevel(value){
  return Number.isFinite(value)?Math.min(40,Math.max(0,Math.round(value))):0;
}

function delay(frames){
  const buffer=new Float32Array(frames);
  let pos=0;
  return value=>{
    const out=buffer[pos];
    buffer[pos]=value;
    if(++pos===frames)pos=0;
    return out;
  };
}

export function guitarRoom(rate,channel){
  // Keep the pluck clear, then diffuse four damped reflections per channel.
  const offset=channel%2?0.73:0;
  const samples=ms=>Math.max(1,Math.round(rate*ms/1000));
  const pre=delay(samples(18));
  const damping=Math.exp(-2*Math.PI*4600/rate);
  const bass=Math.exp(-2*Math.PI*105/rate);
  let low=0;
  function comb(ms){
    const length=samples(ms+offset);
    const line=delay(length-1);
    const feedback=Math.pow(.001,length/(rate*1.45));
    let previous=0;
    return x=>{
      const echo=line(x+previous*feedback);
      previous=damping*previous+(1-damping)*echo;
      return echo;
    };
  }
  function diffuser(ms){
    const line=delay(samples(ms+offset)-1);
    let previous=0;
    return x=>{
      const y=previous-.55*x;
      previous=line(x+.55*y);
      return y;
    };
  }
  const a=comb(25.31),b=comb(31.73),c=comb(37.13),d=comb(43.67);
  const diffuse1=diffuser(5.17),diffuse2=diffuser(2.39),diffuse3=diffuser(1.37);
  return (input,output,percent)=>{
    const wet=percent/100;
    for(let i=0;i<input.length;i++){
      const dry=input[i];
      low=bass*low+(1-bass)*dry;
      const x=pre(dry-low);
      const tail=diffuse3(diffuse2(diffuse1((a(x)+b(x)+c(x)+d(x))*.35)));
      const y=dry*(1-.35*wet)+tail*wet;
      // Soft knee for occasional overlapping peaks, leaving quieter notes linear.
      output[i]=Math.abs(y)<=.94?y:Math.sign(y)*(.94+.06*Math.tanh((Math.abs(y)-.94)/.06));
    }
  };
}

if(typeof registerProcessor==='function'){
  registerProcessor('guitar-room',class extends AudioWorkletProcessor{
    constructor(options){
      super();
      this.level=options.processorOptions.level;
      this.rooms=[];
      this.port.onmessage=({data})=>{
        if(data.reset||!data.level)this.rooms=[];
        this.level=data.level;
      };
    }
    process([input],[output]){
      for(let ch=0;ch<output.length;ch++){
        const src=input[ch]||input[0];
        if(!src)continue;
        if(!this.level)output[ch].set(src);
        else (this.rooms[ch]??=guitarRoom(sampleRate,ch))(src,output[ch],this.level);
      }
      return true;
    }
  });
}

export function guitarPreview(player,onUnavailable){
  let context,ready,node,source,level=0,failed=false,closed=false;
  function update(value,reset=false){
    level=reverbLevel(value);
    node?.port.postMessage({level,reset});
    if(failed)onUnavailable(level>0);
  }
  function fallback(){
    if(closed||failed)return;
    failed=true;
    if(source){
      source.disconnect();
      node?.disconnect();
      source.connect(context.destination);
    }
    onUnavailable(level>0);
  }
  function start(){
    if(closed||(!level&&!context))return;
    try{
      context??=new AudioContext({latencyHint:'interactive'});
      context.resume().catch(fallback);
      if(!ready&&!failed){
        ready=context.audioWorklet.addModule(import.meta.url).then(()=>{
          if(closed||failed)return;
          node=new AudioWorkletNode(context,'guitar-room',{outputChannelCount:[2],processorOptions:{level}});
          node.onprocessorerror=fallback;
          node.connect(context.destination);
          source=context.createMediaElementSource(player);
          source.connect(node);
        }).catch(fallback);
      }
      return ready;
    }catch{fallback();}
  }
  player.addEventListener('play',start);
  player.addEventListener('pause',()=>{
    if(!closed&&player.paused)context?.suspend().catch(()=>{});
  });
  player.addEventListener('seeking',()=>update(level,true));
  return {update,start,close(){
    closed=true;
    source?.disconnect();
    node?.disconnect();
    context?.close().catch(()=>{});
  }};
}
