// Only files created by this app are visible with the drive.file scope.
const api = 'https://www.googleapis.com/drive/v3/';
const uploadAPI = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,size';
const folderType = 'application/vnd.google-apps.folder';
const group = 'khcg-concerts-v1';
const chunkSize = 8 * 1024 * 1024;
const validId = id => /^[\w-]+$/.test(id);
const tag = kind => ({ khcg: group, kind });
const json = (method, body) => ({method, body: JSON.stringify(body), headers:{'Content-Type':'application/json'}});
const driveError = response => {
  const message = ({
    401:'Drive 연결이 만료됐습니다. 다시 연결해 주세요.',
    403:'Drive 접근 권한 또는 저장 용량을 확인해 주세요.',
    404:'Drive 파일 또는 업로드 세션을 찾지 못했습니다.',
    429:'Drive 요청이 많습니다. 잠시 뒤 다시 시도해 주세요.',
    507:'Drive 저장 공간이 부족합니다.'
  })[response.status];
  return Error(message || 'Drive 요청에 실패했습니다. ('+response.status+')');
};

export class VideoDrive {
  constructor(app){ this.app = app; this.disconnect(); }
  disconnect(){ this.token = ''; this.until = 0; }
  get connected(){ return this.app.isAdmin() && !!this.token && Date.now() < this.until; }
  async connect(){
    if(!this.app.isAdmin()) throw Error('운영자만 연결할 수 있습니다.');
    const user = this.app.user();
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.addScope('https://www.googleapis.com/auth/drive.file');
    provider.setCustomParameters({login_hint:user.email});
    const result = await user.reauthenticateWithPopup(provider);
    if(!this.app.isAdmin() || result.user.uid !== user.uid || !result.credential?.accessToken)
      throw Error('로그인한 운영자 계정으로 Drive 사용을 허용해 주세요.');
    this.token = result.credential.accessToken;
    this.until = Date.now() + 55 * 60 * 1000;
  }
  async request(path, options={}, stream=false){
    if(!this.connected) throw Error('먼저 Google Drive를 연결해 주세요.');
    const response = await fetch(api+path, {...options,
      headers:{...options.headers, Authorization:'Bearer '+this.token}});
    if(!response.ok){
      if(response.status === 401) this.disconnect();
      throw driveError(response);
    }
    if(stream) return response.body;
    return response.status === 204 ? null : response.json();
  }
  async pages(path, params, key){
    const items = [];
    do {
      const result = await this.request(path+'?'+new URLSearchParams(params));
      items.push(...(result[key] || []));
      params.pageToken = result.nextPageToken;
    } while(params.pageToken);
    return items;
  }
  files(){
    return this.pages('files',{
      q:"trashed=false and 'me' in owners and appProperties has { key='khcg' and value='"+group+"' }",
      fields:'nextPageToken,files(id,name,mimeType,size,appProperties,parents,createdTime,shared)',
      pageSize:100,orderBy:'createdTime desc'
    },'files');
  }
  async status(){
    const [files, about] = await Promise.all([this.files(),this.request('about?fields=storageQuota')]);
    return { files, quota:about.storageQuota };
  }
  async synchronize(create=false){
    const folders = (await this.files()).filter(f=>f.mimeType===folderType && f.appProperties.kind==='members');
    if(folders.length>1) throw Error('단원용 폴더가 여러 개입니다. Drive에서 중복을 확인해 주세요.');
    let folder = folders[0];
    if(!folder && !create) throw Error('첫 영상 게시 시 단원 폴더가 만들어집니다.');
    const emails = new Set(await this.app.approved());
    emails.delete(this.app.user().email.toLowerCase());
    if(!folder) folder = await this.request('files?fields=id',json('POST',{
      name:'교하성당 클래식기타반 · 단원 연주 영상', mimeType:folderType, appProperties:tag('members')
    }));
    const path = 'files/'+folder.id+'/permissions';
    const permissions = await this.pages(path,{
      fields:'nextPageToken,permissions(id,type,emailAddress,role,deleted)',pageSize:100
    },'permissions');
    // Never change permissions on an unrelated file or silently accept an open folder.
    for(const p of permissions){
      if(p.role==='owner') continue;
      if(p.type!=='user' || p.role!=='reader' || !p.emailAddress)
        throw Error('Drive 단원 폴더의 외부 공유 또는 편집 권한을 해제한 뒤 다시 시도해 주세요.');
    }
    for(const p of permissions){
      if(p.role==='owner') continue;
      if(!p.deleted && emails.delete(p.emailAddress.toLowerCase())) continue;
      await this.request(path+'/'+p.id,{method:'DELETE'});
    }
    for(const emailAddress of emails){
      await this.request(path+'?sendNotificationEmail=false',json('POST',{type:'user',role:'reader',emailAddress}));
    }
    return folder.id;
  }
  async upload(file,name,folder,progress,signal){
    if(!this.connected || !file.size) throw Error('Drive 연결과 파일 크기를 확인해 주세요.');
    const type = file.type || 'application/octet-stream';
    const meta = {name,mimeType:type,appProperties:tag(folder?'clip':'original')};
    if(folder) meta.parents = [folder];
    const init = json('POST',meta);
    init.headers.Authorization = 'Bearer '+this.token;
    init.headers['X-Upload-Content-Type'] = type;
    init.headers['X-Upload-Content-Length'] = String(file.size);
    const session = await fetch(uploadAPI,{...init,signal});
    if(!session.ok) throw driveError(session);
    const url = session.headers.get('Location');
    if(!url || new URL(url).origin!=='https://www.googleapis.com')
      throw Error('Drive 업로드 주소를 확인하지 못했습니다.');
    return sendChunks(url,file,type,progress,signal);
  }
  async managed(id,kind){
    if(!validId(id)) throw Error('영상 번호를 확인해 주세요.');
    const file = await this.request('files/'+id+'?fields=id,ownedByMe,appProperties,trashed');
    if(!file.ownedByMe || file.appProperties?.khcg!==group || file.appProperties.kind!==kind)
      throw Error('운영자가 이 메뉴로 올린 영상만 관리할 수 있습니다.');
    return file;
  }
  async trash(id,kind){
    const file = await this.managed(id,kind);
    if(!file.trashed) await this.request('files/'+id,json('PATCH',{trashed:true}));
  }
  async downloadOriginal(id,signal){
    await this.managed(id,'original');
    return this.request('files/'+id+'?alt=media',{signal},true);
  }
}

// Drive's resumable session URL is a capability. Keep it in memory, never in links or logs.
export async function sendChunks(url,file,type,progress,signal){
  let offset=0, retries=0, probe=false;
  while(offset<file.size || probe){
    signal.throwIfAborted();
    const end = Math.min(file.size,offset+chunkSize);
    const range = probe ? '*/'+file.size : offset+'-'+(end-1)+'/'+file.size;
    let response;
    try{
      response=await fetch(url,{method:'PUT',signal,headers:{
        'Content-Type':type,'Content-Range':'bytes '+range
      },body:probe ? new Blob([]) : file.slice(offset,end,type)});
    }catch(err){
      signal.throwIfAborted();
    }
    if(response?.ok){
      const item = await response.json();
      if(!item.id || !validId(item.id) || Number(item.size)!==file.size)
        throw Error('Drive에 저장된 파일 크기를 확인하지 못했습니다.');
      progress(1);
      return item;
    }
    if(response?.status===308){
      const match = /^bytes=0-(\d+)$/.exec(response.headers.get('Range')||'');
      const next = match ? Number(match[1])+1 : 0;
      if(next>file.size || (!probe && next>end)) throw Error('Drive 업로드 범위 오류입니다.');
      if(next>offset) retries=0;
      else if(++retries>4) throw Error('Drive가 업로드 위치를 확인하지 못했습니다. 다시 시도해 주세요.');
      offset=next;
      progress(offset/file.size);
      probe=offset===file.size;
      continue;
    }
    if(response && response.status<500 && response.status!==429) throw driveError(response);
    if(++retries>4) throw Error('업로드 연결이 끊겼습니다. 인터넷 연결 후 다시 시도해 주세요.');
    await new Promise(resolve=>setTimeout(resolve,500*2**retries));
    probe=true;
  }
}
