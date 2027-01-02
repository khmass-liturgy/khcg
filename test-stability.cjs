const fs = require('fs');
const assert = require('assert');
const vm = require('vm');

const html = fs.readFileSync('index.html', 'utf8');
const start = html.indexOf('  function cloneData(');
const end = html.indexOf('  function queueLegacyPhoneMigration(');
assert(start !== -1 && end > start, '저장 도우미 함수를 찾지 못했습니다.');

const sandbox = { pendingWrites: {} };
vm.runInNewContext(html.slice(start, end), sandbox);
const plain = value => JSON.parse(JSON.stringify(value));

const before = { a: { title: '이전 제목', memo: '메모' }, b: { title: '다른 악보' } };
const after = { a: { title: '새 제목', memo: '메모' }, b: { title: '다른 악보' } };
const changes = {};
sandbox.diffValues(before, after, 'gyoha-guitar/scores', changes);
assert.deepStrictEqual(plain(changes), { 'gyoha-guitar/scores/a/title': '새 제목' });
assert.deepStrictEqual(plain(sandbox.applyWrites(before, changes, 'gyoha-guitar/scores')), after);

const concurrent = { a: { title: '이전 제목', memo: '다른 운영자가 쓴 메모' }, b: { title: '다른 악보' } };
assert.deepStrictEqual(plain(sandbox.applyWrites(concurrent, changes, 'gyoha-guitar/scores')), {
  a: { title: '새 제목', memo: '다른 운영자가 쓴 메모' }, b: { title: '다른 악보' }
});

sandbox.queueWrite('gyoha-guitar/members/new', { id: 'new', name: '단원', part: '1st' });
sandbox.queueWrite('gyoha-guitar/members/new/name', '수정된 단원');
assert.deepStrictEqual(plain(sandbox.pendingWrites), {
  'gyoha-guitar/members/new': { id: 'new', name: '수정된 단원', part: '1st' }
});

const phones = { a: '010-0000-0001', b: '010-0000-0002' };
assert.deepStrictEqual(plain(sandbox.applyWrites(phones, {
  'gyoha-guitar-phones/a': '010-0000-9999'
}, 'gyoha-guitar-phones')), { a: '010-0000-9999', b: '010-0000-0002' });

assert.deepStrictEqual(plain(sandbox.applyWrites(before, {
  'gyoha-guitar/scores/a': null
}, 'gyoha-guitar/scores')), { b: { title: '다른 악보' } });

assert.match(html, /db\.ref\(\)\.update\(writes\)/);
assert.match(html, /remoteMainData = applyWrites\(remoteMainData, writes, DB_PATH\)/);
assert.match(html, /remotePhonesData = applyWrites\(remotePhonesData, writes, PHONES_PATH\)/);
assert.doesNotMatch(html, /db\.ref\(DB_PATH\)\.set\(/);
assert.match(html, /if\(!isAdminUser\(\) \|\| !phonesLoaded\)/);
assert.match(html, /if\(audioSaving \|\| saveDebounceTimer \|\| saveInFlight \|\| Object\.keys\(pendingWrites\)\.length\)/);

// 실제 화면 재구성 함수에서 연락처 지연 로딩과 로컬 변경 보존을 확인한다.
const runtimeStart = html.indexOf('  function mergeMemberPhones(');
const runtimeEnd = html.indexOf('  function attachPhonesListener(');
const runtime = {
  DB_PATH: 'gyoha-guitar', PHONES_PATH: 'gyoha-guitar-phones',
  ADMIN_EMAILS: ['trsumun@gmail.com'], auth: { currentUser: null }, googleUser: null,
  dataLoaded: true, phonesLoaded: false, remotePhonesData: {},
  remoteMainData: { members: { a: { id: 'a', name: 'A' }, b: { id: 'b', name: 'B' } } },
  memberPhonesMap: {}, pendingWrites: {}, activeWrites: null,
  state: { scores: [], members: [], rehearsals: [], monthlyRecitals: [], sample: false },
  objToArray: obj => Object.values(obj || {}),
  ensureMonthlyRecitalSlots: () => false, renderAll: () => {},
  seedSampleData: () => { throw new Error('예시 데이터가 생성되면 안 됩니다.'); },
  saveState: () => {}, scheduleSaveState: () => {}
};
assert(runtimeStart !== -1 && runtimeEnd > runtimeStart);
const migrationStart = html.indexOf('  var DEFAULT_REHEARSAL_TIME');
const migrationEnd = html.indexOf('  function arrayToObj(');
assert(migrationStart !== -1 && migrationEnd > migrationStart);
vm.runInNewContext(html.slice(migrationStart, migrationEnd), runtime);
vm.runInNewContext(html.slice(runtimeStart, runtimeEnd), runtime);
runtime.renderStateFromRemote();
assert.deepStrictEqual(runtime.state.members.map(m => m.phone), ['', '']);
runtime.phonesLoaded = true;
runtime.remotePhonesData = { a: '111', b: '222' };
runtime.renderStateFromRemote();
assert.deepStrictEqual(runtime.state.members.map(m => m.phone), ['111', '222']);
runtime.pendingWrites['gyoha-guitar-phones/a'] = '999';
runtime.remoteMainData.members.b.name = '다른 탭에서 수정';
runtime.renderStateFromRemote();
assert.deepStrictEqual(runtime.state.members.map(m => [m.name, m.phone]),
  [['A', '999'], ['다른 탭에서 수정', '222']]);

runtime.auth.currentUser = { uid: 'admin', email: 'trsumun@gmail.com', emailVerified: true };
assert.strictEqual(runtime.isAdminUser(), false);
runtime.googleUser = runtime.auth.currentUser;
assert.strictEqual(runtime.isAdminUser(), true);
runtime.pendingWrites = {};
runtime.remoteMainData = { members: { c: { id: 'c', name: 'C', phone: '333' } } };
runtime.remotePhonesData = {};
runtime.renderStateFromRemote();
assert.strictEqual(runtime.pendingWrites['gyoha-guitar-phones/c'], '333');
assert.strictEqual(runtime.pendingWrites['gyoha-guitar/members/c/phone'], null);

// 원격 자료를 다시 읽어도 저장된 시각과 아직 저장 중인 시각을 유지한다.
runtime.remoteMainData = { rehearsals: {
  a: { id: 'a', time: '19:35' }, b: { id: 'b' }, c: { id: 'c', time: '24:00' }
} };
runtime.pendingWrites = {};
runtime.renderStateFromRemote();
assert.deepStrictEqual(runtime.state.rehearsals.map(r => r.time), ['19:35', '20:10', '20:10']);
assert.strictEqual(runtime.migrateData(), false);
runtime.pendingWrites['gyoha-guitar/rehearsals/a/time'] = '00:00';
runtime.renderStateFromRemote();
assert.strictEqual(runtime.state.rehearsals[0].time, '00:00');

// 구버전이 time만 다시 저장해도 지정 시각을 표시하고, 자동 재저장하지 않는다.
runtime.pendingWrites = {};
runtime.remoteMainData.rehearsals = {
  a: { id: 'a', time: '20:10', startTime: '12:30' },
  b: { id: 'b', time: '19:15', startTime: 'invalid' }
};
runtime.saveState = () => { throw new Error('시작 시간의 반복 저장'); };
runtime.renderStateFromRemote();
assert.deepStrictEqual(runtime.state.rehearsals.map(r => r.time), ['12:30', '19:15']);
assert.strictEqual(runtime.savedViewState.rehearsals[0].time, '12:30');
assert.strictEqual(runtime.remoteMainData.rehearsals.a.time, '20:10');
runtime.pendingWrites['gyoha-guitar/rehearsals/a/startTime'] = '20:10';
runtime.renderStateFromRemote();
assert.strictEqual(runtime.state.rehearsals[0].time, '20:10');

// 직접 지정한 날짜는 회차에만 적용되고 자동 날짜로 복원하면 최신 연습 일정을 따른다.
const datesStart = html.indexOf('  var MONTHLY_RECITAL_START_KEY');
const datesEnd = html.indexOf('  function ensureMonthlyRecitalSlots(');
assert(datesStart !== -1 && datesEnd > datesStart);
const rehearsal = { date: '2026-12-17', monthlyRecital: true };
const dates = { state: { rehearsals: [rehearsal] } };
vm.runInNewContext(html.slice(datesStart, datesEnd), dates);
const recital = dates.createMonthlyRecital('2026-12');
assert.strictEqual(dates.monthlyRecitalDateInfo(recital).date, '2026-12-17');
recital.dateOverride = '2027-01-02';
rehearsal.date = '2026-12-23';
assert.strictEqual(dates.monthlyRecitalDateInfo(recital).date, '2027-01-02');
assert.strictEqual(dates.monthlyRecitalDateInfo(dates.createMonthlyRecital('2027-01')).date, '2027-01-28');
delete recital.dateOverride;
assert.strictEqual(dates.monthlyRecitalDateInfo(recital).date, '2026-12-23');
rehearsal.cancelled = true;
assert.strictEqual(dates.monthlyRecitalDateInfo(recital).date, '2026-12-24');

console.log('KHCG_STABILITY_TEST_OK');
