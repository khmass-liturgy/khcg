'use strict';
// Run one instance on an Aligo-registered outbound IP. No inbound HTTP port.
const { setTimeout: delay } = require('node:timers/promises');
const message = '[교하기타반] 단원 승인 신청이 있습니다.\nhttps://khmass-liturgy.github.io/khcg/#approve';
const queue = 'https://khmasscg-default-rtdb.firebaseio.com/gyoha-guitar-sms';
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
  async function db(path, options) {
    const r = await http(queue + path + '.json?auth=' + encodeURIComponent(idToken), options);
    if (r.status === 401) expires = 0;
    if (!r.ok && r.status !== 412) throw new Error('Queue request failed');
    return r;
  }
  async function swap(key, from, to) {
    const path = '/' + encodeURIComponent(key);
    const res = await db(path, { headers: { 'X-Firebase-ETag': 'true' } });
    const tag = res.headers.get('etag');
    if (!tag || await res.json() !== from) return false;
    const result = await db(path, { method: 'PUT', headers: { 'If-Match': tag, 'Content-Type': 'application/json' },
      body: JSON.stringify(to) });
    return result.ok;
  }
  async function send(test) {
    const res = await http(aligo, { method: 'POST',
      body: new URLSearchParams({ ...params, testmode_yn: test ? 'Y' : 'N' }) });
    const answer = await res.json();
    if (Number(answer.result_code) < 0) return 'rejected';
    if (res.ok && Number(answer.result_code) === 1 && Number(answer.success_cnt) === 1 &&
        Number(answer.error_cnt) === 0) return 'accepted';
    return 'unknown';
  }
  async function poll() {
    await signIn();
    const entries = Object.entries((await (await db('')).json()) || {})
      .filter(([,time]) => Number.isSafeInteger(time) && time > 0).sort((a,b) => a[1]-b[1]);
    if (!entries.length) return 'empty';
    // Claim before sending. A concurrent worker, refresh, or a lost response cannot resend it.
    const [key, time] = entries[0];
    if (!await swap(key, time, -time)) return 'changed';
    let status;
    try { status = await send(false); } catch { status = 'unknown'; }
    if (status === 'accepted') await swap(key, -time, null);
    if (status === 'rejected') await swap(key, -time, time);
    // An ambiguous response remains marked until checked in Aligo's sending history.
    return status;
  }
  async function check() {
    await signIn();
    const snapshot = await (await db('')).json();
    return Object.values(snapshot || {}).filter(value => value > 0).length;
  }
  return { poll, check, test: () => send(true) };
}

async function main() {
  const worker = createWorker(process.env);
  if (process.argv[2] === '--check') {
    console.log('Firebase queue accessible, waiting:', await worker.check());
    return;
  }
  if (process.argv[2] === '--test') {
    const status = await worker.test();
    console.log('Aligo test mode:', status);
    if (status !== 'accepted') process.exitCode = 1;
    return;
  }
  if (process.argv[2] !== '--run') throw new Error('Specify --test, --check or --run');
  let wait = 15000;
  for (;;) {
    let result;
    try { result = await worker.poll(); } catch { result = 'connection-error'; }
    if (result !== 'empty') console.log(new Date().toISOString(), result);
    wait = ['rejected','connection-error'].includes(result) ? Math.min(wait * 2, 900000) : 15000;
    await delay(wait);
  }
}
if (require.main === module) main().catch(() => { console.error('Check worker settings or connectivity.'); process.exitCode = 1; });
module.exports = { createWorker, message };
