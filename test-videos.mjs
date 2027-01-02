// node --test test-videos.mjs · no login, network or production writes
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { seconds, stamp, safeName, framing, showCaption } from './video-editor.js';
import { videoLink, readLinks, readLinkFile, matchingPost,clipDetails,eventFolder } from './video-folder.js';
import { playbackLink, videoRecord, linkedOneDriveFile } from './video-folder.js';
import { youtubeMetadata, uploadYouTube, youtubeSession } from './video-youtube.js';
import { registrations, sourceStamp } from './video-registration.js';
import { studioKey, studioTargets, studioMatches } from './video-studio.js';
import { VideoDrive, sendChunks } from './video-drive.js';
import { videoCategory, compareVideoOrder, thumbnailUrl, embeddedVideoUrl } from './videos.js';
test('member list, thumbnail and viewer only offer inline YouTube playback',()=>{
  const src=readFileSync('videos.js','utf8');
  const video={performer:'A',song:'B',title:'연습',date:'2026-10-22',url:'https://youtu.be/Ab_1234-xyz'};
  function node(tag){
    return {tag,children:[],dataset:{},value:'',setAttribute(){},scrollIntoView(){},
      append(...items){this.children.push(...items);},prepend(item){this.children.unshift(item);},
      replaceChildren(...items){this.children=items;},get firstChild(){return this.children[0];}};
  }
  for(const admin of [false,true]){
    const fields={}, $=id=>fields[id]??=node(id);
    const ctx={admin,$,URL,navigator:{share(){}},app:{videos:()=>({v:video})},
      document:{createElement:node},Option:function(){},visibleVideos:20,watching:null,
      videoCategory,categories:[],compareVideoOrder,playbackLink,thumbnailUrl,embeddedVideoUrl,youtubeNote:''};
    runInNewContext(src.slice(src.indexOf('function el('),src.indexOf('export function thumbnailUrl'))+
      src.slice(src.indexOf('function previewLink('),src.indexOf('export function mount('))+
      src.slice(src.indexOf('  function shareButtons('),src.indexOf('  const resetLibrary=')),ctx);
    ctx.library();
    const [thumb,,tools]=$('Library').firstChild.children;
    const actions=tools.children.map(n=>n.textContent);
    assert.equal($('ShareInfo').hidden,!admin);
    if(admin){
      assert.equal(thumb.tag,'a');
      assert.ok(actions.includes('수정') && actions.includes('YouTube 링크 복사'));
    }else{
      assert.deepEqual(actions,['여기서 보기']);
      assert.equal(thumb.tag,'button');
      for(const trigger of [thumb,tools.firstChild]){
        trigger.onclick();
        assert.equal($('Watch').children.length,3);
        assert.equal($('Watch').children[2].src,'https://www.youtube-nocookie.com/embed/Ab_1234-xyz');
      }
    }
  }
});
test('thumbnails follow the selected video without exposing Drive share links to a thumbnail service',()=>{
  const url='https://1drv.ms/v/1',thumbnail='data:image/webp;base64,UklGRabc';
  assert.equal(thumbnailUrl({url,thumbnail}),thumbnail);
  assert.equal(thumbnailUrl({url,thumbnail:'https://invalid.test/pixel'}),'');
  assert.equal(thumbnailUrl({url,thumbnail,youtubeUrl:'https://youtu.be/Ab_1234-xyz?si=abc'}),'https://i.ytimg.com/vi/Ab_1234-xyz/mqdefault.jpg');
});
import { guitarRoom, reverbLevel, clipVolume } from './video-reverb.js';

test('Studio matches full date, performer and piece after filename punctuation is stripped',()=>{
  const old={performer:'연주자 요셉',date:'2024-05-16',song:'모데라토 - A.Cano',url:'https://1drv.ms/v/abc'};
  const rows={old,other:{...old,date:'2024-04-18'},excluded:{...old,date:'2024-06-20',noStudioLink:true}};
  const clip={title:'2024 05 16 연주자 요셉 모데라토 A Cano',id:'Ab_1234-xyz'};
  const skip=()=>false,targets=studioTargets(rows,skip);
  assert.deepEqual([...targets.keys()],['old','other']);
  const match=(r=rows,c=[clip],ignore=skip)=>studioMatches(r,targets,c,ignore);
  assert.deepEqual(match().links,{old:'https://www.youtube.com/watch?v='+clip.id});
  assert.deepEqual(match(rows,[{...clip,title:clip.title+' 2'}]).links,{});
  assert.deepEqual(match(rows,[{...clip,title:clip.title.slice(11)}]).links,{});
  assert.deepEqual(match({...rows,dup:old}).links,{});
  assert.equal(match(rows,[clip,{...clip,id:'Bb_1234-xyz'}]).ambiguous,1);
  assert.deepEqual(match({...rows,other:{...rows.other,youtubeUrl:'https://youtu.be/'+clip.id}}).links,{});
  assert.deepEqual(match({...rows,old:{...old,title:'수정'}}).links,{});
  assert.deepEqual(match({}).links,{});
  assert.deepEqual(match(rows,[clip],id=>id==='old').links,{});
  assert.equal(studioTargets({old:{...old,youtubeUrl:'https://youtu.be/'+clip.id}},skip).size,0);
});

test('Studio commit rechecks concurrent edits and keeps source metadata and recent news',async()=>{
  const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
  const code=html.slice(html.indexOf('connectStudio: async function'),html.indexOf('recitals: function()',html.indexOf('connectStudio: async function')));
  let admin=true,writes=0;
  const original={date:'2024-06-20',performer:'연주자',song:'곡명',url:'https://1drv.ms/v/demo',
    oneDriveId:'file',createdAt:123,thumbnail:'data:image/webp;base64,UklGRabc'};
  const rows={keep:original,edited:{...original,song:'다른 곡'}};
  const targets=studioTargets(rows,()=>false);
  const uploads=[{title:'2024 06 20 연주자 곡명',id:'Ab_1234-xyz'},{title:'2024 06 20 연주자 다른 곡',id:'Bb_1234-xyz'}];
  const match=data=>studioMatches(data,targets,uploads,()=>false).links;
  const db={ref:path=>({
    transaction:async update=>{
      assert.equal(path,'test/videos');
      if(!admin){assert.equal(update(rows),undefined);return {committed:false};}
      assert.equal(update(structuredClone(rows)).edited.youtubeUrl,'https://www.youtube.com/watch?v=Bb_1234-xyz');
      const retry=structuredClone(rows);
      retry.edited.song='수정된 곡';
      const saved=update(retry);
      assert.deepEqual(saved.keep,{...original,youtubeUrl:'https://www.youtube.com/watch?v=Ab_1234-xyz'});
      assert.deepEqual(saved.edited,{...original,song:'수정된 곡'});
      return {committed:true};
    },
    update:async news=>{
      assert.equal(path,'test/recentChanges/videos');
      assert.deepEqual(Object.keys(news),['keep']);
      assert.equal(news.keep.edited,true);
      writes++;
    }
  })};
  const app=runInNewContext('({'+code+'})',{db,DB_PATH:'test',isAdminUser:()=>admin,dataLoaded:true});
  assert.deepEqual([...(await app.connectStudio(match))],['keep']);
  admin=false;
  assert.equal((await app.connectStudio(match)).length,0);
  assert.equal(writes,1);
});

test('Studio reads all playlist pages, requests only candidates, verifies channel, title and status',async t=>{
  const old=globalThis.firebase,scopes=[];
  t.after(()=>{if(old)globalThis.firebase=old;else delete globalThis.firebase;});
  globalThis.firebase={auth:{GoogleAuthProvider:class{addScope(s){scopes.push(s);} setCustomParameters(){}}}};
  const user={uid:'demo',reauthenticateWithPopup:async()=>({user,credential:{accessToken:'mock'}})};
  const title='2024 04 18 연주자 곡명';
  const clips=Array.from({length:52},(_,i)=>({id:String(i).padStart(11,'0'),snippet:{title,channelId:'owner'},
    status:{uploadStatus:'processed',privacyStatus:'unlisted'}}));
  clips[0].status.privacyStatus='private';
  clips[1].status.privacyStatus='public';
  clips[2].status.uploadStatus='uploaded';
  clips[3].snippet.channelId='other';
  clips[4].snippet.title='renamed';
  let pages=0,batches=0;
  t.mock.method(globalThis,'fetch',async target=>{
    const url=new URL(target);
    if(url.pathname.endsWith('/channels'))return Response.json({items:[{id:'owner',snippet:{title:'channel'},
      contentDetails:{relatedPlaylists:{uploads:'uploads-id'}}}]});
    if(url.pathname.endsWith('/playlistItems')){
      pages++;
      assert.equal(url.searchParams.get('playlistId'),'uploads-id');
      const second=url.searchParams.get('pageToken')==='next+page';
      const items=(second?clips.slice(50):clips.slice(0,50)).map(({id})=>({snippet:{title,resourceId:{videoId:id}}}));
      if(second)items.push({snippet:{title:'다른 영상',resourceId:{videoId:'Ab_1234-xyz'}}});
      return Response.json({items,nextPageToken:second?undefined:'next+page'});
    }
    batches++;
    const ids=url.searchParams.get('id').split(',');
    assert.ok(ids.length<=50&&!ids.includes('Ab_1234-xyz'));
    return Response.json({items:clips.filter(c=>ids.includes(c.id))});
  });
  const session=await youtubeSession(user,new AbortController().signal,true);
  assert.deepEqual(scopes,['https://www.googleapis.com/auth/youtube.readonly']);
  const found=await session.studioVideos(t=>studioKey(t)===studioKey(title));
  assert.deepEqual([pages,batches],[2,2]);
  assert.deepEqual(found.map(v=>v.id),clips.slice(5).map(v=>v.id));
});

test('captions last for the first 20 seconds of each clip or the whole clip',()=>{
  for(const t of [0,7,19.999])assert.equal(showCaption({always:false},t),true);
  assert.equal(showCaption({always:false},20),false);
  assert.equal(showCaption({always:true},60),true);
});

test('volume defaults, mute, dry gain, reverb gain and peak limiting',()=>{
  assert.deepEqual([undefined,NaN,0,-1,65,125,500].map(clipVolume),[100,100,0,0,65,125,300]);
  const input=Float32Array.of(-.25,0,.125,.25,-1,1);
  const render=(level,volume)=>{
    const out=input.slice();
    guitarRoom(48000,0)(out,out,level,volume);
    return out;
  };
  assert.deepEqual(render(0,100),input);
  assert.deepEqual(render(0,50),input.map(x=>x*.5));
  for(const level of [0,15]){
    assert(render(level,0).every(x=>x===0));
    const loud=render(level,200);
    assert.equal(loud[2],render(level,100)[2]*2);
    assert(loud.every(x=>Math.abs(x)<=1));
  }
});

test('guitar room preserves the attack, fades, and carries state across encoder blocks',()=>{
  assert.deepEqual([undefined,NaN,-4,0,15,99].map(reverbLevel),[0,0,0,0,15,40]);
  const rate=48000;
  const signal=new Float32Array(rate*2);
  signal[0]=.7;
  const wet=signal.slice();
  guitarRoom(rate,0)(wet,wet,15);
  assert(wet[0]>.65);
  assert(wet.subarray(1,rate*.018).every(v=>v===0));
  const peak=s=>s.reduce((m,x)=>Math.max(m,Math.abs(x)),0);
  assert(peak(wet.subarray(rate*.04,rate*.3))>.005);
  assert(peak(wet.subarray(rate*1.8))<.0001);
  const process=guitarRoom(rate,0);
  const out=new Float32Array(signal.length);
  for(let i=0;i<signal.length;i+=128)process(signal.subarray(i,i+128),out.subarray(i,i+128),15);
  assert.deepEqual(out,wet);
  const silence=new Float32Array(4096);
  guitarRoom(rate,0)(silence,silence,40);
  assert.equal(peak(silence),0);
});

test('existing performances follow their title, explicit category takes priority',()=>{
  for(const [title,category] of [['12회 월례 발표회','월례발표회'],['제3회 송년연주회','송년연주회'],
    ['제1회 뮤직 캠프','뮤직캠프'],['봄 연주회','기타 연주회'],['합주 연습','연습·수업'],['기타반','기타']]){
    assert.equal(videoCategory({title}),category);
  }
  assert.equal(videoCategory({title:'제3회 송년연주회',category:'연습·수업'}),'연습·수업');
});

test('video list keeps legacy order and then follows upload time',()=>{
  const entries=[['new-b',{date:'2025-01-01',createdAt:200}],['old-b',{date:'2025-01-01',start:10}],
    ['new-a',{date:'2027-01-01',createdAt:100}],['old-a',{date:'2026-01-01'}],['old-c',{date:'2025-01-01',start:20}]];
  assert.deepEqual(entries.sort(compareVideoOrder).map(([id])=>id),['old-a','old-b','old-c','new-a','new-b']);
});

test('framing defaults, pan limits and normalized offsets',()=>{
  assert.deepEqual(framing(),{zoom:1,x:0,y:0});
  assert.deepEqual(framing({zoom:1,x:.2,y:.4}),framing());
  assert.deepEqual(framing({zoom:2,x:-2,y:4}),{zoom:2,x:-.5,y:.5});
  assert.deepEqual(framing({zoom:0,x:-.3,y:.6}),{zoom:.5,x:-.25,y:.25});
  assert.deepEqual(framing({zoom:8,x:-.2,y:.2}),{zoom:4,x:-.2,y:.2});
  assert.deepEqual(framing({zoom:NaN,x:Infinity,y:NaN}),framing());
});

test('long recordings, fractional times and invalid minute values',()=>{
  for(const t of [0, 61, 3599.999, 3600, 49369.25]) assert.equal(seconds(stamp(t)),t);
  assert.equal(seconds('83:02.5'),4982.5);
  for(const t of ['', '-1','1:60','3:67:04','00:05.0019'])assert(Number.isNaN(seconds(t)));
  assert.equal(safeName('가 / 나: 다'),'가 _ 나_ 다');
});

test('YouTube links use one canonical video, discarding playlists and tracking',()=>{
  const id='Ab_1234-xyz',url='https://www.youtube.com/watch?v='+id;
  for(const path of ['youtu.be/'+id+'?si=tracking','m.youtube.com/watch?v='+id+'&list=pl',
    'youtube.com/shorts/'+id,'www.youtube.com/live/'+id,'youtube.com/embed/'+id,
    'studio.youtube.com/video/'+id+'/edit','www.youtube.com/watch?v='+id+'#t=3']){
    assert.deepEqual(videoLink('https://'+path),{provider:'YouTube',url});
  }
  for(const u of ['https://www.youtube.com/playlist?list=123','https://youtube.com/@abc',
    'https://youtube.com.fake.org/watch?v='+id,'https://user@youtu.be/'+id,
    'https://youtu.be/'+id+'/other','https://youtu.be/abc','http://youtu.be/'+id,
    url+'&v='+id, url+'x', url.slice(0,-1), 'https://youtube.com/redirect?v='+id]){
    assert.equal(videoLink(u),null);
  }
});

test('switching to YouTube and back keeps original Drive IDs, metadata and URL',()=>{
  const yt=videoLink('https://youtu.be/Ab_1234-xyz');
  const fields={title:'공연',song:'테스트'};
  for(const src of [{url:'https://1drv.ms/v/s!abc',oneDriveId:'abc'},
    {url:'https://drive.google.com/file/d/abc/view',driveId:'abc'},{url:'https://1drv.ms/v/1'}]){
    const v={...src,start:123,duration:54,size:200,createdAt:88};
    const linked=videoRecord(v,fields,yt);
    assert.deepEqual(linked,{...v,...fields,youtubeUrl:yt.url});
    assert.deepEqual(playbackLink(linked),yt);
    assert.equal(playbackLink({...linked,youtubeUrl:'https://evil.test/'}),null);
    const restored=videoRecord(linked,fields,videoLink(v.url));
    assert.deepEqual(restored,{...v,...fields});
    assert.deepEqual(playbackLink(restored),videoLink(v.url));
  }
  assert.deepEqual(videoRecord(null,fields,yt),{...fields,url:yt.url});
});

test('accept only HTTPS links at supported storage hosts',()=>{
  assert.equal(videoLink('https://1drv.ms/v/s!abc').provider,'OneDrive');
  assert.equal(videoLink('https://company-my.sharepoint.com/:v:/x').provider,'OneDrive');
  assert.equal(videoLink('https://drive.google.com/file/d/abc/view').provider,'Google Drive');
  for(const u of ['http://1drv.ms/v/1','https://1drv.ms.fake.com/path','javascript:alert(1)',
    'https://test@1drv.ms/x','https://drive.google.com/drive/folders/abc'])assert.equal(videoLink(u),null);
});

test('OneDrive upload file is uniquely matched, fresh and the same size',async()=>{
  const entry={id:'a',name:'가.mp4',url:'https://1drv.ms/v/abc',size:10};
  const data={version:1,state:'ready',checkedAt:Date.now(),files:[entry]};
  const file={name:entry.name,size:10};
  const one={root:{name:'교하성당 클래식기타반 연주영상',getFileHandle:async()=>({
    getFile:async()=>new Blob([JSON.stringify(data)])})},
    directory:async()=>({getFileHandle:async()=>({getFile:async()=>file})})};
  const rec={oneDriveId:'a',url:entry.url,size:10};
  assert.equal((await linkedOneDriveFile(one,rec)).file,file);
  assert.equal((await linkedOneDriveFile(one,{url:entry.url})).path,'편집본/가.mp4');
  assert.equal(await linkedOneDriveFile(one,{...rec,oneDriveId:'b'}),null);
  file.size=9;
  assert.equal(await linkedOneDriveFile(one,rec),null);
  file.size=10;
  data.files.push({...entry,name:'나.mp4'});
  assert.equal(await linkedOneDriveFile(one,rec),null);
  data.files.pop();
  data.checkedAt=0;
  assert.equal(await linkedOneDriveFile(one,rec),null);
});

test('YouTube resumable upload checks destination, ranges and unlisted metadata',async t=>{
  const fields={title:'연주회',description:'연주 영상',kids:'no',privacy:'unlisted'};
  const body=youtubeMetadata(fields);
  assert.equal(body.status.privacyStatus,'unlisted');
  assert.equal(body.status.selfDeclaredMadeForKids,false);
  for(const invalid of [{kids:''},{title:'<'},{description:'가'.repeat(2000)},{privacy:'unknown'}])
    assert.throws(()=>youtubeMetadata({...fields,...invalid}));
  const size=8*1024*1024, file=new Blob([new Uint8Array(size+3)],{type:'video/mp4'});
  const url='https://www.googleapis.com/upload/youtube/v3/videos?upload_id=example';
  let session=url;
  const ranges=[];
  t.mock.method(globalThis,'fetch',async (target,options)=>{
    if(options.method==='POST'){
      assert.equal(new URL(target).searchParams.get('notifySubscribers'),'false');
      assert.deepEqual(JSON.parse(options.body),body);
      return new Response(null,{headers:{Location:session}});
    }
    assert.equal(target,url);
    ranges.push(options.headers['Content-Range']);
    if(ranges.length===1)return new Response(null,{status:308,headers:{Range:'bytes=0-'+(size-1)}});
    return Response.json({id:'Ab_1234-xyz'},{status:201});
  });
  const send=()=>uploadYouTube(file,body,'mock',()=>{},new AbortController().signal);
  assert.equal((await send()).id,'Ab_1234-xyz');
  assert.deepEqual(ranges,['bytes 0-8388607/8388611','bytes 8388608-8388610/8388611']);
  session='https://example.com/upload/youtube/v3/videos?upload_id=example';
  await assert.rejects(send(),/주소/);
  assert.equal(ranges.length,2);
});

test('YouTube auto-link requires same channel, processed status and matching visibility',async t=>{
  const old=globalThis.firebase;
  t.after(()=>{if(old)globalThis.firebase=old;else delete globalThis.firebase;});
  globalThis.firebase={auth:{GoogleAuthProvider:class{addScope(){} setCustomParameters(){}}}};
  const user={uid:'demo',reauthenticateWithPopup:async()=>({user,credential:{accessToken:'mock'}})};
  const video={id:'Ab_1234-xyz',snippet:{channelId:'a'},status:{uploadStatus:'processed',privacyStatus:'unlisted'}};
  t.mock.method(globalThis,'fetch',async target=>Response.json({items:target.includes('channels?')?
    [{id:'a',snippet:{title:'demo'}}]:[video]}));
  const session=await youtubeSession(user,new AbortController().signal);
  const state=async(privacy='unlisted')=>(await session.states([{videoId:video.id,channelId:'a',privacy}])).get(video.id);
  assert.equal(await state(),'ready');
  assert.equal(await state('private'),'visibility');
  video.status.privacyStatus='private';
  assert.equal(await state(),'visibility');
  video.status.privacyStatus='unlisted';
  video.status.uploadStatus='uploaded';
  assert.equal(await state(),'processing');
  video.status.uploadStatus='rejected';
  assert.equal(await state(),'failed');
  video.status.uploadStatus='processed';
  video.snippet.channelId='b';
  assert.equal(await state(),'channel');
});

test('queued YouTube registration survives re-open, retries and updates its Drive record once',async()=>{
  const storage={setItem(k,v){this[k]=v;},getItem(k){return this[k];},removeItem(k){delete this[k];}};
  const rows={old:{url:'https://1drv.ms/v/demo',oneDriveId:'demo',createdAt:123}};
  const fields={title:'공연',song:'테스트',performer:'연주자',date:'2026-12-25'};
  const job={recordId:'old',stamp:await sourceStamp(rows.old),videoId:'Ab_1234-xyz',privacy:'unlisted',fields,channelId:'a'};
  let stage='processing',count=0,writeAttempts=0,last;
  const app={videos:()=>rows,save:async(id,v)=>{if(++writeAttempts===1)throw Error('offline');rows[id]=v;}};
  const session={channelId:'a',states:async jobs=>new Map(jobs.map(j=>[j.videoId,stage]))};
  const start=()=>registrations({owner:'one',app,allowed:()=>true,storage,changed:items=>last=items,registered:()=>count++});
  let q=start();
  q.connect(session);q.add(job);await q.check();
  assert.equal(last[0].state,'processing');
  assert.equal(writeAttempts,0);
  assert.ok(!JSON.stringify(storage).includes('1drv.ms'));
  q.close();
  q=start();q.render();assert.equal(last[0].state,'connect');
  q.connect(session);
  stage='visibility';await q.check();assert.equal(writeAttempts,0);
  stage='ready';await q.check();assert.equal(last[0].state,'retry');
  await Promise.all([q.check(),q.check()]);
  assert.equal(count,1);
  assert.equal(rows.old.oneDriveId,'demo');
  assert.equal(rows.old.youtubeUrl,'https://www.youtube.com/watch?v='+job.videoId);
  assert.equal(last.length,0);
  q.add(job);await q.check();assert.equal(writeAttempts,2);
  q.close();
});

test('pending registration cannot restore removed records, overwrite edits or publish after cancellation',async()=>{
  const rows={old:{url:'https://1drv.ms/v/1'}};
  const job={recordId:'old',stamp:await sourceStamp(rows.old),videoId:'Ab_1234-xyz',privacy:'unlisted',
    fields:{title:'공연',song:'곡',performer:'연주자',date:'2026-12-25'},channelId:'a'};
  let writes=0,last,allowed=true;
  const q=registrations({owner:'one',app:{videos:()=>rows,save:async()=>writes++},allowed:()=>allowed,
    changed:items=>last=items,registered:()=>{}});
  q.connect({channelId:'a',states:async()=>new Map([[job.videoId,'ready']])});
  assert.throws(()=>q.add({...job,privacy:'private'}));
  q.add(job);rows.old.song='수정';await q.check();assert.equal(last[0].state,'changed');
  delete rows.old;await q.check(true);assert.equal(last[0].state,'changed');
  q.cancel(job);
  q.add({...job,stamp:''});const checking=q.check();q.cancel(job);await checking;
  assert.equal(last.length,0);
  q.add({...job,stamp:''});allowed=false;await q.check();
  assert.equal(writes,0);
  q.close();
});

test('OneDrive imports only a requested clip from a fresh, view-only index',async()=>{
  const entry={name:'가.mp4',id:'AB!123',size:300,url:'https://onedrive.live.com/?id=AB!123'};
  const request={name:entry.name,size:300,performer:'연주자',song:'연습곡',title:'발표회',date:'2026-12-25'};
  const now=1e9;
  const read=(change={})=>readLinks({getFileHandle:async()=>({getFile:async()=>new Blob([JSON.stringify({
    version:1,state:'ready',checkedAt:now,files:[entry],...change
  })])})},now);
  const index=await read();
  assert.equal(matchingPost(index,request).key,'one-AB_b123');
  assert.equal(matchingPost(index,request).data.url,entry.url);
  assert.equal(matchingPost(index,{...request,category:'뮤직캠프'}).data.category,'뮤직캠프');
  assert.equal(matchingPost(index,{...request,size:100}),null);
  assert.equal(matchingPost(index,{...request,name:'나.mp4'}),null);
  for(const change of [{state:'private'},{state:'review'},{checkedAt:now-500000},{version:0}])
    assert.equal(matchingPost(await read(change),request),null);
  for(const patch of [{id:undefined},{id:'x/y'},{url:entry.url+'&authkey=private'},
    {url:'https://fake.example/video'},{url:'https://drive.google.com/file/d/x/view'}])
    assert.equal(matchingPost(await read({files:[{...entry,...patch}]}),request),null);
});

test('same filenames in separate OneDrive events, blocked folders and inferred concert details',async()=>{
  const folder='2026/20261022-제30회 월례발표회',name='2026-10-22 연주자 - 곡명 - 작곡가.mp4';
  const file={name,size:54,id:'A',url:'https://onedrive.live.com/?id=A'};
  const folders=[{path:folder,state:'ready'},{path:'편집본',state:'ready'},{path:'외부',state:'review'},{path:'원본',state:'ready'}];
  const files=folders.map(({path},i)=>({...file,folder:path,id:'id'+i}));
  const index=await readLinkFile(new Blob([JSON.stringify({version:2,checkedAt:Date.now(),state:'ready',folders,files})]));
  assert.equal(index.links.size,2);
  const path=folder+'/'+name, data=clipDetails(path);
  assert.deepEqual(data,{title:'제30회 월례발표회',date:'2026-10-22',performer:'연주자',song:'곡명 - 작곡가'});
  assert.equal(matchingPost(index,{...data,name:path,size:54}).data.oneDriveId,'id0');
  assert.equal(matchingPost(index,{...data,name,size:54}).data.oneDriveId,'id1');
  assert.equal(matchingPost(index,{...data,name:'다른 폴더/'+name,size:54}),null);
  for(const path of ['원본','연주회/원본 영상','..','비공개','2026/backup','백업','raw','x//y'])assert(!eventFolder(path));
});

test('uninterrupted folder permissions, removal before granting, no public or email invites',async()=>{
  const drive=new VideoDrive({approved:async()=>['member@sample.test','add@sample.test'],user:()=>({email:'admin@sample.test'})});
  drive.files=async()=>[{id:'a',mimeType:'application/vnd.google-apps.folder',appProperties:{kind:'members'}}];
  drive.pages=async()=>[
    {id:'1',type:'user',role:'owner'},
    {id:'2',type:'user',role:'reader',emailAddress:'former@sample.test'},
    {id:'3',type:'user',role:'reader',emailAddress:'member@sample.test'}
  ];
  const changes=[];
  drive.request=async (path,options)=>changes.push([path,options.method,options.body && JSON.parse(options.body)]);
  assert.equal(await drive.synchronize(),'a');
  assert.deepEqual(changes,[
    ['files/a/permissions/2','DELETE',undefined],
    ['files/a/permissions?sendNotificationEmail=false','POST',{type:'user',role:'reader',emailAddress:'add@sample.test'}]
  ]);
  drive.pages=async()=>[{id:'4',type:'anyone',role:'reader'}];
  await assert.rejects(drive.synchronize(),/외부 공유/);
  assert.equal(changes.length,2);
});

test('Drive upload recovers after interruption without re-sending acknowledged bytes',async t=>{
  const size=8388608+60;
  const file=new Blob([new Uint8Array(size)]);
  const received=[];
  t.mock.method(globalThis,'fetch',async (url,o)=>{
    received.push(o.headers['Content-Range']);
    if(received.length===1)return new Response(null,{status:503});
    if(received.length===2)return new Response(null,{status:308,headers:{Range:'bytes=0-8388607'}});
    return Response.json({id:'clip1',size:String(size)});
  });
  const item=await sendChunks('unused',file,'video/mp4',()=>{},new AbortController().signal);
  assert.equal(item.id,'clip1');
  assert.deepEqual(received,['bytes 0-8388607/'+size,'bytes */'+size,'bytes 8388608-8388667/'+size]);
});

test('cancelled upload sends nothing, size mismatch fails',async t=>{
  const file=new Blob(['sample']);
  const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({id:'clip1',size:'2'}));
  await assert.rejects(sendChunks('unused',file,'video/mp4',()=>{},AbortSignal.abort()),{name:'AbortError'});
  assert.equal(mock.mock.callCount(),0);
  await assert.rejects(sendChunks('unused',file,'video/mp4',()=>{},new AbortController().signal),/크기/);
});
