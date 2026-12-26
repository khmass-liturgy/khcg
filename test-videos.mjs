// node --test test-videos.mjs · no login, network or production writes
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seconds, stamp, safeName } from './video-editor.js';
import { videoLink } from './video-folder.js';
import { VideoDrive, sendChunks } from './video-drive.js';

test('long recordings, fractional times and invalid minute values',()=>{
  for(const t of [0, 61, 3599.999, 3600, 49369.25]) assert.equal(seconds(stamp(t)),t);
  assert.equal(seconds('83:02.5'),4982.5);
  for(const t of ['', '-1','1:60','3:67:04','00:05.0019'])assert(Number.isNaN(seconds(t)));
  assert.equal(safeName('가 / 나: 다'),'가 _ 나_ 다');
});

test('accept only HTTPS links at supported storage hosts',()=>{
  assert.equal(videoLink('https://1drv.ms/v/s!abc').provider,'OneDrive');
  assert.equal(videoLink('https://company-my.sharepoint.com/:v:/x').provider,'OneDrive');
  assert.equal(videoLink('https://drive.google.com/file/d/abc/view').provider,'Google Drive');
  for(const u of ['http://1drv.ms/v/1','https://1drv.ms.fake.com/path','javascript:alert(1)',
    'https://test@1drv.ms/x','https://drive.google.com/drive/folders/abc'])assert.equal(videoLink(u),null);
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
