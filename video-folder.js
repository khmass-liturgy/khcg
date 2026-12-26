// The browser writes only to a folder the operator selects. The desktop OneDrive app syncs it.
import {safeName} from './video-editor.js?v=20261226-2';

export function videoLink(url){
  let u;
  try { u=new URL(url.trim()); } catch { return null; }
  if(u.protocol!=='https:' || u.username || u.password || u.port || u.href.length>4096) return null;
  const h=u.hostname;
  if(h==='drive.google.com' && (u.pathname.startsWith('/file/d/') || u.searchParams.has('id')))
    return {provider:'Google Drive',url:u.href};
  if((h==='1drv.ms'||h==='onedrive.live.com'||h==='onedrive.com'||h.endsWith('.sharepoint.com')) &&
    (u.pathname!=='/'||u.search)) return {provider:'OneDrive',url:u.href};
  return null;
}

export class OneDriveFolder {
  async connect(){
    if(!window.showDirectoryPicker) throw Error('PC Chrome 또는 Edge에서 OneDrive 폴더를 선택해 주세요. 다른 환경에서는 편집본을 내려받아 올린 뒤 링크를 등록할 수 있습니다.');
    const dir=await window.showDirectoryPicker({mode:'readwrite',id:'khcg-onedrive'});
    if(['원본','편집본'].includes(dir.name)) throw Error('원본과 편집본을 함께 담은 상위 폴더를 선택하세요.');
    this.root=dir;
  }
  async files(){
    const files=[];
    for(const folder of ['원본','편집본']){
      let dir;
      try{dir=await this.root.getDirectoryHandle(folder);}
      catch(e){if(e.name==='NotFoundError')continue;throw e;}
      for await(const [name,handle] of dir.entries()){
        if(handle.kind!=='file') continue;
        const file=await handle.getFile();
        files.push({name,size:file.size,handle,original:folder==='원본'});
      }
    }
    return files;
  }
  async write(file,original,progress,signal){
    if(!this.root) throw Error('먼저 OneDrive에서 공유되지 않은 전용 폴더를 선택해 주세요.');
    const dir=await this.root.getDirectoryHandle(original?'원본':'편집본',{create:true});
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
      return name;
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
  if(index?.version!==1 || !Array.isArray(index.files) || !Number.isFinite(index.checkedAt) ||
     Math.abs(now-index.checkedAt)>7*60*1000)return {state:'offline'};
  if(index.state!=='ready')return {state:index.state==='private'?'private':'review'};
  const links=new Map();
  for(const item of index.files){
    const ref=videoLink(item.url);
    if(ref?.provider!=='OneDrive' || typeof item.id!=='string' || !/^[A-Za-z0-9!_-]{1,200}$/.test(item.id) ||
       !Number.isSafeInteger(item.size) || item.size<=0 || typeof item.name!=='string')continue;
    if([...new URL(item.url).searchParams.keys()].some(k=>/^(authkey|access_token|tempauth|sig)$/i.test(k)))continue;
    links.set(item.name,{...item,url:ref.url});
  }
  return {state:'ready',links,checkedAt:index.checkedAt};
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
