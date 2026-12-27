// Run without Firebase or member accounts.
const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const html = fs.readFileSync("index.html","utf8");
const start = html.indexOf("  function addNewsWrites(");
const end = html.indexOf("  var newsList =",start);
assert(start > 0 && end > start);
const db = "gyoha-guitar";
const ctx = { DB_PATH:db, formatDateFull:d=>d, monthlyRecitalDateInfo:r=>r };
vm.runInNewContext(html.slice(start,end),ctx);

const before = {scores:{old:{}}, videos:{removed:{}}, rehearsals:{a:{}}, monthlyRecitals:{m:{}}};
const after = {scores:{old:{},fresh:{}}, videos:{}, rehearsals:{a:{}}, monthlyRecitals:{m:{}}};
const changes = {
  [db+"/scores/fresh"]:{title:"New"},
  [db+"/scores/old/title"]:"Edited",
  [db+"/scores/old/parts"]:[],
  [db+"/videos/removed"]:null,
  [db+"/monthlyRecitals/m/dateOverride"]:"2026-11-30",
  [db+"/members/user/name"]:"private",
  [db+"-phones/user"]:"private",
  [db+"/rehearsals/a/attendance/user"]:true,
  [db+"/rehearsals/a/externalAttendees"]:["private"]
};
ctx.addNewsWrites(changes,before,after);
const prefix = db+"/recentChanges/";
assert.equal(Object.keys(changes).filter(k=>k.startsWith(prefix)).length,4);
assert.equal(changes[prefix+"scores/fresh"].edited,false);
assert.equal(changes[prefix+"scores/old"].edited,true);
assert.equal(changes[prefix+"videos/removed"],null);
assert.equal(changes[prefix+"monthlyRecitals/m"].edited,true);
const schedule = {[db+"/rehearsals/a/startTime"]:"20:20"};
ctx.addNewsWrites(schedule,before,after);
assert.equal(schedule[prefix+"rehearsals/a"].edited,true);

const state = {scores:[],monthlyRecitals:[],rehearsals:[]};
const data = {recentChanges:{videos:{},scores:{}},videos:{}};
const at = Date.parse("2027-01-01T12:00:00+09:00");
data.recentChanges.videos.gone = {at:at+100};
data.videos.legacy = {date:"2030-01-01",url:"https://1drv.ms/v/example"};
for(let i=0;i<25;i++){
  state.scores.push({id:"s"+i,title:"score "+i});
  data.recentChanges.scores["s"+i] = {at:at+i};
}
const rows = ctx.newsItems(data,state);
assert.equal(rows.length,27); // All 25 updates plus the two course announcements.
assert.equal(rows[0].id,"s24");
assert.equal(rows[24].id,"s0");
assert(!rows.some(r=>r.kind==="videos"));
console.log("KHCG_RECENT_NEWS_OK");
