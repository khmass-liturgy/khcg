// Keep authorization in memory only for the active session.
const api='https://www.googleapis.com/youtube/v3/';
const endpoint='https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status&notifySubscribers=false';
const chunk=8*1024*1024;
const validId=id=>typeof id==='string' && /^[\w-]{11}$/.test(id);
const visibility={unlisted:'일부 공개',private:'비공개',public:'전체 공개'};

export function youtubeMetadata({title,description,privacy,kids}){
  title=title.trim();
  if(!title||title.length>100||/[<>]/.test(title))throw Error('YouTube 제목은 < > 없이 1~100자로 입력하세요.');
  if(/[<>]/.test(description)||new TextEncoder().encode(description).length>5000)
    throw Error('YouTube 설명은 < > 없이 5,000바이트 이내로 입력하세요.');
  if(!Object.hasOwn(visibility,privacy)||!['yes','no'].includes(kids))throw Error('공개 상태와 아동용 여부를 선택하세요.');
  return {snippet:{title,description,categoryId:'10'},status:{privacyStatus:privacy,selfDeclaredMadeForKids:kids==='yes'}};
}

async function apiError(response){
  const data=await response.json().catch(()=>null);
  const reason=data?.error?.errors?.[0]?.reason;
  if(['quotaExceeded','uploadLimitExceeded','dailyLimitExceeded'].includes(reason))
    return Error('YouTube 업로드 한도에 도달했습니다. 나중에 다시 시도하세요.');
  if(response.status===401)return Error('YouTube 인증이 만료되었습니다. Studio에서 업로드 여부를 확인하세요.');
  if(response.status===403)return Error('YouTube API 접근 권한과 채널 업로드 한도를 확인하세요. Studio에서 직접 올린 뒤 링크를 연결할 수도 있습니다.');
  return Error('YouTube 요청 실패 ('+response.status+'). 다시 올리기 전에 Studio에서 영상을 확인하세요.');
}

function wait(ms,signal){
  return new Promise((resolve,reject)=>{
    signal.throwIfAborted();
    const stop=()=>{clearTimeout(timer);reject(signal.reason);};
    const timer=setTimeout(()=>{signal.removeEventListener('abort',stop);resolve();},ms);
    signal.addEventListener('abort',stop,{once:true});
  });
}

export async function uploadYouTube(file,meta,token,progress,signal){
  if(!file?.size||!token)throw Error('업로드할 영상과 YouTube 연결을 확인하세요.');
  const type=file.type.startsWith('video/')?file.type:'application/octet-stream';
  const auth={Authorization:'Bearer '+token};
  const start=await fetch(endpoint,{method:'POST',signal,redirect:'error',
    headers:{...auth,'Content-Type':'application/json','X-Upload-Content-Type':type,
      'X-Upload-Content-Length':String(file.size)},body:JSON.stringify(meta)});
  if(!start.ok)throw await apiError(start);
  const url=new URL(start.headers.get('Location')||'/',endpoint);
  if(!['https://www.googleapis.com','https://youtube.googleapis.com'].includes(url.origin)||
    url.username||url.password||url.pathname!=='/upload/youtube/v3/videos'||!url.searchParams.get('upload_id'))
    throw Error('YouTube 업로드 주소를 확인하지 못했습니다.');
  let offset=0,failures=0,probe=false;
  while(offset<file.size){
    signal.throwIfAborted();
    const end=Math.min(file.size,offset+chunk);
    const range=probe?'*/'+file.size:offset+'-'+(end-1)+'/'+file.size;
    let res;
    try{
      res=await fetch(url.href,{method:'PUT',redirect:'error',signal,
        headers:{...auth,'Content-Type':type,'Content-Range':'bytes '+range},
        body:probe?new Blob([]):file.slice(offset,end)});
    }catch{
      signal.throwIfAborted();
    }
    if(!res||[408,429,500,502,503,504].includes(res.status)){
      if(++failures>4)throw Error('전송이 중단됐습니다. 중복 업로드를 피하려면 Studio에서 먼저 확인하세요.');
      await wait(1000*2**(failures-1),signal);
      probe=true;
      continue;
    }
    if(res.status===308){
      const match=/^bytes=0-(\d+)$/i.exec(res.headers.get('Range')||'');
      const next=match?Number(match[1])+1:0;
      if(next<offset||next>end||next>=file.size||(!probe&&next===offset&&++failures>3))
        throw Error('YouTube가 받은 영상 크기를 확인하지 못했습니다. Studio를 확인하세요.');
      if(next>offset)failures=0;
      offset=next;
      progress(offset/file.size);
      probe=false;
      continue;
    }
    if(!res.ok)throw await apiError(res);
    const video=await res.json();
    if(!validId(video.id))throw Error('업로드 결과를 Studio에서 확인하세요. 동영상 주소를 가져오지 못했습니다.');
    progress(1);
    return video;
  }
}

export async function youtubeSession(user,signal,readOnly=false){
  const provider=new firebase.auth.GoogleAuthProvider();
  if(!readOnly)provider.addScope('https://www.googleapis.com/auth/youtube.upload');
  provider.addScope('https://www.googleapis.com/auth/youtube.readonly');
  provider.setCustomParameters({login_hint:user.email});
  const result=await user.reauthenticateWithPopup(provider);
  const token=result.credential?.accessToken;
  if(!token||result.user?.uid!==user.uid)throw Error('홈페이지 운영자와 같은 Google 계정으로 연결하세요.');
  async function page(path,requestSignal=signal){
    const res=await fetch(api+path,{headers:{Authorization:'Bearer '+token},signal:requestSignal,cache:'no-store',redirect:'error'});
    if(res.status===401||res.status===403)throw Object.assign(await apiError(res),{code:'youtube/authorization'});
    if(!res.ok)throw await apiError(res);
    return res.json();
  }
  const read=async(path,s)=>(await page(path,s)).items||[];
  const channels=await read('channels?part=snippet,contentDetails&mine=true&fields=items(id,snippet/title,contentDetails/relatedPlaylists/uploads)');
  if(channels.length!==1||!channels[0].id||!channels[0].snippet?.title)
    throw Error('사용할 YouTube 채널 한 개를 확인할 수 없습니다. YouTube Studio에서 채널을 확인하세요.');
  const channel=channels[0];
  return {
    channel:channel.snippet.title,channelId:channel.id,
    upload:readOnly?undefined:(file,meta,progress)=>uploadYouTube(file,meta,token,progress,signal),
    async studioVideos(wanted,requestSignal){
      const playlist=channel.contentDetails?.relatedPlaylists?.uploads;
      if(!playlist)throw Error('채널의 업로드 목록을 찾을 수 없습니다.');
      const ids=new Set(),pages=new Set(),videos=[];
      let cursor='';
      do{
        if(pages.has(cursor))throw Error('업로드 목록을 끝까지 확인할 수 없습니다.');
        pages.add(cursor);
        const query=new URLSearchParams({part:'snippet',playlistId:playlist,maxResults:'50',
          fields:'nextPageToken,items(snippet(title,resourceId/videoId))'});
        if(cursor)query.set('pageToken',cursor);
        const data=await page('playlistItems?'+query,requestSignal);
        for(const {snippet} of data.items||[]){
          const id=snippet?.resourceId?.videoId;
          if(validId(id)&&wanted(snippet.title))ids.add(id);
        }
        cursor=data.nextPageToken;
      }while(cursor);
      const list=[...ids];
      for(let i=0;i<list.length;i+=50){
        const group=list.slice(i,i+50);
        const items=await read('videos?part=snippet,status&id='+group.join(',')+
          '&fields=items(id,snippet(channelId,title),status(privacyStatus,uploadStatus))',requestSignal);
        for(const item of items){
          if(group.includes(item.id)&&item.snippet?.channelId===channel.id&&
            item.status?.privacyStatus==='unlisted'&&item.status.uploadStatus==='processed'&&wanted(item.snippet.title))
            videos.push({id:item.id,title:item.snippet.title});
        }
      }
      return videos;
    },
    async states(jobs,requestSignal){
      const states=new Map();
      for(let i=0;i<jobs.length;i+=50){
        const group=jobs.slice(i,i+50);
        if(!group.every(job=>validId(job.videoId)))throw Error('YouTube 영상 번호를 확인하세요.');
        const ids=group.map(job=>job.videoId).join(',');
        const items=await read('videos?part=snippet,status&id='+ids+'&fields=items(id,snippet/channelId,status(privacyStatus,uploadStatus))',requestSignal);
        for(const job of group){
          const item=items.find(x=>x.id===job.videoId);
          let state='processing';
          if(job.channelId!==channel.id||item&&item.snippet?.channelId!==channel.id)state='channel';
          else if(item){
            if(['deleted','failed','rejected'].includes(item.status?.uploadStatus))state='failed';
            else if(!['unlisted','public'].includes(job.privacy)||item.status?.privacyStatus!==job.privacy)state='visibility';
            else if(item.status?.uploadStatus==='processed')state='ready';
          }
          states.set(job.videoId,state);
        }
      }
      return states;
    }
  };
}
