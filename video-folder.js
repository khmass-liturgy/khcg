// The browser writes only to a folder the operator selects. The desktop OneDrive app syncs it.
import {safeName} from './video-editor.js?v=20261226-1';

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
    this.root=await window.showDirectoryPicker({mode:'readwrite',id:'khcg-onedrive'});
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
    const name=crypto.randomUUID().slice(0,8)+' '+safeName(file.name.replace(/\.[^.]+$/,''))+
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
