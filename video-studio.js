import {videoLink,playbackLink} from './video-folder.js?v=20261231-2';

// Studio replaces punctuation in uploaded filenames with spaces. Keep word
// boundaries and require the full performance date, player and piece.
export function studioKey(title){
  return String(title||'').normalize('NFC').toLowerCase()
    .replace(/[\s._·ㆍ–—-]+/gu,' ').trim();
}
function performance(v){
  if(!/^\d{4}-\d\d-\d\d$/.test(v?.date)||!studioKey(v.performer)||!studioKey(v.song))return '';
  return studioKey(v.date+' '+v.performer+' '+v.song);
}
const original=v=>JSON.stringify(v,Object.keys(v).sort());

// Only consider the Drive records that existed when the operator opted in.
export function studioTargets(rows,skip){
  const targets=new Map();
  for(const [id,v] of Object.entries(rows)){
    const key=performance(v);
    if(!key||skip(id)||v.noStudioLink||v.youtubeUrl||!['OneDrive','Google Drive'].includes(videoLink(v.url)?.provider))continue;
    targets.set(id,{key,stamp:original(v)});
  }
  return targets;
}

function unique(index,key,value){
  if(key)index.set(key,index.has(key)?null:value);
}
// Recheck both sides inside the Firebase transaction, including on retries.
export function studioMatches(rows,targets,uploads,skip){
  const records=new Map(),clips=new Map(),used=new Set();
  for(const [id,v] of Object.entries(rows)){
    unique(records,performance(v),id);
    const link=playbackLink(v);
    if(link?.provider==='YouTube')used.add(link.url);
  }
  for(const clip of uploads)unique(clips,studioKey(clip.title),clip.id);
  const links={};
  const changed=[];
  let ambiguous=0;
  for(const [id,{key,stamp}] of targets){
    const v=rows[id];
    if(!v||v.youtubeUrl||v.noStudioLink||original(v)!==stamp){changed.push(id);continue;}
    if(skip(id)||!clips.has(key))continue;
    const clip=clips.get(key);
    if(!clip||records.get(key)!==id){ambiguous++;continue;}
    const ref=videoLink('https://youtu.be/'+clip);
    if(!ref||used.has(ref.url))continue;
    links[id]=ref.url;
    used.add(ref.url);
  }
  return {links,ambiguous,changed};
}
