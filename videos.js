import { VideoDrive } from './video-drive.js?v=20261226-1';
import { OneDriveFolder, videoLink } from './video-folder.js?v=20261226-1';
import { seconds,stamp,renderClip,tempFile } from './video-editor.js?v=20261226-1';

const markup = `
<div class="v-admin" hidden>
  <div class="v-tools">
    <button class="btn-primary" id="vEdit">＋ 연주별 영상 편집</button>
    <button class="btn-secondary" id="vAddLink">공유 링크 등록</button>
    <button class="btn-secondary" id="vManage">저장 공간 관리</button>
  </div>
  <div id="vStorage" class="v-box" hidden>
    <h3>저장 공간</h3>
    <div class="v-line">
      <select id="vProvider" aria-label="저장소"><option value="one">Microsoft OneDrive</option><option value="google">Google Drive</option></select>
      <button id="vConnect" class="btn-secondary">동기화 폴더 선택</button>
      <button id="vReload" class="btn-text" hidden>사용량 갱신</button>
      <button id="vSync" class="btn-text" hidden>단원 권한 동기화</button>
    </div>
    <p class="v-note" id="vHelp"></p>
    <details id="vOnline" class="v-note">
      <summary>다른 PC의 용량을 쓰지 않고 OneDrive로 공유하기</summary>
      <ol>
        <li>원본은 공유하지 말고, 편집본만 ‘특정 사용자 · 보기’로 공유하세요. 해당 파일의 링크를 복사해 아래 목록에 등록합니다.</li>
        <li>동기화 완료 후 탐색기에서 영상 폴더를 우클릭해 <b>공간 확보</b>를 누르면 온라인에 남습니다. 삭제하지 마세요.</li>
        <li>다른 PC에서는 OneDrive 설정 → 계정 → 폴더 선택에서 영상 폴더를 해제할 수 있습니다. 공유 링크로 재생할 수 있습니다.</li>
      </ol>
      <b>동기화 폴더 없이 웹으로 올리기</b>
      <p>편집 구간의 ‘내려받기’로 동기화하지 않는 폴더에 저장한 후, OneDrive 웹에서 파일을 업로드하세요. 웹 업로드만으로 다른 PC의 동기화 설정이 바뀌지는 않습니다.</p>
      <div class="v-line"><a class="btn-secondary" target="_blank" rel="noopener noreferrer" href="https://onedrive.live.com/">OneDrive 웹 열기 ↗</a>
      <button id="vWebLink" class="btn-secondary">업로드한 링크 등록</button></div>
    </details>
    <div id="vQuota"></div>
    <div id="vFiles"></div>
  </div>
  <div class="v-box" id="vEditor" hidden>
    <div class="v-between"><h3>연주별 영상 편집</h3><button id="vClose" class="btn-text">편집 닫기</button></div>
    <div class="v-line"><label class="btn-secondary v-file">원본 영상 선택<input type="file" id="vSource" accept="video/*,.mkv,.m4v,.mov"></label>
      <button id="vBackup" class="btn-text" disabled>원본 따로 백업</button></div>
    <p id="vSourceInfo" class="v-note">PC Chrome·Edge 권장 · 원본은 기기에서 편집합니다. 백업은 선택 사항입니다.</p>
    <details class="v-note"><summary>잘라서 올리는 방법과 예상 용량</summary>
      <ol>
        <li>원본을 열고 시작과 끝에서 각각 버튼을 누르세요. 시각을 직접 입력해도 됩니다.</li>
        <li>월례발표회와 발표 순서를 선택하거나 공연명, 연주자, 곡명을 적고 구간을 추가하세요. 다음 연주도 반복합니다.</li>
        <li>구간을 미리 보고 개별 또는 전체 저장을 누르세요. 1시간 기준 720p 약 1.2 GB, 1080p 약 2.3 GB입니다. 실제 크기는 영상에 따라 달라집니다.</li>
        <li>OneDrive는 동기화 후 ‘링크 등록’이 필요합니다. Google Drive는 승인 단원에게 바로 게시합니다. 작업 중에는 탭을 닫지 마세요.</li>
      </ol>
      편집 도구 <a href="https://registry.npmjs.org/mediabunny/-/mediabunny-1.66.8.tgz">Mediabunny 1.66.8 소스</a> · <a href="vendor/mediabunny/LICENSE">MPL 2.0</a>
    </details>
    <div class="v-work" hidden>
      <div class="v-screen">
        <div class="v-stage"><video id="vPlayer" controls playsinline preload="metadata"></video>
          <div id="vCaption" hidden><strong></strong><span></span></div>
        </div>
        <div class="v-line v-between"><output id="vClock">00:00:00</output><button id="vPreview" class="btn-secondary">구간 미리보기</button></div>
        <div class="v-timeline"><div></div></div>
        <div class="v-pair">
          <div><button id="vIn" class="btn-secondary">현재 위치로 시작</button><label>시작 시각<input id="vStart" value="00:00:00"></label></div>
          <div><button id="vOut" class="btn-secondary">현재 위치로 끝</button><label>끝 시각<input id="vEnd"></label></div>
        </div>
        <p class="v-note">시:분:초 또는 분:초로 입력할 수 있습니다. 예) 01:24:10.5</p>
      </div>
      <div class="v-fields">
        <label>행사<select id="vRecital"><option value="">기타 연주회 · 직접 입력</option></select></label>
        <label>발표 순서<select id="vOrder"><option value="">직접 입력</option></select></label>
        <label>공연명<input id="vTitle" maxlength="90" placeholder="예) 제3회 송년연주회"></label>
        <label>공연 날짜<input type="date" id="vDate"></label>
        <label>연주자<input id="vName" maxlength="60" placeholder="이름 또는 합주팀"></label>
        <label>곡명<input id="vSong" maxlength="130" placeholder="곡명 · 작곡자"></label>
        <label>영상 캡션<select id="vAlways"><option value="no">첫 7초에 연주자와 곡명</option><option value="yes">구간 내내 연주자와 곡명</option></select></label>
        <div class="v-line"><button id="vAdd" class="btn-primary">＋ 구간 추가</button><button id="vCancelEdit" class="btn-text" hidden>수정 취소</button></div>
      </div>
    </div>
    <div id="vQueue" hidden>
      <div class="v-between"><h3 id="vCount"></h3>
        <select id="vQuality" aria-label="화질"><option value="720">720p · 용량 절약</option><option value="1080">1080p · 고화질</option></select>
      </div>
      <div id="vCuts"></div>
      <p class="v-note" id="vEstimate"></p>
      <button class="btn-primary" id="vAll">전체 편집본 저장</button>
    </div>
    <div id="vDownloads"></div>
  </div>
  <form class="v-box" id="vLink" hidden>
    <div class="v-between"><h3>연주 영상 등록</h3><button type="button" id="vCancelLink" class="btn-text">취소</button></div>
    <div class="v-pair">
      <label>공연명<input id="vLinkTitle" required maxlength="90"></label>
      <label>공연 날짜<input type="date" id="vLinkDate" required></label>
      <label>연주자<input id="vLinkName" required maxlength="60"></label>
      <label>곡명<input id="vLinkSong" required maxlength="130"></label>
    </div>
    <label>동영상 보기 링크<input type="url" required id="vUrl" maxlength="4096" placeholder="OneDrive 또는 Google Drive의 파일 공유 링크"></label>
    <p id="vLinkHint" class="v-note"></p>
    <button type="submit" class="btn-primary">목록에 저장</button>
  </form>
  <div id="vBusy" hidden><span id="vStep"></span><progress max="1"></progress><button id="vStop" class="btn-text">작업 중지</button></div>
</div>
<div id="vStatus" role="status"></div>
<div id="vWatch" class="v-box" hidden></div>
<div class="v-between"><h3 id="vTotal">영상 목록</h3><input type="search" id="vSearch" aria-label="영상 검색" placeholder="연주자 · 곡명 · 공연명 검색"></div>
<div id="vLibrary"></div>`;

const bytes=n=> n>=1e9?(n/1e9).toFixed(2)+' GB':(n/1e6).toFixed(1)+' MB';
const sum=items=>items.reduce((a,x)=>a+Number(x.size||0),0);
function el(tag,text,style){
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  if(style) node.className=style;
  return node;
}
function button(label,fn,style='btn-text'){
  const b=el('button',label,style);
  b.type='button';
  b.onclick=fn;
  return b;
}
function link(label,href){
  const a=el('a',label,'btn-secondary');
  a.href=href;
  a.target='_blank';
  a.rel='noopener noreferrer';
  return a;
}
function item(title,description,...actions){
  const row=el('div',undefined,'v-row'), content=el('div'),tools=el('div',undefined,'v-line');
  content.append(el('strong',title),el('div',description,'v-note'));
  tools.append(...actions);
  row.append(content,tools);
  return row;
}

export function mount(root,app){
  root.removeAttribute('aria-live');
  root.innerHTML=markup;
  const $=id=>root.querySelector('#v'+id), admin=app.isAdmin();
  const drive=new VideoDrive(app),one=new OneDriveFolder();
  const google=()=>$('Provider').value==='google';
  const player=$('Player'), queue=[], urls=[];
  let source, sourceUrl, sourceTemp, preview, editing=-1, busy, editId, connectedFiles=[];
  let watching=new URL(location.href).searchParams.get('video');
  const status=(message,error=false)=>{
    $('Status').textContent=message;
    $('Status').classList.toggle('v-error',error);
    if(error) $('Status').scrollIntoView({block:'nearest'});
  };
  const guard=()=>{
    if(!app.isAdmin()) throw Error('운영자 로그인이 필요합니다.');
  };
  function report(error){
    if(error.name==='AbortError') return status('작업을 취소했습니다.');
    const messages={'auth/popup-closed-by-user':'Google Drive 연결을 취소했습니다.',
      'auth/user-mismatch':'운영자와 동일한 Google 계정으로 연결해 주세요.',
      'auth/popup-blocked':'팝업을 허용하고 다시 연결해 주세요.'};
    status(messages[error.code] || (error.name==='QuotaExceededError' ? '임시 저장 공간이 부족합니다. 기기 공간을 확보해 주세요.' :
      error.message || '처리하지 못했습니다. 연결을 확인해 주세요.'),true);
  }
  async function task(job){
    if(busy) return;
    const ctrl=new AbortController();
    busy=ctrl;
    status('');
    const controls=[...root.querySelectorAll('.v-admin button:not(:disabled),.v-admin input:not(:disabled),.v-admin select:not(:disabled)')].filter(b=>b!==$('Stop'));
    controls.forEach(b=>b.disabled=true);
    $('Busy').hidden=false;
    function progress(label,ratio=0){
      $('Step').textContent=label+' · '+Math.round(ratio*100)+'%';
      $('Busy').querySelector('progress').value=ratio;
    }
    try{guard();progress('준비 중');await job(progress,ctrl.signal);}
    catch(e){report(ctrl.signal.aborted ? ctrl.signal.reason : e);}
    finally{
      busy=null;
      $('Busy').hidden=true;
      controls.forEach(b=>b.disabled=false);
      $('Backup').disabled=!source;
      providerUI();
    }
  }
  $('Stop').onclick=()=>busy?.abort();
  function beforeLeave(e){if(busy){e.preventDefault();e.returnValue='';}}
  function pageHidden(event){if(!event.persisted)dispose();}
  window.addEventListener('beforeunload',beforeLeave);
  window.addEventListener('pagehide',pageHidden);
  const shareUrl=id=>{const u=new URL(location.pathname,location.origin);u.searchParams.set('video',id);return u.href;};
  async function share(id,video,copy){
    const url=shareUrl(id);
    try{
      if(!copy && navigator.share) await navigator.share({title:video.song,text:video.performer+' · '+video.song,url});
      else {await navigator.clipboard.writeText(url);status('단원용 영상 링크를 복사했습니다.');}
    }catch(e){if(e.name!=='AbortError') prompt('단원용 링크를 복사해 주세요.',url);}
  }
  function view(id){
    const v=app.videos()[id], box=$('Watch');
    box.replaceChildren();
    box.hidden=!v;
    if(!v){if(id) status('게시가 종료되었거나 없는 영상입니다.');return;}
    const ref=videoLink(v.url);
    if(!ref) return;
    watching=id;box.dataset.current=JSON.stringify(v);
    const title=el('div',undefined,'v-between');
    title.append(el('h3',v.performer+' · '+v.song),button('닫기',()=>{
      watching=null;box.replaceChildren();box.hidden=true;
      history.replaceState(null,'',location.pathname);
    }));
    box.append(title,el('p',v.date+' · '+v.title,'v-note'));
    const fileId=ref.provider==='Google Drive' && new URL(ref.url).pathname.match(/^\/file\/d\/([\w-]+)/)?.[1];
    if(fileId){
      const frame=el('iframe');
      frame.src='https://drive.google.com/file/d/'+fileId+'/preview';
      frame.allowFullscreen=true;frame.title=v.song;
      box.append(frame);
    }
    const tools=el('div',undefined,'v-line');
    tools.append(link(ref.provider+'에서 재생 ↗',ref.url),button('링크 복사',()=>share(id,v,true)));
    box.append(tools,el('p','영상이 열리지 않으면 해당 저장소에서 보기 권한을 받은 계정으로 로그인해 주세요.','v-note'));
    box.scrollIntoView({block:'nearest'});
  }
  function library(){
    const term=$('Search').value.trim().toLowerCase();
    const records=Object.entries(app.videos()).filter(([,v])=>v && typeof v.date==='string' && videoLink(v.url) &&
      [v.title,v.performer,v.song,v.date].join(' ').toLowerCase().includes(term))
      .sort(([,a],[,b])=>b.date.localeCompare(a.date)||(a.start||0)-(b.start||0));
    $('Total').textContent='영상 목록 · '+records.length+'편';
    const list=$('Library');
    list.replaceChildren();
    if(!records.length) list.append(el('div',term?'검색 결과가 없습니다.':'아직 게시된 연주 영상이 없습니다.','v-empty'));
    for(const [id,v] of records){
      const ref=videoLink(v.url);
      const play=button('▶ 재생',()=>{history.replaceState(null,'',shareUrl(id));view(id);},'btn-secondary');
      const buttons=[play,button('링크 복사',()=>share(id,v,true))];
      if(navigator.share)buttons.push(button('공유',()=>share(id,v,false)));
      if(admin){
        buttons.push(button('수정',()=>openLink(v,id)),button('목록에서 내리기',async()=>{
          if(busy||!confirm('홈페이지에서 내릴까요? 저장소 파일과 보기 권한은 남습니다.'))return;
          try{await app.save(id,null);status('게시를 내렸습니다. 저장소에서도 보기 권한을 확인해 주세요.');}catch(e){report(e);}
        }));
      }
      list.append(item(v.performer+' · '+v.song,v.date+'  /  '+v.title+'  ·  '+ref.provider+(v.duration?'  ·  '+stamp(v.duration):''),...buttons));
    }
  }
  $('Search').oninput=library;
  function openLink(v={},id=null){
    if(!admin || busy)return;
    editId=id;
    $('LinkTitle').value=v.title||'';
    $('LinkDate').value=v.date||app.today();
    $('LinkName').value=v.performer||'';
    $('LinkSong').value=v.song||'';
    $('Url').value=v.url||'';
    $('Url').readOnly=!!v.driveId;
    $('LinkHint').textContent=v.driveId?'목록 정보만 변경됩니다. 영상에 새긴 자막은 원본에서 다시 편집해 주세요.':
      '동기화 완료 후 파일 공유에서 ‘특정 사용자 · 보기’로 단원에게 권한을 주고 링크를 붙여넣으세요. 공개 링크는 외부에서도 열립니다.';
    $('Link').hidden=false;
    $('Link').scrollIntoView({block:'center'});
    $('Url').focus();
  }
  $('AddLink').onclick=()=>openLink();
  $('WebLink').onclick=()=>openLink();
  $('CancelLink').onclick=()=>$('Link').hidden=true;
  $('Link').onsubmit=async e=>{
    e.preventDefault();
    if(busy||!app.isAdmin())return;
    const ref=videoLink($('Url').value);
    if(!ref) return status('OneDrive 또는 Google Drive의 동영상 파일 링크를 확인해 주세요.',true);
    const v={title:$('LinkTitle').value.trim(),date:$('LinkDate').value,performer:$('LinkName').value.trim(),song:$('LinkSong').value.trim(),url:ref.url};
    if(!v.title||!v.song||!v.performer)return status('공연명, 연주자와 곡명을 입력해 주세요.',true);
    const prior=app.videos()[editId];
    if(editId&&!prior)return status('이미 내려간 영상입니다.',true);
    if(!confirm('연주자의 동의와 보기 권한을 확인하셨나요? 승인 단원에게 이 링크를 게시합니다.'))return;
    try{
      await app.save(editId||crypto.randomUUID(),{...(prior?.url===v.url?prior:{}),...v});
      $('Link').hidden=true;status('영상 목록에 저장했습니다.');
    }catch(e){report(e);}
  };

  function providerUI(){
    const g=google(),connected=g?drive.connected:!!one.root;
    $('Connect').textContent=g?(connected?'Google 계정 재연결':'Google Drive 연결'):(connected?'폴더 변경':'동기화 폴더 선택');
    $('Sync').hidden=!g||!connected;
    $('Online').hidden=g;
    $('Reload').hidden=!connected;
    $('Help').textContent=g?
      '운영자 Google 계정으로 연결하세요. 게시 시 전용 폴더에 승인 단원의 보기 권한을 설정합니다. 단원 변경 후 권한을 동기화하세요. 원본은 내 드라이브에 별도로 백업합니다.':
      'PC OneDrive의 ‘교하성당 클래식기타반 연주영상’처럼 공유되지 않은 전용 폴더를 선택하세요. 동기화 완료 후 편집본에만 보기 권한을 지정하고 링크를 등록하세요.';
    $('All').textContent=g?'전체 편집 후 단원에게 게시':'전체 편집 후 OneDrive 폴더에 저장';
    if(!connected){$('Quota').replaceChildren();$('Files').replaceChildren();}
  }
  const localKey=()=> 'khcg.video.'+app.user().uid;
  function rememberFile(name,clip){
    try{sessionStorage.setItem(localKey()+name,JSON.stringify(clip));}catch{}
  }
  function recalled(name){
    try{return JSON.parse(sessionStorage.getItem(localKey()+name))||{};}catch{return {};}
  }
  async function storage(){
    const g=google();
    const {files,quota}=g?await drive.status():{files:await one.files()};
    connectedFiles=files.filter(f=>g?['original','clip'].includes(f.appProperties?.kind):true);
    const originals=connectedFiles.filter(f=>g?f.appProperties.kind==='original':f.original);
    const total=sum(connectedFiles);
    $('Quota').textContent=(g?'Google Drive 전체 '+bytes(quota.usage)+(quota.limit?' / '+bytes(quota.limit):''):'선택한 폴더 · '+one.root.name)+
      '   |   원본 '+bytes(sum(originals))+'  ·  편집본 '+bytes(total-sum(originals));
    const box=$('Files');
    box.replaceChildren();
    connectedFiles.sort((a,b)=>b.size-a.size);
    for(const file of connectedFiles){
      const original=originals.includes(file);
      const actions=[];
      if(original) actions.push(button('편집하기',()=>loadOriginal(file)));
      if(g){
        actions.push(link('열기','https://drive.google.com/file/d/'+file.id+'/view'));
        actions.push(button('휴지통',()=>task(async()=>{
          if(!confirm(file.name+' 파일을 Google Drive 휴지통으로 이동할까요? 게시된 영상은 목록에서도 내립니다.'))return;
          await drive.trash(file.id,file.appProperties.kind);
          for(const [id,v] of Object.entries(app.videos()))if(v.driveId===file.id) await app.save(id,null);
          await storage();
          status('휴지통으로 이동했습니다. 용량은 Drive 휴지통을 비운 뒤 확보됩니다.');
        })));
      }else if(!original)actions.push(button('링크 등록',()=>openLink(recalled(file.name))));
      box.append(item(file.name,(original?'원본':'편집본')+' · '+bytes(file.size),...actions));
    }
    if(!g) box.append(el('p','이 폴더의 파일 합계입니다. OneDrive 전체 잔여 용량은 웹에서 확인하세요.','v-note'),
      link('OneDrive에서 권한·용량 관리 ↗','https://onedrive.live.com/'));
  }
  $('Provider').onchange=()=>{
    providerUI();
    $('Files').replaceChildren();$('Quota').replaceChildren();
    if(google()?drive.connected:one.root)task(storage);
    renderQueue();
  };
  $('Connect').onclick=()=>task(async()=>{
    if(google())await drive.connect();else await one.connect();
    await storage();status('저장소가 연결되었습니다.');
  });
  $('Reload').onclick=()=>task(storage);
  $('Sync').onclick=()=>task(async()=>{
    if(!confirm('전용 폴더의 보기 권한을 현재 승인 단원과 일치시킬까요? 승인 취소된 계정의 보기 권한도 제거합니다.'))return;
    await drive.synchronize();
    status('Google Drive 전용 폴더의 단원 권한을 갱신했습니다.');
  });
  $('Manage').onclick=()=>$('Storage').hidden=!$('Storage').hidden;
  function showEditor(){
    $('Editor').hidden=false;$('Storage').hidden=false;
    $('Editor').scrollIntoView({block:'nearest'});
  }
  $('Edit').onclick=showEditor;
  $('Close').onclick=()=>{pause();$('Editor').hidden=true;};
  function needStorage(){
    if(google()?drive.connected:one.root)return;
    $('Storage').hidden=false;
    $('Storage').scrollIntoView({block:'center'});
    throw Error('위에서 '+(google()?'Google Drive 연결':'OneDrive 동기화 폴더 선택')+' 후 다시 시도해 주세요.');
  }
  function loadOriginal(file){
    if(!mayReplace())return;
    task(async(progress,signal)=>{
      if(!google())return chooseSource(await file.handle.getFile());
      const temp=await tempFile();
      try{
        const body=await drive.downloadOriginal(file.id,signal);
        let done=0;
        const count=new TransformStream({transform(block,c){
          done+=block.byteLength;progress('원본 불러오기',done/file.size);c.enqueue(block);
        }});
        await body.pipeThrough(count).pipeTo(await temp.handle.createWritable(),{signal});
        const blob=await temp.handle.getFile();
        if(blob.size!==Number(file.size))throw Error('원본을 다시 불러와 주세요.');
        chooseSource(new File([blob],file.name,{type:file.mimeType}),temp);
      }catch(e){await temp.remove();throw e;}
    });
  }
  $('Backup').onclick=()=>task(async(progress,signal)=>{
    needStorage();
    if(!source||!confirm('원본 '+bytes(source.size)+'을 별도로 백업할까요? 이미 보관 중이면 중복 저장하지 마세요.'))return;
    const report=p=>progress('원본 저장',p);
    if(google())await drive.upload(source,source.name,null,report,signal);
    else await one.write(source,true,report,signal);
    await storage();
    status(google()?'원본을 내 드라이브에 저장했습니다.':'원본을 폴더에 저장했습니다. OneDrive 동기화 상태를 확인해 주세요.');
  });

  function recitals(){
    const old=$('Recital').value;
    $('Recital').length=1;
    for(const r of app.recitals().sort((a,b)=>b.date.localeCompare(a.date)))
      $('Recital').add(new Option(r.title+' · '+r.date,r.id));
    $('Recital').value=old;
    orders();
  }
  function orders(select=false){
    const prior=$('Order').value;
    const recital=app.recitals().find(r=>r.id===$('Recital').value);
    $('Order').length=1;
    if(!recital)return;
    if(select){$('Title').value=recital.title;$('Date').value=recital.date;}
    recital.performances.forEach((p,i)=>$('Order').add(new Option((i+1)+'. '+p.presenter+' · '+p.piece,i)));
    if(!select)$('Order').value=prior;
  }
  $('Recital').onchange=()=>{
    orders(true);
    if(!$('Recital').value){$('Title').value='';$('Date').value=app.today();}
    $('Name').value=$('Song').value='';updateCaption();
  };
  $('Order').onchange=()=>{
    const r=app.recitals().find(r=>r.id===$('Recital').value);
    const part=r?.performances[$('Order').value];
    $('Name').value=part?.presenter||'';$('Song').value=part?.piece||'';updateCaption();
  };
  $('Date').value=app.today();
  function mayReplace(){return !queue.length || confirm('다른 원본을 열까요? 같은 탭에서 기존 원본을 다시 선택하면 추가한 구간을 불러올 수 있습니다.');}
  function draftKey(){return localKey()+'cuts:'+JSON.stringify([source.name,source.size,source.lastModified]);}
  function saveDraft(){
    if(!source)return;
    try{
      if(queue.length)sessionStorage.setItem(draftKey(),JSON.stringify(queue));
      else sessionStorage.removeItem(draftKey());
    }catch{}
  }
  function release(){
    player.pause();player.removeAttribute('src');player.load();
    if(sourceUrl)URL.revokeObjectURL(sourceUrl);
    sourceTemp?.remove();
    source=null;
  }
  function chooseSource(file,temp){
    release();
    queue.length=0;editing=-1;preview=null;
    source=file;sourceTemp=temp;
    sourceUrl=URL.createObjectURL(file);
    player.src=sourceUrl;
    $('SourceInfo').textContent=file.name+' · '+bytes(file.size);
    $('Backup').disabled=false;
    root.querySelector('.v-work').hidden=true;
    renderQueue();showEditor();
  }
  $('Source').onchange=()=>{
    const f=$('Source').files[0];$('Source').value='';
    if(f && mayReplace())chooseSource(f);
  };
  player.onerror=()=>{if(source)status('재생할 수 없는 파일입니다. H.264/AAC MP4를 권장합니다. 원본 백업은 가능합니다.',true);};
  player.onloadedmetadata=()=>{
    if(!Number.isFinite(player.duration)||player.duration<=0)return status('영상 길이를 확인할 수 없습니다. MP4 파일을 선택해 주세요.',true);
    $('SourceInfo').textContent+=' · '+stamp(player.duration);
    root.querySelector('.v-work').hidden=false;
    let draft;
    try{draft=JSON.parse(sessionStorage.getItem(draftKey()));}catch{}
    if(!queue.length && Array.isArray(draft) && draft.length &&
       draft.every(c=>c.start>=0 && c.end>c.start && c.end<=player.duration+.001) &&
       confirm('같은 파일의 편집 구간 '+draft.length+'개를 불러올까요?')){
      for(const c of draft){delete c.saved;queue.push(c);}
      renderQueue();
    }
    newCut(0);
    status('');
  };
  function updateCaption(){
    const cap=$('Caption');
    const c=preview||{performer:$('Name').value,song:$('Song').value};
    cap.hidden=!(c.performer||c.song)||(preview && !preview.always && player.currentTime-preview.start>=7);
    cap.firstChild.textContent=c.performer;cap.lastChild.textContent=c.song;
  }
  function selection(){
    const start=seconds($('Start').value),end=seconds($('End').value);
    const valid=start>=0 && end>start && end<=player.duration+.001;
    const bar=root.querySelector('.v-timeline div');
    bar.style.marginLeft=valid?start/player.duration*100+'%':'0';
    bar.style.width=valid?(end-start)/player.duration*100+'%':'0';
    return valid ? {start,end:Math.min(end,player.duration)} : null;
  }
  function newCut(start){
    editing=-1;preview=null;
    $('Add').textContent='＋ 구간 추가';$('CancelEdit').hidden=true;
    $('Start').value=stamp(start);$('End').value=stamp(player.duration);
    $('Order').value='';$('Name').value=$('Song').value='';
    updateCaption();selection();
  }
  $('Name').oninput=$('Song').oninput=()=>{preview=null;updateCaption();};
  $('Start').oninput=$('End').oninput=()=>{preview=null;selection();};
  $('In').onclick=()=>{$('Start').value=stamp(player.currentTime);preview=null;selection();};
  $('Out').onclick=()=>{$('End').value=stamp(player.currentTime);preview=null;selection();};
  player.ontimeupdate=()=>{
    $('Clock').textContent=stamp(player.currentTime);
    if(preview && player.currentTime>=preview.end){player.pause();preview=null;}
    updateCaption();
  };
  async function playCut(c){
    if(!c)return status('시작과 끝 시각을 원본 길이 안에서 선택해 주세요.',true);
    preview=c;player.currentTime=c.start;updateCaption();
    player.scrollIntoView({block:'nearest'});
    try{await player.play();}catch(e){report(e);}
  }
  function pick(){
    const span=selection();
    return span && {...span,title:$('Title').value.trim(),date:$('Date').value,performer:$('Name').value.trim(),
      song:$('Song').value.trim(),always:$('Always').value==='yes'};
  }
  $('Preview').onclick=()=>playCut(pick());
  $('CancelEdit').onclick=()=>newCut(queue.at(-1)?.end||0);
  $('Add').onclick=()=>{
    const c=pick();
    if(!c)return status('시작과 끝 시각을 확인하세요. 끝은 시작보다 늦어야 합니다.',true);
    if(!c.title||!c.date||!c.performer||!c.song)return status('공연명, 날짜, 연주자, 곡명을 모두 입력해 주세요.',true);
    if(editing===-1)queue.push(c);else queue[editing]=c;
    player.pause();newCut(c.end>=player.duration?0:c.end);
    saveDraft();renderQueue();status('구간 목록에 반영했습니다. 저장할 구간과 화질을 확인해 주세요.');
  };
  function editCut(i){
    const c=queue[i];editing=i;preview=null;player.pause();player.currentTime=c.start;
    $('Title').value=c.title;$('Date').value=c.date;$('Order').value='';
    $('Name').value=c.performer;$('Song').value=c.song;
    $('Start').value=stamp(c.start);$('End').value=stamp(c.end);
    $('Always').value=c.always?'yes':'no';
    $('CancelEdit').hidden=false;$('Add').textContent='구간 수정 완료';
    updateCaption();selection();player.scrollIntoView({block:'nearest'});
  }
  function renderQueue(){
    $('Queue').hidden=!queue.length;
    $('Count').textContent='편집 구간 · '+queue.length+'편';
    $('Cuts').replaceChildren();
    let duration=0;
    queue.forEach((c,i)=>{
      duration+=c.end-c.start;
      const tools=[button('미리보기',()=>playCut(c)),button('수정',()=>editCut(i)),
        button('제외',()=>{queue.splice(i,1);saveDraft();newCut(0);renderQueue();}),
        button('내려받기',()=>run([c],true)),button(google()?'게시':'폴더에 저장',()=>run([c]),'btn-secondary')];
      if(c.saved?.one)tools.push(button('링크 등록',()=>openLink(c)));
      const label=[stamp(c.start)+' – '+stamp(c.end),c.saved?.one,c.saved?.google].filter(Boolean).join(' · ');
      $('Cuts').append(item((i+1)+'. '+c.performer+' · '+c.song,label,...tools));
    });
    $('Estimate').textContent='총 '+stamp(duration)+' · 예상 '+bytes(duration*($('Quality').value==='720'?2660000:5160000)/8)+' · 페이지를 닫기 전에 저장하세요.';
  }
  $('Quality').onchange=renderQueue;
  $('All').onclick=()=>run(queue);

  function run(cuts,local=false){
    return task(async(progress,signal)=>{
      if(editing!==-1)throw Error('먼저 구간 수정을 완료하거나 취소해 주세요.');
      const g=google();
      if(!local)needStorage();
      const batch=local?cuts:cuts.filter(c=>!c.saved?.[g?'google':'one']);
      if(!batch.length)throw Error('이미 이 저장소에 저장했습니다. 다른 편집본이 필요하면 구간을 수정해 주세요.');
      if(!local && !confirm(g?
        '연주자의 동의를 확인하셨나요? 전용 폴더의 보기 권한을 승인 단원과 동기화하고 편집본 '+batch.length+'편을 게시합니다.':
        'OneDrive의 '+one.root.name+' 폴더에 편집본 '+batch.length+'편을 저장할까요? 저장 후에는 동기화와 링크 등록이 필요합니다.')) return;
      player.pause();
      const folder=!local && g?await drive.synchronize(true):null;
      let i=0;
      for(const c of batch){
        signal.throwIfAborted();
        const step=(++i)+'/'+batch.length+' '+c.performer;
        progress(step+' 편집 중');
        const temp=await renderClip(source,c,Number($('Quality').value),p=>progress(step+' 편집 중',p),signal);
        const file=temp.file;
        if(local){
          const url=URL.createObjectURL(file);
          urls.push({url,remove:temp.remove});
          const a=link('↓ '+file.name+' · '+bytes(file.size),url);a.download=file.name;
          const row=el('div',undefined,'v-line');
          row.append(a,link('OneDrive 웹에서 업로드 ↗','https://onedrive.live.com/'),
            button('업로드 후 링크 등록',()=>openLink(c)));
          $('Downloads').append(row);
          a.click();
          status('편집본을 만들었습니다. 웹 게시 시 파일을 OneDrive에 업로드한 뒤 해당 보기 링크를 등록하세요.');
          continue;
        }
        try{
          const show=p=>progress(step+(g?' 업로드 중':' 저장 중'),p);
          if(g){
            guard();
            const result=await drive.upload(file,file.name,folder,show,signal);
            const v={title:c.title,date:c.date,performer:c.performer,song:c.song,start:c.start,
              duration:c.end-c.start,driveId:result.id,size:file.size,url:'https://drive.google.com/file/d/'+result.id+'/view'};
            try{await app.save(result.id,v);}
            catch(e){
              throw Error('Drive에는 저장했지만 홈페이지 게시에 실패했습니다. 저장 공간 관리에서 영상 링크를 확인해 직접 등록하세요.');
            }
            c.saved={...c.saved,google:'Google Drive 게시 완료'};
          }else{
            const name=await one.write(file,false,show,signal);
            rememberFile(name,c);
            c.saved={...c.saved,one:name};
          }
        }finally{await temp.remove();}
      }
      if(!local){
        await storage();
        status(g?'게시 완료 · Drive에서 재생을 준비하는 동안 잠시 기다려 주세요.':'PC 폴더에 저장했습니다. OneDrive 동기화 완료 후 편집본의 보기 링크를 등록하세요.');
      }
    }).finally(renderQueue);
  }
  function pause(){player.pause();$('Watch').querySelector('iframe')?.remove();delete $('Watch').dataset.current;}
  function refresh(){
    library();
    if(admin)recitals();
    if(watching){
      const v=app.videos()[watching];
      if(!v||$('Watch').hidden||$('Watch').dataset.current!==JSON.stringify(v)){
        view(watching);
        $('Watch').dataset.current=JSON.stringify(v);
      }
    }
  }
  function dispose(){
    busy?.abort();drive.disconnect();pause();release();
    for(const f of urls){URL.revokeObjectURL(f.url);f.remove();}
    window.removeEventListener('beforeunload',beforeLeave);
    window.removeEventListener('pagehide',pageHidden);
  }
  root.querySelector('.v-admin').hidden=!admin;
  providerUI();refresh();
  return {refresh,pause,dispose};
}
