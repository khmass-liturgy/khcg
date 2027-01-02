const assert = require("node:assert/strict");
const vm = require("node:vm");
const html = require("node:fs").readFileSync("index.html","utf8");
const rules = require("./database.rules.json").rules;
const root = "gyoha-guitar";
const audio = root+"-audio";
for(const op of [".read",".write"]){
  assert.equal(rules[audio].$score.$audio[op],rules[root][op]);
}
const elements = {};
let admin = true;
const ctx = {
  DB_PATH:root, uid:()=>"fresh", escapeHtml:String, isAdminUser:()=>admin,
  document:{getElementById:id=>elements[id]??={}},
  state:{scores:[]}
};
vm.runInNewContext(html.slice(html.indexOf("  function audioPath("),html.indexOf("  function scoreCardHtml(")),ctx);
const score = {id:"s1",title:"Trio",audioKey:"full",parts:[
  {name:"1st",audioKey:"one"},{name:"2nd"},{name:"3rd",audioKey:"three"}
]};
ctx.state.scores.push(score);
ctx.audioScoreId=score.id;
ctx.drawAudioRows();
assert.equal(elements.audioRows.innerHTML.match(/data-do="pick"/g).length,4);
admin=false;
ctx.drawAudioRows();
assert.doesNotMatch(elements.audioRows.innerHTML,/교체|삭제|올리기|2nd/);
assert.equal(elements.audioRows.innerHTML.match(/듣기/g).length,3);
assert.equal(ctx.audioButton({id:"empty"}),"");
assert.equal(ctx.audioButton({type:"공지"}),"");
const changes=ctx.audioChanges(score,1,"YWJj");
assert.equal(changes[audio+"/s1/one"],null);
assert.equal(changes[audio+"/s1/fresh"],"YWJj");
assert.equal(changes[root+"/scores/s1/parts/0/audioKey"],"fresh");
assert.equal(Object.keys(changes).length,4);
assert.equal(ctx.audioChanges(score,0,null)[root+"/scores/s1/audioKey"],null);
assert.deepEqual([...ctx.removedAudio(score,{...score,parts:[{name:"new",audioKey:"three"}]})],["one"]);
assert.deepEqual([...ctx.removedAudio(score,null)],["full","one","three"]);
assert.throws(()=>ctx.audioPath("bad/path","key"));
Promise.all([
  assert.rejects(ctx.readPracticeMp3({name:"big.mp3",size:10485761}),/10 MB/),
  assert.rejects(ctx.readPracticeMp3(new File(["junk"],"fake.mp3")),/형식/)
]).then(()=>console.log("KHCG_SCORE_AUDIO_OK"));
