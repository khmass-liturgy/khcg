const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createWorker, message, approvalMessage } = require('./sms/worker.cjs');

function scenario(response, settings = {}, approval = false) {
  const env = { ALIGO_SENDER:'0212345678', KHCG_ADMIN_PHONE:'01000000000', ALIGO_API_KEY:'mock',
    ALIGO_USER_ID:'test', KHCG_FIREBASE_API_KEY:'mock', KHCG_WORKER_EMAIL:'test@example.org', KHCG_WORKER_PASSWORD:'mock' };
  let stamp = approval ? {phone:'01012349876',requestedAt:123} : 123, revision = 1;
  const path = approval ? '/gyoha-guitar-approved-sms' : '/gyoha-guitar-sms';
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
    if (u.pathname === path+'.json') return Response.json(stamp ? {user:stamp} : null);
    assert.equal(u.pathname, path+'/user.json');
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
test('approval sends a single short SMS only to the applicant and removes their number',async()=>{
  const {worker,sends,getStamp}=scenario(ok,{},true);
  await Promise.all([worker.pollApproval(),worker.pollApproval()]);
  assert.equal(await worker.pollApproval(),'empty');
  assert.equal(sends.length,1);
  assert.equal(sends[0].receiver,'01012349876');
  assert.equal(sends[0].sender,'0212345678');
  assert.equal(sends[0].msg,approvalMessage);
  assert.match(approvalMessage,/승인이 완료/);
  assert.doesNotMatch(approvalMessage,/#approve/);
  assert(Array.from(approvalMessage).reduce((n,c)=>n+(c.charCodeAt(0)>127?2:1),0)<=90);
  assert.equal(getStamp(),null);
});
test('approval test never targets the applicant, ambiguous responses are not retried',async()=>{
  const {worker,sends,getStamp}=scenario('timeout',{},true);
  await assert.rejects(worker.testApproval());
  assert.equal(sends[0].testmode_yn,'Y');
  assert.equal(sends[0].receiver,'01000000000');
  assert.equal(await worker.pollApproval(),'unknown');
  assert.equal(getStamp().requestedAt,-123);
  assert.equal(await worker.pollApproval(),'empty');
  assert.equal(sends.length,2);
});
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
  assert.equal(await worker.poll(),'empty');
  assert.equal(sends.length,2);
});
