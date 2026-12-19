const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createWorker, message } = require('./sms/worker.cjs');

function scenario(response, settings = {}) {
  const env = { ALIGO_SENDER:'0212345678', KHCG_ADMIN_PHONE:'01000000000', ALIGO_API_KEY:'mock',
    ALIGO_USER_ID:'test', KHCG_FIREBASE_API_KEY:'mock', KHCG_WORKER_EMAIL:'test@example.org', KHCG_WORKER_PASSWORD:'mock' };
  let stamp = 123, revision = 1;
  const sends = [];
  async function request(url, opt) {
    const u = new URL(url);
    if (u.hostname === 'identitytoolkit.googleapis.com') return Response.json({idToken:'demo'});
    if (u.hostname === 'apis.aligo.in') {
      sends.push(Object.fromEntries(opt.body));
      if (response === 'timeout') throw new Error('timeout');
      return Response.json(response);
    }
    assert.equal(u.hostname, 'khmasscg-default-rtdb.firebaseio.com');
    if (u.pathname === '/gyoha-guitar-sms.json') return Response.json(stamp ? {user:stamp} : null);
    assert.equal(u.pathname, '/gyoha-guitar-sms/user.json');
    if (opt.method === 'PUT') {
      if (opt.headers['If-Match'] !== String(revision)) return new Response(null,{status:412});
      stamp = JSON.parse(opt.body);
      revision++;
    }
    return Response.json(stamp, {headers:{etag:String(revision)}});
  }
  return { worker:createWorker({...env,...settings},request), sends, getStamp:()=>stamp };
}
const ok = {result_code:1,success_cnt:1,error_cnt:0};
test('operator uses the registered mobile sender; connectivity check does not consume requests',async()=>{
  const {worker,sends,getStamp}=scenario(ok,{ALIGO_SENDER:'010-1234-5678', KHCG_ADMIN_PHONE:'@sender'});
  assert.equal(await worker.check(),1);
  assert.equal(sends.length,0);
  assert.equal(getStamp(),123);
  await worker.test();
  assert.equal(sends[0].sender,'01012345678');
  assert.equal(sends[0].receiver,sends[0].sender);
  assert.equal(sends[0].testmode_yn,'Y');
  assert.throws(()=>scenario(ok,{KHCG_ADMIN_PHONE:'@sender'}),/Invalid SMS/);
});
test('simultaneous checks send one fixed short message to the configured operator',async()=>{
  const {worker,sends,getStamp}=scenario(ok);
  await Promise.all([worker.poll(),worker.poll()]);
  assert.equal(await worker.poll(),'empty');
  assert.equal(getStamp(),null);
  assert.equal(sends.length,1);
  assert.equal(sends[0].receiver,'01000000000');
  assert.equal(sends[0].msg,message);
  assert.match(message,/khcg\/#approve$/);
  assert(Array.from(message).reduce((n,c)=>n+(c.charCodeAt(0)>127?2:1),0)<=90);
});
test('ambiguous network failures do not generate repeat SMS charges',async()=>{
  const {worker,sends}=scenario('timeout');
  assert.equal(await worker.poll(),'unknown');
  assert.equal(await worker.poll(),'empty');
  assert.equal(sends.length,1);
});
test('explicit rejections release the claim, test mode leaves the queue alone',async()=>{
  const {worker,sends,getStamp}=scenario({result_code:-101});
  assert.equal(await worker.test(),'rejected');
  assert.equal(sends[0].testmode_yn,'Y');
  assert.equal(await worker.poll(),'rejected');
  assert.equal(getStamp(),123);
});
