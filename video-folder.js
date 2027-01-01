// The browser writes only to a folder the operator selects. The desktop OneDrive app syncs it.
import {safeName} from './video-editor.js?v=20261226-2';

export function videoLink(url){
  let u;
  try { u=new URL(url.trim()); } catch { return null; }
  if(u.protocol!=='https:' || u.username || u.password || u.port || u.href.length>4096) return null;
  const h=u.hostname;
  let id;
  if(h==='youtu.be'){
    id=u.pathname.match(/^\/([\w-]{11})\/?$/)?.[1];
  }else if(['www.youtube.com','youtube.com','m.youtube.com','music.youtube.com'].includes(h)){
    id=u.pathname==='/watch' && u.searchParams.getAll('v').length===1
      ?u.searchParams.get('v'):u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{11})\/?$/)?.[1];
  }else if(h==='studio.youtube.com'){
    id=u.pathname.match(/^\/video\/([\w-]{11})\/edit\/?$/)?.[1];
  }
  if(id && /^[\w-]{11}$/.test(id))
    return {provider:'YouTube',url:'https://www.youtube.com/watch?v='+id};
  if(h==='drive.google.com' && (u.pathname.startsWith('/file/d/') || u.searchParams.has('id')))
    return {provider:'Google Drive',url:u.href};
  if((h==='1drv.ms'||h==='onedrive.live.com'||h==='onedrive.com'||h.endsWith('.sharepoint.com')) &&
    (u.pathname!=='/'||u.search)) return {provider:'OneDrive',url:u.href};
  return null;
}

// Keep the original Drive reference for sync and for switching playback back.
export function playbackLink(video){
  if(!video?.youtubeUrl)return videoLink(video?.url);
  const ref=videoLink(video.youtubeUrl);
  return ref?.provider==='YouTube'?ref:null;
}

export function videoRecord(prior,fields,ref){
  const source=videoLink(prior?.url);
  const keepSource=source && source.provider!=='YouTube' && ref.provider==='YouTube';
  if(keepSource)return {...prior,...fields,youtubeUrl:ref.url};
  const record={...(source?.url===ref.url?prior:{}),...fields,url:ref.url};
  delete record.youtubeUrl;
  return record;
}

export const videoFile=name=>/\.(mp4|webm|mov|m4v|mkv|avi|wmv|mts|m2ts)$/i.test(name);
export function eventFolder(path){
  return typeof path==='string'&&path.split('/').every(part=>part.trim()&&
    !/[\\]|^[.~]|원본|비공개|백업|(?:^|[\s_.-])(?:originals?|private|backups?|raw)(?:$|[\s_.-])/i.test(part));
}
// Keep old pending entries in 편집본 working while distinguishing identical names in other folders.
const clipPath=(folder,name)=>folder==='편집본'?name:folder+'/'+name;
export function clipDetails(path){
  const parts=path.split('/');
  const base=parts.pop().replace(/\.[^.]+$/,'').replace(/^[a-f0-9-]{8,16} /i,'');
  const event=parts.reverse().find(part=>/^\d{8}[-_ ]/.test(part));
  const folder=event||parts.find(part=>part!=='편집본'&&!/^\d{4}년?$/.test(part));
  const data={};
  if(folder)data.title=folder.replace(/^\d{8}[-_ ]+/,'').trim().slice(0,90);
  const stamp=event?.slice(0,8)||base.match(/^\d{4}-\d\d-\d\d /)?.[0].trim().replaceAll('-','');
  if(stamp){
    const date=stamp.slice(0,4)+'-'+stamp.slice(4,6)+'-'+stamp.slice(6);
    if(Number.isFinite(Date.parse(date))&&new Date(date).toISOString().startsWith(date))data.date=date;
  }
  const fields=base.replace(/^\d{4}-\d\d-\d\d\s+/,'').split(' - ');
  if(fields.length>1){data.performer=fields.shift().trim();data.song=fields.join(' - ').trim();}
  return data;
}

export class OneDriveFolder {
  folder='편집본';
  async folders(){
    const found=['편집본'];
    // Only walk the dedicated root, never an unrelated folder selected by mistake.
    if(this.root.name!=='교하성당 클래식기타반 연주영상')return found;
    async function walk(dir,prefix=''){
      for await(const [name,handle] of dir.entries()){
        if(handle.kind!=='directory'||!eventFolder(name))continue;
        const path=prefix+name;
        if(path!=='편집본')found.push(path);
        await walk(handle,path+'/');
      }
    }
    await walk(this.root);
    return found;
  }
  async directory(folder,create=false){
    if(folder!=='원본'&&!eventFolder(folder))throw Error('저장 폴더를 확인하세요.');
    let dir=this.root;
    for(const part of folder.split('/'))dir=await dir.getDirectoryHandle(part,{create});
    return dir;
  }
  async connect(){
    if(!window.showDirectoryPicker) throw Error('PC Chrome 또는 Edge에서 OneDrive 폴더를 선택해 주세요. 다른 환경에서는 편집본을 내려받아 올린 뒤 링크를 등록할 수 있습니다.');
    const dir=await window.showDirectoryPicker({mode:'readwrite',id:'khcg-onedrive'});
    if(['원본','편집본'].includes(dir.name)) throw Error('원본과 편집본을 함께 담은 상위 폴더를 선택하세요.');
    this.root=dir;
    this.folder='편집본';
  }
  async files(){
    const files=[];
    for(const folder of ['원본',this.folder]){
      let dir;
      try{dir=await this.directory(folder);}
      catch(e){if(e.name==='NotFoundError')continue;throw e;}
      for await(const [name,handle] of dir.entries()){
        if(handle.kind!=='file'||!videoFile(name)) continue;
        const file=await handle.getFile();
        files.push({name:folder==='원본'?name:clipPath(folder,name),size:file.size,handle,original:folder==='원본'});
      }
    }
    return files;
  }
  async write(file,original,progress,signal){
    if(!this.root) throw Error('먼저 OneDrive에서 공유되지 않은 전용 폴더를 선택해 주세요.');
    const folder=original?'원본':this.folder;
    const dir=await this.directory(folder,original||folder==='편집본');
    // Avoid overwriting even when two players have the same name and program.
    const name=crypto.randomUUID().slice(0,16)+' '+safeName(file.name.replace(/\.[^.]+$/,''))+
      (file.name.match(/\.[a-z0-9]{1,8}$/i)?.[0]||'');
    const handle=await dir.getFileHandle(name,{create:true});
    let bytes=0;
    try{
      const counter=new TransformStream({transform(block,controller){
        bytes+=block.byteLength;
        progress(bytes/file.size);
        controller.enqueue(block);
      }});
      await file.stream().pipeThrough(counter).pipeTo(await handle.createWritable(),{signal});
      if((await handle.getFile()).size!==file.size) throw Error('편집본 크기가 일치하지 않습니다.');
      return original?name:clipPath(folder,name);
    }catch(e){
      await dir.removeEntry(name).catch(()=>{});
      throw e;
    }
  }
}

// A local helper reads only cloud metadata. Never use temporary download URLs
// or import a whole folder without an explicit publishing request.
export async function readLinks(root,now=Date.now()){
  let handle;
  try{handle=await root.getFileHandle('khcg-onedrive-links.json');}
  catch(e){if(e.name==='NotFoundError')return {state:'offline'};throw e;}
  return readLinkFile(await handle.getFile(),now);
}
export async function readLinkFile(file,now=Date.now()){
  if(file.size>8*1024*1024)throw Error('OneDrive 연결 정보를 확인해 주세요.');
  const index=JSON.parse(await file.text());
  if(![1,2].includes(index?.version) || !Array.isArray(index.files) || !Number.isFinite(index.checkedAt) ||
     Math.abs(now-index.checkedAt)>7*60*1000)return {state:'offline'};
  const folders=new Map();
  if(index.version===2)for(const f of index.folders||[]){
    if(eventFolder(f?.path))folders.set(f.path,f.state);
  }
  if(index.state!=='ready')return {state:index.state==='private'?'private':'review',folders};
  const links=new Map();
  for(const item of index.files){
    const folder=index.version===1?'편집본':item?.folder;
    if(index.version===2&&folders.get(folder)!=='ready')continue;
    if(typeof item?.name!=='string'||/[/\\]/.test(item.name)||!videoFile(item.name))continue;
    const ref=videoLink(item.url);
    if(ref?.provider!=='OneDrive' || typeof item.id!=='string' || !/^[A-Za-z0-9!_-]{1,200}$/.test(item.id) ||
       !Number.isSafeInteger(item.size) || item.size<=0 || typeof item.name!=='string')continue;
    if([...new URL(item.url).searchParams.keys()].some(k=>/^(authkey|access_token|tempauth|sig)$/i.test(k)))continue;
    const name=clipPath(folder,item.name);
    links.set(name,{...item,folder,name,url:ref.url});
  }
  return {state:'ready',links,folders,checkedAt:index.checkedAt};
}

export async function linkedOneDriveFile(one,record){
  if(one.root?.name!=='교하성당 클래식기타반 연주영상'||videoLink(record?.url)?.provider!=='OneDrive')return null;
  const index=await readLinks(one.root);
  if(index.state!=='ready')return null;
  const matches=[...index.links.values()].filter(item=>
    record.oneDriveId?item.id===record.oneDriveId:item.url===record.url);
  if(matches.length!==1)return null;
  const item=matches[0];
  if(record.size && record.size!==item.size)return null;
  const folder=await one.directory(item.folder);
  const handle=await folder.getFileHandle(item.name.split('/').pop());
  const file=await handle.getFile();
  return file.size===item.size?{file,path:item.folder+'/'+file.name}:null;
}

export function matchingPost(index,request){
  const item=index.links?.get(request.name);
  if(index.state!=='ready'||!item || item.size!==request.size || !request.performer || !request.song || !request.date || !request.title) return null;
  const {date,title,performer,song,start,duration,size}=request;
  const data={date,title,performer,song,size,url:item.url,oneDriveId:item.id};
  if(request.category)data.category=request.category;
  if(Number.isFinite(start))data.start=start;
  if(Number.isFinite(duration))data.duration=duration;
  return {key:'one-'+item.id.replaceAll('_','__').replaceAll('!','_b'),data};
}
