'use strict';
// Run one instance on an Aligo-registered outbound IP. No inbound HTTP port.
const { setTimeout: delay } = require('node:timers/promises');
const message = '[교하기타반] 단원 승인 신청이 있습니다.\nhttps://khmass-liturgy.github.io/khcg/#approve';
const approvalMessage = '[교하기타반] 단원 승인이 완료되었습니다.\nhttps://khmass-liturgy.github.io/khcg/';
const queue = 'https://khmasscg-default-rtdb.firebaseio.com/gyoha-guitar-sms';
const approvalQueue = 'https://khmasscg-default-rtdb.firebaseio.com/gyoha-guitar-approved-sms';
const aligo = 'https://apis.aligo.in/send/';

function createWorker(env, request = fetch) {
  function required(key) {
    if (!env[key]?.trim()) throw new Error('Missing ' + key);
    return env[key].trim();
  }
  const sender = required('ALIGO_SENDER').replace(/[- ()]/g, '');
  const recipient = required('KHCG_ADMIN_PHONE');
  const receiver = recipient === '@sender' ? sender : recipient.replace(/[- ()]/g, '');
  if (!/^\d{8,16}$/.test(sender) || !/^01\d{8,9}$/.test(receiver)) throw new Error('Invalid SMS configuration');
  const params = { key: required('ALIGO_API_KEY'), user_id: required('ALIGO_USER_ID'),
    receiver, sender, msg_type: 'SMS', msg: message };
  const http = (url, options) => request(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(12000) });
  let idToken, expires = 0;
  async function signIn() {
    if (idToken && Date.now() < expires) return;
    const res = await http('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' +
      encodeURIComponent(required('KHCG_FIREBASE_API_KEY')), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: required('KHCG_WORKER_EMAIL'), password: required('KHCG_WORKER_PASSWORD'), returnSecureToken: true })
    });
    if (!res.ok) throw new Error('Worker authentication failed');
    const info = await res.json();
    if (!info.idToken) throw new Error('Missing token');
    idToken = info.idToken;
    expires = Date.now() + 50 * 60000;
  }
  async function db(base, path, options) {
    const r = await http(base + path + '.json?auth=' + encodeURIComponent(idToken), options);
    if (r.status === 401) expires = 0;
    if (!r.ok && r.status !== 412) throw new Error('Queue request failed');
    return r;
  }
  async function swap(base, key, from, to, phone) {
    const path = '/' + encodeURIComponent(key);
    const res = await db(base, path, { headers: { 'X-Firebase-ETag': 'true' } });
    const tag = res.headers.get('etag');
    const current = await res.json();
    if (!tag) return false;
    if (base === approvalQueue) {
      if (current?.requestedAt !== from || current.phone !== phone) return false;
    } else if (current !== from) return false;
    const next = base === approvalQueue && to !== null ? { phone, requestedAt:to } : to;
    const result = await db(base, path, { method: 'PUT', headers: { 'If-Match': tag, 'Content-Type': 'application/json' },
      body: JSON.stringify(next) });
    return result.ok;
  }
  async function send(test, phone = receiver, msg = message) {
    const res = await http(aligo, { method: 'POST',
      body: new URLSearchParams({ ...params, receiver:phone, msg, testmode_yn: test ? 'Y' : 'N' }) });
    const answer = await res.json();
    if (Number(answer.result_code) < 0) return 'rejected';
    if (res.ok && Number(answer.result_code) === 1 && Number(answer.success_cnt) === 1 &&
        Number(answer.error_cnt) === 0) return 'accepted';
    return 'unknown';
  }
  async function pending(base) {
    await signIn();
    return Object.entries((await (await db(base, '')).json()) || {})
      .map(([key, job]) => base === approvalQueue ? [key, job?.requestedAt, job?.phone] : [key, job, receiver])
      .filter(([,time,phone]) => Number.isSafeInteger(time) && time > 0 &&
        typeof phone === 'string' && /^01\d{8,9}$/.test(phone)).sort((a,b) => a[1]-b[1]);
  }
  const deferred = new Map();
  async function processNext(base) {
    const entries = await pending(base);
    if (!entries.length) return 'empty';
    // A rejected number must not block later approvals.
    const now = Date.now();
    for (const [id, until] of deferred) if (until <= now) deferred.delete(id);
    const ready = entries.find(([key,time]) => !deferred.has(base + '/' + key + '/' + time));
    if (!ready) return 'empty';
    // Claim before sending. A concurrent worker, refresh, or a lost response cannot resend it.
    const [key, time, phone] = ready;
    const id = base + '/' + key + '/' + time;
    try {
      if (!await swap(base, key, time, -time, phone)) return 'changed';
    } catch (err) {
      deferred.set(id, now + 60000);
      throw err;
    }
    let status;
    try { status = await send(false, phone, base === approvalQueue ? approvalMessage : message); } catch { status = 'unknown'; }
    if (status === 'accepted') await swap(base, key, -time, null, phone);
    if (status === 'rejected') {
      deferred.set(id, now + 15 * 60000);
      await swap(base, key, -time, time, phone);
    }
    // An ambiguous response remains marked until checked in Aligo's sending history.
    return status;
  }
  return {
    poll: () => processNext(queue), pollApproval: () => processNext(approvalQueue),
    check: async () => (await pending(queue)).length,
    checkApproval: async () => (await pending(approvalQueue)).length,
    test: () => send(true), testApproval: () => send(true, receiver, approvalMessage)
  };
}

async function main() {
  const worker = createWorker(process.env);
  if (process.argv[2] === '--check') {
    console.log('Firebase queue accessible, waiting:', await worker.check());
    console.log('Approval queue accessible, waiting:', await worker.checkApproval());
    return;
  }
  if (['--test', '--test-approval'].includes(process.argv[2])) {
    const status = await (process.argv[2] === '--test-approval' ? worker.testApproval() : worker.test());
    console.log('Aligo test mode:', status);
    if (status !== 'accepted') process.exitCode = 1;
    return;
  }
  if (process.argv[2] !== '--run') throw new Error('Specify --test, --check or --run');
  await Promise.all([loop('request', worker.poll), loop('approval', worker.pollApproval)]);
}

async function loop(kind, poll) {
  let wait = 15000;
  for (;;) {
    let result;
    try { result = await poll(); } catch { result = 'connection-error'; }
    if (result !== 'empty') console.log(new Date().toISOString(), kind, result);
    wait = ['rejected','connection-error'].includes(result) ? Math.min(wait * 2, 900000) : 15000;
    await delay(wait);
  }
}
if (require.main === module) main().catch(() => { console.error('Check worker settings or connectivity.'); process.exitCode = 1; });
module.exports = { createWorker, message, approvalMessage };
