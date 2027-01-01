import {playbackLink,videoLink,videoRecord} from './video-folder.js?v=20261231-2';

// A pending registration only needs the returned video ID, never an OAuth token
// or upload session. Compare the source without copying Drive links to storage.
export async function sourceStamp(record){
  if(!record)return '';
  const data=JSON.stringify(record,Object.keys(record).sort());
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data));
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}

function valid(job){
  return job && typeof job.videoId==='string' && /^[\w-]{11}$/.test(job.videoId) &&
    typeof job.channelId==='string' && /^[\w-]+$/.test(job.channelId) &&
    typeof job.recordId==='string' && /^[\w-]+$/.test(job.recordId) &&
    typeof job.stamp==='string' && (job.stamp===''||/^[a-f0-9]{64}$/.test(job.stamp)) &&
    ['unlisted','public'].includes(job.privacy) &&
    ['title','performer','song','date'].every(k=>typeof job.fields?.[k]==='string' && job.fields[k]);
}

export function registrations({owner,app,allowed,changed,registered,storage}){
  const prefix='khcg.youtube.pending.'+owner+'.';
  const jobs=new Map(),states=new Map(),controller=new AbortController();
  let session,running=false,persistent=true;
  try{
    for(const key of Object.keys(storage)){
      if(!key.startsWith(prefix))continue;
      try{
        const job=JSON.parse(storage.getItem(key));
        if(valid(job)&&key===prefix+job.videoId)jobs.set(job.videoId,job);
      }catch{}
    }
  }catch{persistent=false;}
  const live=()=>!controller.signal.aborted && allowed();
  const queued=job=>jobs.get(job.videoId)===job;
  function remove(job){
    jobs.delete(job.videoId);
    states.delete(job.videoId);
    try{storage.removeItem(prefix+job.videoId);}catch{persistent=false;}
  }
  function render(){
    if(!live())return;
    changed([...jobs.values()].map(job=>({...job,state:states.get(job.videoId)||
      (session?.channelId===job.channelId?'processing':'connect')})),{running,persistent,connected:!!session});
  }
  async function save(job){
    const ref=videoLink('https://youtu.be/'+job.videoId);
    const prior=app.videos()[job.recordId];
    if(Object.values(app.videos()).some(v=>playbackLink(v)?.url===ref.url)){
      remove(job);
      return;
    }
    const stamp=await sourceStamp(prior);
    if(!live()||!queued(job))return;
    if(stamp!==job.stamp||stamp!==await sourceStamp(app.videos()[job.recordId])){
      states.set(job.videoId,'changed');
      return;
    }
    if(!live()||!queued(job))return;
    const {title,performer,date,song,category=''}=job.fields;
    await app.save(job.recordId,videoRecord(prior,{title,performer,date,song,category},ref));
    remove(job);
    if(live())registered(job);
  }
  async function check(force=false){
    if(!live()||!session||running)return;
    const batch=[...jobs.values()].filter(j=>j.channelId===session.channelId &&
      (force||!['changed','failed','channel'].includes(states.get(j.videoId))));
    if(!batch.length)return;
    running=true;
    render();
    try{
      const result=await session.states(batch,controller.signal);
      for(const job of batch){
        if(!live()||!queued(job))continue;
        const state=result.get(job.videoId);
        if(state!=='ready'){states.set(job.videoId,state);continue;}
        states.set(job.videoId,'saving');
        render();
        try{await save(job);}
        catch{states.set(job.videoId,'retry');}
      }
    }catch(e){
      if(e.code==='youtube/authorization')session=null;
      for(const job of batch)if(queued(job))states.set(job.videoId,session?'retry':'connect');
    }finally{running=false;render();}
  }
  return {
    render,check,
    storageChanged(key,value){
      if(!live()||!key?.startsWith(prefix)||value!==null)return;
      const id=key.slice(prefix.length);
      if(jobs.delete(id)){states.delete(id);render();}
    },
    has:id=>!!id&&[...jobs.values()].some(job=>job.recordId===id),
    connect(value){
      session=value;
      for(const job of jobs.values()){
        if(job.channelId!==value.channelId)states.set(job.videoId,'connect');
        else if(states.get(job.videoId)==='connect')states.delete(job.videoId);
      }
      render();
    },
    add(job){
      if(!valid(job)||!live())throw Error('자동 등록 정보를 확인할 수 없습니다. Studio에서 영상 상태를 확인하세요.');
      jobs.set(job.videoId,job);
      try{storage.setItem(prefix+job.videoId,JSON.stringify(job));}catch{persistent=false;}
      render();
    },
    cancel(job){
      if(!live()||states.get(job.videoId)==='saving')return;
      remove(job);render();
    },
    close(){controller.abort();session=null;}
  };
}
