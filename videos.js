import { VideoDrive } from './video-drive.js?v=20261226-1';
import { youtubeMetadata, youtubeSession } from './video-youtube.js?v=20270101-2';
import { studioKey, studioTargets, studioMatches } from './video-studio.js?v=20270101-2';
import { registrations, sourceStamp } from './video-registration.js?v=20261231-1';
import { OneDriveFolder, videoLink, playbackLink, videoRecord, linkedOneDriveFile, readLinks, readLinkFile, matchingPost, clipDetails,videoFile } from './video-folder.js?v=20261231-2';
import { seconds,stamp,renderClip,tempFile,safeName,framing,CAPTION_SECONDS,showCaption } from './video-editor.js?v=20261226-8';
import { reverbLevel, clipVolume, guitarPreview } from './video-reverb.js?v=20261226-7';

const categories=['월례발표회','송년연주회','뮤직캠프','기타 연주회','연습·수업','기타'];
const youtubeNote='일부 공개 영상은 링크를 받은 누구나 시청하고 다시 공유할 수 있습니다.';
const categoryOptions='<option value="">공연명으로 자동 분류</option>'+categories.map(name=>'<option>'+name+'</option>').join('');
export function videoCategory(v){
  if(categories.includes(v.category))return v.category;
  const title=String(v.title||'').replace(/\s/g,'');
  if(/월례|월말발표|월간발표/.test(title))return '월례발표회';
  if(/송년|연말연주/.test(title))return '송년연주회';
  if(/뮤직캠프|음악캠프|기타캠프|musiccamp/i.test(title))return '뮤직캠프';
  if(/연습|수업|레슨|리허설/.test(title))return '연습·수업';
  if(/연주회|공연|음악회|발표회|콘서트/.test(title))return '기타 연주회';
  return '기타';
}
export function compareVideoOrder([idA,a],[idB,b]){
  const aHas=Number.isFinite(a.createdAt),bHas=Number.isFinite(b.createdAt);
  if(aHas&&bHas)return a.createdAt-b.createdAt||String(idA).localeCompare(String(idB));
  if(aHas!==bHas)return aHas?1:-1;
  return b.date.localeCompare(a.date)||(a.start||0)-(b.start||0)||String(idA).localeCompare(String(idB));
}
const markup = `
<div class="v-admin" hidden>
  <div class="v-tools">
    <button class="btn-primary" id="vEdit">＋ 연주별 영상 편집</button>
    <button class="btn-secondary" id="vAddLink">공유 링크 등록</button>
    <button class="btn-secondary" id="vUploadYouTube">YouTube 업로드</button>
    <button class="btn-secondary" id="vStudioConnect">YouTube 자동 연결</button>
    <button class="btn-secondary" id="vAddYouTube">기존 YouTube 링크 등록</button>
    <button class="btn-secondary" id="vManage">저장 공간 관리</button>
  </div>
  <div id="vStudio" class="v-box" hidden>
    <div class="v-between"><h3>Studio 영상 자동 연결</h3><button class="btn-text" id="vStudioStop">중지</button></div>
    <p class="v-note">제목 예시 · 2024-06-20 연주자 - 곡명</p>
    <p id="vStudioResult" role="status"></p>
    <button class="btn-secondary" id="vStudioNow">지금 확인</button>
  </div>
  <div id="vYouTubePending" class="v-box" hidden></div>
  <div id="vStorage" class="v-box" hidden>
    <h3>저장 공간</h3>
    <div class="v-line">
      <select id="vProvider" aria-label="저장소"><option value="one">Microsoft OneDrive</option><option value="google">Google Drive</option></select>
      <button id="vConnect" class="btn-secondary">동기화 폴더 선택</button>
      <button id="vLocal" class="btn-text">폴더 없이 내려받기</button>
      <a id="vWeb" class="btn-secondary" target="_blank" rel="noopener noreferrer" href="https://onedrive.live.com/">OneDrive 웹 열기 ↗</a>
      <button id="vReload" class="btn-text" hidden>사용량 갱신</button>
      <button id="vSync" class="btn-text" hidden>단원 권한 동기화</button>
    </div>
    <p class="v-note" id="vHelp"></p>
    <div id="vOneAuto">
      <label id="vFolderLabel" hidden>편집 영상 저장·조회 폴더<select id="vFolder"></select></label>
      <div class="v-line">
        <label id="vAutoLabel" style="display:flex;align-items:center"><input type="checkbox" checked id="vAuto" style="width:auto">폴더에 저장 후 링크 자동 등록</label>
        <button id="vCheckLinks" class="btn-text">연결 확인</button>
        <button id="vImport" class="btn-secondary">OneDrive 링크 목록 불러오기</button>
        <input id="vIndex" type="file" accept=".json" hidden>
      </div>
      <p class="v-note" id="vInfo" role="status"></p>
      <p class="v-note" id="vBlocked"></p>
      <div id="vPending"></div>
      <div id="vImported"></div>
      <details class="v-note"><summary>링크 연결 방법</summary>
        <ol>
          <li>‘교하성당 클래식기타반 연주영상’ 안에서 게시할 회차 폴더를 ‘특정 사용자 · 보기’로 공유하세요. ‘원본’과 상위 폴더는 공유하지 마세요.</li>
          <li>이 PC의 OneDrive-Links.cmd를 실행하고 같은 Microsoft 계정으로 로그인하세요. 연결 창과 이 페이지를 열어 두세요.</li>
          <li>상위 폴더를 연결한 다음 저장·조회할 회차를 선택하세요. Brave에서는 업로드 후 상위 폴더의 khcg-onedrive-links.json을 불러와 곡을 선택하세요. 개별 공유 주소가 있으면 ‘공유 링크 등록’도 가능합니다.</li>
        </ol>
      </details>
    </div>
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
        <li>행사를 선택하거나 공연명과 날짜를 입력하세요. 연주자와 곡명을 적고 리버브를 미리 들어 본 뒤 구간을 추가하세요.</li>
        <li>구간을 미리 보고 개별 또는 전체 저장을 누르세요. 1시간 기준 720p 약 1.2 GB, 1080p 약 2.3 GB입니다. 실제 크기는 영상에 따라 달라집니다.</li>
        <li>OneDrive는 PC 연결 프로그램으로 링크를 등록하거나 직접 입력할 수 있습니다. Google Drive는 승인 단원에게 바로 게시합니다. 작업 중에는 탭을 닫지 마세요.</li>
      </ol>
      편집 도구 <a href="https://registry.npmjs.org/mediabunny/-/mediabunny-1.66.8.tgz">Mediabunny 1.66.8 소스</a> · <a href="vendor/mediabunny/LICENSE">MPL 2.0</a>
    </details>
    <div class="v-work" hidden>
      <div class="v-screen">
        <div class="v-stage" id="vStage"><video id="vPlayer" controls playsinline preload="metadata"></video>
          <div id="vPan" tabindex="0" aria-label="영상 위치 이동. 드래그하거나 방향키를 사용하세요."></div>
          <div id="vCaption" hidden><strong></strong><span></span></div>
        </div>
        <div id="vTransport" class="v-frame-tools" hidden>
          <button class="btn-secondary" id="vPlay">▶ 재생</button>
          <input aria-label="영상 재생 위치" type="range" id="vSeek" min="0" max="1" value="0" step="0.01">
          <button class="btn-text" id="vMute">음소거</button>
        </div>
        <div class="v-frame-tools">
          <button class="btn-secondary" id="vSmaller" aria-label="화면 축소">−</button>
          <input type="range" id="vZoom" aria-label="화면 배율" min="50" max="400" step="1" value="100">
          <button class="btn-secondary" id="vLarger" aria-label="화면 확대">＋</button>
          <output id="vScale" for="vZoom">100%</output>
          <button class="btn-text" id="vResetFrame">원래대로</button>
        </div>
        <p class="v-note" id="vFrameHint">배율을 바꾼 뒤 화면을 끌어 위치를 맞추세요. 구간마다 따로 저장됩니다.</p>
        <div class="v-frame-tools">
          <label for="vVolume">구간 음량</label>
          <input type="range" id="vVolume" min="0" max="300" step="1" value="100">
          <output id="vVolumeText" for="vVolume">100%</output>
          <button id="vVolumeReset" class="btn-text" aria-label="구간 음량을 100%로 복원">기본값</button>
        </div>
        <p class="v-note" id="vVolumeHint">100%는 원래 크기입니다. 0%로 저장하면 이 구간은 무음입니다.</p>
        <div class="v-frame-tools">
          <label for="vReverb">기타 리버브</label>
          <input type="range" id="vReverb" min="0" max="40" step="1" value="15">
          <output id="vMix" for="vReverb">15%</output>
          <button id="vDry" class="btn-text">끄기</button>
        </div>
        <p class="v-note" id="vSoundHint">재생하면서 잔향을 조절하세요. 0%는 리버브를 끕니다.</p>
        <p class="v-note" id="vSoundWarning" role="status" hidden>이 브라우저에서는 원음만 들립니다. 저장할 때 음량과 리버브가 적용됩니다.</p>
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
        <label>공연명<input id="vTitle" maxlength="90" placeholder="예) 제3회 송년연주회"></label>
        <label>영상 분류<select id="vCategory">${categoryOptions}</select></label>
        <label>공연 날짜<input type="date" id="vDate"></label>
        <label>영상 캡션<select id="vAlways"><option value="no">첫 ${CAPTION_SECONDS}초에 연주자와 곡명</option><option value="yes">구간 내내 연주자와 곡명</option></select></label>
        <div class="v-pair v-caption-inputs">
          <label>연주자<input id="vName" maxlength="60" placeholder="이름 또는 합주팀"></label>
          <label>곡명<input id="vSong" maxlength="130" placeholder="곡명 · 작곡자"></label>
        </div>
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
    <div class="v-between"><h3 id="vLinkHeading">연주 영상 등록</h3><button type="button" id="vCancelLink" class="btn-text">취소</button></div>
    <div class="v-pair">
      <label>공연명<input id="vLinkTitle" required maxlength="90"></label>
      <label>공연 날짜<input type="date" id="vLinkDate" required></label>
      <label>영상 분류<select id="vLinkCategory">${categoryOptions}</select></label>
      <label>연주자<input id="vLinkName" required maxlength="60"></label>
      <label>곡명<input id="vLinkSong" required maxlength="130"></label>
    </div>
    <label id="vPlaybackLabel">재생 위치
      <select id="vPlayback">
        <option value="drive">OneDrive · Google Drive</option>
        <option value="youtube">YouTube</option>
        <option value="upload">YouTube에 업로드 후 자동 연결</option>
      </select>
    </label>
    <label>동영상 보기 링크<input type="url" required id="vUrl" maxlength="4096" placeholder="OneDrive 또는 Google Drive의 파일 공유 링크"></label>
    <div id="vYouTubePanel" hidden>
      <div class="v-line">
        <a id="vOriginal" class="btn-secondary" target="_blank" rel="noopener noreferrer" hidden></a>
        <a class="btn-secondary" href="https://studio.youtube.com/" target="_blank" rel="noopener noreferrer">YouTube Studio 열기 ↗</a>
      </div>
      <ol class="v-note">
        <li>본인 채널에서 ‘만들기 → 동영상 업로드’를 누르고 OneDrive 폴더의 연주 영상을 선택하세요. 이미 올렸다면 다음 단계로 가세요.</li>
        <li>공개 상태를 <strong>일부 공개</strong>로 저장하세요. 비공개로 설정하면 초대받은 계정만 볼 수 있습니다.</li>
        <li>동영상 링크를 아래에 붙여넣으세요. 홈페이지에서 공개 상태를 확인하거나 변경하지 않습니다.</li>
      </ol>
      <label>YouTube 동영상 링크<input id="vYouTubeUrl" type="url" maxlength="4096" placeholder="https://youtu.be/… 또는 YouTube 동영상 주소"></label>
      <a id="vCheckYouTube" target="_blank" rel="noopener noreferrer" hidden>저장 전 YouTube에서 확인 ↗</a>
    </div>
    <div id="vUploadPanel" class="v-fields" hidden>
      <p class="v-note">PC 또는 OneDrive 폴더에서 편집본을 선택하세요. 전송 중에는 이 탭을 열어 두세요. 전송이 끝나면 다음 영상을 올릴 수 있으며, YouTube 처리가 끝난 영상은 자동 등록됩니다. 탭을 다시 열면 같은 브라우저에서 YouTube를 다시 연결하세요.</p>
      <strong id="vMatched" role="status" hidden></strong>
      <label>업로드할 영상<input type="file" id="vYouTubeFile" accept="video/*,.mkv,.mov,.m4v,.mts,.m2ts"></label>
      <label>YouTube 제목<input id="vYouTubeTitle" maxlength="100" placeholder="비워 두면 연주자 · 곡명 · 공연명을 사용합니다"></label>
      <label>영상 설명<textarea id="vYouTubeDescription" rows="2" maxlength="5000"></textarea></label>
      <div class="v-pair">
        <label>공개 상태<select id="vPrivacy">
          <option value="unlisted">일부 공개 · 링크가 있는 누구나</option>
          <option value="private">비공개 · 자동 연결 안 함</option>
          <option value="public">전체 공개 · 검색 가능</option>
        </select></label>
        <label>아동용으로 제작한 영상인가요?<select id="vKids">
          <option value="">선택해 주세요</option>
          <option value="no">아니요</option><option value="yes">예</option>
        </select></label>
      </div>
      <p class="v-note">YouTube API로 채널 이름과 영상 상태를 조회합니다. 채널과 제목을 확인하면 선택한 파일과 영상 정보를 YouTube에 전송합니다. 홈페이지에는 영상 주소와 공연 정보만 등록하며, 비공개 영상은 자동 연결하지 않습니다.
      <a href="https://studio.youtube.com/" target="_blank" rel="noopener noreferrer">YouTube Studio ↗</a> ·
      <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">YouTube 이용약관</a> ·
      <a href="https://policies.google.com/privacy?hl=ko" target="_blank" rel="noopener noreferrer">Google 개인정보처리방침</a> ·
      <a href="https://myaccount.google.com/connections" target="_blank" rel="noopener noreferrer">Google 연결 관리</a></p>
    </div>
    <p id="vLinkHint" class="v-note"></p>
    <div id="vUploadResult" class="v-line" role="status" hidden></div>
    <button type="submit" class="btn-primary">목록에 저장</button>
  </form>
  <div id="vBusy" hidden><span id="vStep"></span><progress max="1"></progress><button id="vStop" class="btn-text">작업 중지</button></div>
</div>
<div id="vStatus" role="status"></div>
<div id="vWatch" class="v-box" hidden></div>
<div class="v-between"><h3 id="vTotal" aria-live="polite">영상 목록</h3><button id="vReset" class="btn-text" hidden>전체 보기</button></div>
<div class="v-filters">
  <label>분류<select id="vFilterCategory"></select></label>
  <label>공연<select id="vFilterEvent"></select></label>
  <label>연주자<select id="vFilterPlayer"></select></label>
  <label>검색<input type="search" id="vSearch" aria-label="영상 검색" placeholder="곡명 · 연주자 · 공연명"></label>
</div>
<p id="vShareInfo" class="v-note" hidden>‘YouTube 링크 복사’로 일부 공개 영상을 전달하면 누구나 볼 수 있습니다. ‘단원용 링크 복사’는 승인 단원용 홈페이지 주소를 복사합니다.</p>
<div id="vLibrary"></div>
<button id="vMore" type="button" class="btn-secondary" hidden>영상 더 보기</button>`;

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

export function thumbnailUrl(v){
  const ref=playbackLink(v);
  if(!ref)return '';
  if(ref.provider==='YouTube')return 'https://i.ytimg.com/vi/'+new URL(ref.url).searchParams.get('v')+'/mqdefault.jpg';
  return localThumbnail(v);
}
function localThumbnail(v){
  return typeof v.thumbnail==='string'&&v.thumbnail.length<32768&&
    /^data:image\/webp;base64,UklGR[A-Za-z0-9+/]+=*$/.test(v.thumbnail)?v.thumbnail:'';
}
export function embeddedVideoUrl(ref){
  const url=new URL(ref.url);
  if(ref.provider==='YouTube')return 'https://www.youtube-nocookie.com/embed/'+url.searchParams.get('v');
  const fileId=ref.provider==='Google Drive' && url.pathname.match(/^\/file\/d\/([\w-]+)/)?.[1];
  return fileId?'https://drive.google.com/file/d/'+fileId+'/preview':'';
}
function previewLink(v,ref,inline){
  const a=inline?button('',inline):link('',ref.url);
  a.className='v-thumbnail';
  a.setAttribute('aria-label',v.performer+' · '+v.song+(inline?' 여기서 보기':' 영상 재생 (새 탭)'));
  const url=thumbnailUrl(v);
  if(url){
    const img=el('img');
    img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.alt='';
    img.onerror=()=>{
      const fallback=localThumbnail(v);
      if(fallback && img.src!==fallback)img.src=fallback;
      else img.remove();
    };
    img.src=url;
    a.append(img);
  }
  a.append(el('span','▶'));
  return a;
}

export function mount(root,app){
  root.removeAttribute('aria-live');
  root.innerHTML=markup;
  const $=id=>root.querySelector('#v'+id), admin=app.isAdmin();
  const drive=new VideoDrive(app),one=new OneDriveFolder();
  const google=()=>$('Provider').value==='google';
  const picker=typeof window.showDirectoryPicker==='function';
  let downloadMode=!picker, disposed=false, syncing=false, linkFile, manualName;
  let visibleVideos=20;
  const folderless=()=>!google() && downloadMode;
  const player=$('Player'), queue=[], urls=[];
  const sound=guitarPreview(player,show=>{$('SoundWarning').hidden=!show;});
  let mix={reverb:15,volume:100},lastMix=15;
  function displayMix(settings,reset=false){
    const level=reverbLevel(settings.reverb),volume=clipVolume(settings.volume);
    $('Volume').value=volume;
    $('Volume').setAttribute('aria-valuetext',volume===0?'무음':volume+'%');
    $('VolumeText').textContent=volume+'%';
    $('Reverb').value=level;
    $('Reverb').setAttribute('aria-valuetext',level+'%');
    $('Mix').textContent=level+'%';
    $('Dry').textContent=level?'끄기':'켜기';
    sound.update(settings,reset);
  }
  function changeMix(settings,reset=false){
    mix={reverb:reverbLevel(settings.reverb),volume:clipVolume(settings.volume)};
    if(mix.reverb)lastMix=mix.reverb;
    displayMix(mix,reset);
    if(!player.paused)sound.start();
  }
  function readMix(){
    changeMix({volume:Number($('Volume').value),reverb:Number($('Reverb').value)});
  }
  $('Volume').oninput=$('Reverb').oninput=readMix;
  $('VolumeReset').onclick=()=>{$('Volume').value=100;readMix();};
  $('Dry').onclick=()=>{$('Reverb').value=Number($('Reverb').value)?0:lastMix;readMix();};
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
    const controls=[...root.querySelectorAll('.v-admin button:not(:disabled),.v-admin input:not(:disabled),.v-admin select:not(:disabled),.v-admin textarea:not(:disabled)')].filter(b=>b!==$('Stop'));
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
  async function share(id,video,copy,direct=false){
    const url=direct?playbackLink(video).url:shareUrl(id);
    const label=direct?'YouTube 링크':'단원용 홈페이지 링크';
    try{
      if(!copy && navigator.share) await navigator.share({title:video.song,text:video.performer+' · '+video.song,url});
      else {await navigator.clipboard.writeText(url);status(label+'를 복사했습니다.');}
    }catch(e){if(e.name!=='AbortError') prompt(label+'를 복사해 주세요.',url);}
  }
  function shareButtons(id,v,isYT){
    const buttons=[button(isYT?'YouTube 링크 복사':'링크 복사',()=>share(id,v,true,isYT))];
    if(navigator.share)buttons.push(button(isYT?'YouTube 공유':'공유',()=>share(id,v,false,isYT)));
    if(isYT)buttons.push(button('단원용 링크 복사',()=>share(id,v,true)));
    return buttons;
  }
  function view(id){
    const v=app.videos()[id], box=$('Watch');
    box.replaceChildren();
    box.hidden=!v;
    if(!v){if(id) status('게시가 종료되었거나 없는 영상입니다.');return;}
    const ref=playbackLink(v);
    if(!ref) return;
    watching=id;box.dataset.current=JSON.stringify(v);
    const title=el('div',undefined,'v-between');
    title.append(el('h3',v.performer+' · '+v.song),button('닫기',()=>{
      watching=null;box.replaceChildren();box.hidden=true;
      history.replaceState(null,'',location.pathname);
    }));
    box.append(title,el('p',v.date+' · '+v.title,'v-note'));
    const embed=embeddedVideoUrl(ref);
    const isYT=ref.provider==='YouTube';
    if(embed){
      const frame=el('iframe');
      frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.src=embed;
      frame.allowFullscreen=true;frame.title=v.song;
      box.append(frame);
    }
    if(!admin && embed){
      box.scrollIntoView({block:'nearest'});
      return;
    }
    const tools=el('div',undefined,'v-line');
    tools.append(link(ref.provider+'에서 재생 ↗',ref.url));
    if(admin)tools.append(...shareButtons(id,v,isYT));
    box.append(tools,el('p',ref.provider==='YouTube'?youtubeNote:'영상이 열리지 않으면 해당 저장소에서 보기 권한을 받은 계정으로 로그인해 주세요.','v-note'));
    box.scrollIntoView({block:'nearest'});
  }
  function filterOptions(id,label,values){
    const field=$(id), old=field.value;
    const options=[...new Set(values.filter(Boolean))];
    field.replaceChildren(new Option(label,''),...options.map(v=>new Option(v,v)));
    if(options.includes(old))field.value=old;
    return field.value;
  }
  function library(){
    const term=$('Search').value.trim().toLowerCase();
    const all=Object.entries(app.videos()).filter(([,v])=>v && typeof v.date==='string' && playbackLink(v))
      .sort(compareVideoOrder);
    const cat=filterOptions('FilterCategory','전체 분류',categories.filter(name=>all.some(([,v])=>videoCategory(v)===name)));
    const byCategory=all.filter(([,v])=>!cat||videoCategory(v)===cat);
    const event=filterOptions('FilterEvent','전체 공연',byCategory.map(([,v])=>v.title));
    const byEvent=byCategory.filter(([,v])=>!event||v.title===event);
    const performer=filterOptions('FilterPlayer','전체 연주자',byEvent.map(([,v])=>v.performer).sort((a,b)=>String(a).localeCompare(String(b),'ko')));
    const records=byEvent.filter(([,v])=>(!performer||v.performer===performer) &&
      [v.title,v.performer,v.song,v.date,videoCategory(v)].join(' ').toLowerCase().includes(term));
    $('Reset').hidden=!(cat||event||performer||term);
    $('Total').textContent='영상 목록 · '+records.length+'편'+($('Reset').hidden?'':' / 전체 '+all.length+'편');
    const list=$('Library');
    list.replaceChildren();
    if(!records.length) list.append(el('div',all.length?'조건에 맞는 영상이 없습니다. 전체 보기를 눌러 다시 찾아보세요.':'아직 게시된 연주 영상이 없습니다.','v-empty'));
    $('More').hidden=records.length<=visibleVideos;
    $('More').textContent='영상 더 보기 ('+Math.min(visibleVideos,records.length)+' / '+records.length+')';
    $('ShareInfo').hidden=true;
    for(const [id,v] of records.slice(0,visibleVideos)){
      const ref=playbackLink(v);
      const isYT=ref.provider==='YouTube';
      const inline=!admin && embeddedVideoUrl(ref) ? ()=>view(id) : null;
      const buttons=[];
      if(inline){
        buttons.push(button('여기서 보기',inline,'btn-secondary'));
      }else{
        const play=link(isYT?'▶ YouTube 재생':'▶ 재생',ref.url);
        play.title=ref.provider+'에서 재생 (새 탭)';
        play.setAttribute('aria-label',v.performer+' · '+v.song+' 재생 (새 탭)');
        buttons.push(play);
      }
      if(admin){
        if(isYT)buttons.push(button('여기서 보기',()=>view(id)));
        buttons.push(...shareButtons(id,v,isYT));
        if(!isYT)buttons.push(button(ytQueue.has(id)?'자동 등록 대기 중':'YouTube 업로드',()=>openLink(v,id,null,null,'upload')),
          button('YouTube 연결',()=>openLink(v,id,null,null,'youtube')));
        buttons.push(button('수정',()=>openLink(v,id)),button('목록에서 내리기',async()=>{
          if(busy||!confirm('홈페이지에서 내릴까요? 저장소 파일과 보기 권한은 남습니다.'))return;
          try{await app.save(id,null);status('게시를 내렸습니다. 저장소에서도 보기 권한을 확인해 주세요.');}catch(e){report(e);}
        }));
      }
      const row=item(v.performer+' · '+v.song,v.date+'  /  '+v.title+'  ·  '+ref.provider+(v.duration?'  ·  '+stamp(v.duration):''),...buttons);
      row.firstChild.prepend(el('span',videoCategory(v),'v-category'));
      row.prepend(previewLink(v,ref,inline));
      if(admin && isYT)$('ShareInfo').hidden=false;
      list.append(row);
    }
  }
  const resetLibrary=()=>{visibleVideos=20;library();};
  $('More').onclick=()=>{visibleVideos+=20;library();};
  $('Search').oninput=resetLibrary;
  $('FilterCategory').onchange=()=>{$('FilterEvent').value=$('FilterPlayer').value='';resetLibrary();};
  $('FilterEvent').onchange=()=>{$('FilterPlayer').value='';resetLibrary();};
  $('FilterPlayer').onchange=resetLibrary;
  $('Reset').onclick=()=>{
    for(const id of ['FilterCategory','FilterEvent','FilterPlayer','Search'])$(id).value='';
    resetLibrary();
  };
  function checkYouTube(){
    const ref=videoLink($('YouTubeUrl').value);
    const check=$('CheckYouTube');
    check.hidden=ref?.provider!=='YouTube';
    if(check.hidden)check.removeAttribute('href');
    else check.href=ref.url;
  }
  let matchVersion=0,matchedFile=null;
  async function findUploadFile(upload){
    const version=++matchVersion, info=$('Matched');
    matchedFile=null;
    info.hidden=true;
    const record=editId && app.videos()[editId];
    if(!upload||!one.root||$('YouTubeFile').files.length||videoLink(record?.url)?.provider!=='OneDrive')return;
    info.hidden=false;
    info.textContent='연결된 OneDrive에서 편집본을 찾는 중입니다.';
    const match=await linkedOneDriveFile(one,record).catch(()=>null);
    if(disposed||version!==matchVersion||$('YouTubeFile').files.length)return;
    if(!match){
      info.textContent='일치하는 파일을 확인하지 못했습니다. 직접 선택하세요.';
      return;
    }
    matchedFile=match;
    $('YouTubeFile').required=false;
    info.textContent='자동 선택 · '+match.path+' ('+bytes(match.file.size)+') · 다른 파일을 선택해 바꿀 수 있습니다.';
  }
  $('YouTubeFile').onchange=()=>{
    $('YouTubeFile').required=true;
    findUploadFile(true);
  };
  function linkMode(){
    const yt=!linkFile && $('Playback').value==='youtube';
    const upload=!linkFile && $('Playback').value==='upload';
    $('UploadPanel').hidden=!upload;
    for(const field of $('UploadPanel').querySelectorAll('input,select,textarea'))field.disabled=!upload;
    $('YouTubeFile').required=$('Kids').required=upload;
    findUploadFile(upload);
    $('Link').querySelector('[type=submit]').textContent=upload?'채널 확인 후 업로드':linkFile&&!linkFile.index?'자동 등록 요청':'목록에 저장';
    $('PlaybackLabel').hidden=!!linkFile;
    $('YouTubePanel').hidden=!yt;
    $('YouTubeUrl').disabled=!yt;
    $('YouTubeUrl').required=yt;
    $('Url').disabled=!!linkFile||yt||upload;
    $('Url').required=!$('Url').disabled;
    $('Url').closest('label').hidden=$('Url').disabled;
    const original=$('Original');
    $('LinkHint').textContent=linkFile?linkFile.name+(linkFile.index?' · OneDrive 보기 주소를 확인했습니다.':' · 동기화가 확인되면 승인 단원에게 게시합니다.'):
      upload?'공개 상태와 연주자의 공유 동의를 확인하세요. 기존 파일 및 공유 권한은 유지됩니다.':
      yt?(original.hidden?'':'기존 파일과 주소는 유지됩니다. 재생 위치를 다시 바꾸면 YouTube 연결이 해제됩니다. ')+youtubeNote:
      editId && app.videos()[editId]?.youtubeUrl?'저장하면 YouTube 연결을 해제하고 기존 영상으로 재생합니다. YouTube 영상은 삭제되지 않습니다.':
      $('Url').readOnly?'목록 정보만 변경됩니다. 영상에 새긴 자막은 원본에서 다시 편집해 주세요.':
      '동기화 완료 후 파일 공유에서 ‘특정 사용자 · 보기’로 단원에게 권한을 주고 링크를 붙여넣으세요. 공개 링크는 외부에서도 열립니다.';
    checkYouTube();
  }
  $('Playback').onchange=linkMode;
  $('YouTubeUrl').oninput=checkYouTube;
  $('Url').oninput=()=>{
    const ref=videoLink($('Url').value);
    if(ref?.provider!=='YouTube')return;
    $('YouTubeUrl').value=ref.url;
    $('Url').value=editId && !$('Original').hidden?$('Original').href:'';
    $('Playback').value='youtube';
    linkMode();
    $('YouTubeUrl').focus();
  };
  function openLink(v={},id=null,file=null,name=null,mode=null,rendered=null){
    if(!admin || busy)return;
    if(mode==='upload'&&ytQueue.has(id)){
      $('YouTubePending').scrollIntoView({block:'center'});
      return;
    }
    editId=id;
    linkFile=file;
    manualName=name;
    $('LinkTitle').value=v.title||'';
    $('LinkCategory').value=v.category||'';
    $('LinkDate').value=v.date||app.today();
    $('LinkName').value=v.performer||'';
    $('LinkSong').value=v.song||'';
    $('LinkHeading').textContent=id?'연주 영상 수정':'연주 영상 등록';
    const source=videoLink(v.url), active=playbackLink(v);
    const driveSource=source && source.provider!=='YouTube'?source:null;
    $('Original').hidden=!driveSource;
    if(driveSource){
      $('Original').href=driveSource.url;
      $('Original').textContent=driveSource.provider+' 영상 열기 ↗';
    }else $('Original').removeAttribute('href');
    $('Url').value=driveSource?.url||'';
    $('Url').readOnly=!!(v.driveId||v.oneDriveId);
    $('YouTubeUrl').value=active?.provider==='YouTube'?active.url:'';
    $('UploadResult').hidden=true;
    $('UploadResult').replaceChildren();
    $('YouTubeFile').value=$('YouTubeDescription').value=$('Kids').value='';
    $('YouTubeTitle').value=[v.performer,v.song,v.title].filter(Boolean).join(' · ').slice(0,100);
    $('Privacy').value='unlisted';
    $('Playback').value=mode||($('YouTubeUrl').value?'youtube':'drive');
    linkMode();
    if(rendered){
      matchedFile={file:rendered,path:rendered.name};
      $('YouTubeFile').required=false;
      $('Matched').hidden=false;
      $('Matched').textContent='선택한 편집본 · '+rendered.name+' ('+bytes(rendered.size)+')';
    }
    $('Link').hidden=false;
    $('Link').scrollIntoView({block:'center'});
    $(file||mode==='upload'?'LinkTitle':$('Playback').value==='youtube'?'YouTubeUrl':'Url').focus({preventScroll:true});
  }
  $('AddLink').onclick=()=>openLink();
  $('AddYouTube').onclick=()=>openLink({},null,null,null,'youtube');
  $('UploadYouTube').onclick=()=>openLink({},null,null,null,'upload');
  $('WebLink').onclick=()=>openLink();
  $('CancelLink').onclick=()=>{
    $('Link').hidden=true;
    $('YouTubeFile').value='';
    findUploadFile(false);
  };
  async function uploadPerformance(fields,prior){
    const file=$('YouTubeFile').files[0]||matchedFile?.file,privacy=$('Privacy').value;
    if(!file?.size||!(videoFile(file.name)||file.type.startsWith('video/')))
      return status('PC 또는 OneDrive 폴더에서 업로드할 동영상 파일을 선택하세요.',true);
    const id=editId, result=$('UploadResult');
    if(ytQueue.has(id))return status('이미 업로드한 영상입니다. 자동 등록 대기에서 확인하세요.',true);
    const title=$('YouTubeTitle').value.trim()||[fields.performer,fields.song,fields.title].join(' · ').slice(0,100);
    const label=$('Privacy').selectedOptions[0].textContent;
    const meta={title,description:$('YouTubeDescription').value,privacy,kids:$('Kids').value};
    let uploaded=false;
    await task(async(progress,signal)=>{
      const body=youtubeMetadata(meta);
      progress('YouTube 계정 확인');
      let session;
      try{session=await youtubeSession(app.user(),signal);}
      catch(e){
        if(e.code?.startsWith('auth/'))throw Error('운영자와 같은 Google 계정으로 팝업에서 YouTube 권한을 허용하세요. 연결되지 않으면 Studio에서 직접 업로드 후 링크를 등록하세요.');
        throw e;
      }
      signal.throwIfAborted();
      if(!mayPublish())throw Error('운영자 계정을 확인하세요.');
      const action=privacy==='private'?'홈페이지에 연결하지 않습니다.':'처리 완료 후 홈페이지에 자동으로 연결합니다.';
      if(!confirm(['YouTube 채널 · '+session.channel,'파일 · '+(matchedFile?.path||file.name)+' ('+bytes(file.size)+')',
        '제목 · '+title,'공개 상태 · '+label,action,'연주자 동의와 공개 범위를 확인하고 업로드할까요?'].join('\n')))return;
      const stamp=await sourceStamp(prior);
      progress('YouTube 전송 중');
      const video=await session.upload(file,body,r=>progress('YouTube 전송 중',r));
      uploaded=true;
      const studio=link('Studio에서 영상 확인 ↗','https://studio.youtube.com/video/'+video.id+'/edit');
      result.replaceChildren(el('strong','업로드 완료 · 자동 연결 전입니다. 다시 올리지 마세요.'),studio);
      result.hidden=false;
      $('YouTubeFile').value='';
      matchedFile=null;
      if(privacy==='private'){
        result.firstChild.textContent='비공개 업로드 완료 · 홈페이지에는 연결하지 않았습니다.';
        status('비공개로 업로드했습니다. YouTube Studio에서 처리 상태를 확인할 수 있습니다.');
        return;
      }
      ytQueue.connect(session);
      ytQueue.add({recordId:id||'yt-'+video.id,videoId:video.id,channelId:session.channelId,
        fields,stamp,privacy,manualName});
      $('Link').hidden=true;
      status('업로드 완료 · YouTube 처리 후 자동 등록합니다. 다른 영상을 올려도 됩니다.');
      $('YouTubePending').scrollIntoView({block:'center'});
      ytQueue.check();
    });
    if(uploaded&&!disposed&&!$('Link').hidden){
      $('Playback').value='youtube';
      linkMode();
      result.scrollIntoView({block:'center'});
    }
  }
  $('Link').onsubmit=async e=>{
    e.preventDefault();
    if(busy||syncing||!app.isAdmin())return;
    const yt=!linkFile && $('Playback').value==='youtube';
    const upload=!linkFile && $('Playback').value==='upload';
    const ref=videoLink($(yt?'YouTubeUrl':'Url').value);
    if(yt && ref?.provider!=='YouTube')return status('YouTube 동영상 한 편의 링크를 확인해 주세요. 채널이나 재생목록 주소는 등록할 수 없습니다.',true);
    if(!linkFile && !yt && !upload && (!ref||ref.provider==='YouTube'))return status('OneDrive 또는 Google Drive의 동영상 파일 링크를 확인해 주세요.',true);
    const v={title:$('LinkTitle').value.trim(),category:$('LinkCategory').value,date:$('LinkDate').value,performer:$('LinkName').value.trim(),song:$('LinkSong').value.trim()};
    if(!v.title||!v.song||!v.performer)return status('공연명, 연주자와 곡명을 입력해 주세요.',true);
    const prior=editId?app.videos()[editId]:null;
    if(editId&&!prior)return status('이미 내려간 영상입니다.',true);
    if(upload)return uploadPerformance(v,prior);
    if(!linkFile && Object.entries(app.videos()).some(([id,x])=>id!==editId &&
      (videoLink(x?.url)?.url===ref.url || playbackLink(x)?.url===ref.url)))return status('이미 등록한 링크입니다.',true);
    if(!confirm(yt?youtubeNote+'\n연주자 동의와 YouTube의 ‘일부 공개’ 설정을 확인하고 저장할까요?':
      '연주자의 동의와 보기 권한을 확인하셨나요? 승인 단원에게 이 링크를 게시합니다.'))return;
    try{
      if(linkFile){
        const file=linkFile;
        if(google())return status('저장소를 OneDrive로 선택해 주세요.',true);
        if(file.index && Math.abs(Date.now()-file.index.checkedAt)>420000)
          return status('OneDrive 링크 목록을 다시 불러와 주세요.',true);
        enqueue(file,v);
        $('Link').hidden=true;
        await syncLinks(file.index);
        if(file.index && !waiting.some(f=>f.name===file.name))file.row.remove();
        return;
      }
      const updated=videoRecord(prior,v,ref);
      if(prior?.youtubeUrl&&!yt)updated.noStudioLink=true;
      if(yt)delete updated.noStudioLink;
      await app.save(editId||crypto.randomUUID(),updated);
      if(manualName)forget(manualName);
      $('Link').hidden=true;status('영상 목록에 저장했습니다.');
    }catch(e){report(e);}
  };

  function providerUI(){
    const g=google(),connected=g?drive.connected:!!one.root&&!downloadMode;
    $('OneAuto').hidden=g;
    $('Web').hidden=g;
    $('Local').hidden=g||!picker||downloadMode;
    $('Connect').hidden=!g&&!picker;
    $('Backup').hidden=folderless();
    $('AutoLabel').hidden=downloadMode;
    $('CheckLinks').hidden=!connected;
    $('Connect').textContent=g?(connected?'Google 계정 재연결':'Google Drive 연결'):(connected?'폴더 변경':'동기화 폴더 선택');
    $('Sync').hidden=!g||!connected;
    $('Online').hidden=g;
    $('Reload').hidden=!connected;
    $('Help').textContent=g?
      '운영자 Google 계정으로 연결하세요. 게시 시 전용 폴더에 승인 단원의 보기 권한을 설정합니다. 단원 변경 후 권한을 동기화하세요. 원본은 내 드라이브에 별도로 백업합니다.':
      downloadMode?(picker?'':'이 브라우저는 폴더 저장을 지원하지 않습니다. ')+
      '① 편집본 내려받기 → ② OneDrive의 회차별 폴더에 올리기 → ③ 링크 목록 불러오기 또는 공유 링크 등록. 폴더에 바로 저장하려면 PC Edge 또는 Chrome을 사용하세요.':
      'OneDrive 안의 ‘교하성당 클래식기타반 연주영상’을 선택하세요. 원본과 상위 폴더는 비공개로 두세요. 자동 등록은 PC 연결 프로그램이 필요합니다.';
    $('All').textContent=g?'전체 편집 후 단원에게 게시':downloadMode?'전체 편집본 내려받기':'전체 편집 후 OneDrive 폴더에 저장';
    $('FolderLabel').hidden=g||!connected;
    if(!connected){$('Quota').replaceChildren();$('Files').replaceChildren();}
  }
  const localKey=()=> 'khcg.video.'+app.user().uid;
  function rememberFile(name,clip){
    try{sessionStorage.setItem(localKey()+name,JSON.stringify(clip));}catch{}
  }
  function recalled(name){
    const defaults=clipDetails(name);
    try{return {...defaults,...JSON.parse(sessionStorage.getItem(localKey()+name))};}catch{return defaults;}
  }
  const owner=admin?app.user().uid:null;
  const pendingKey='khcg.video.pending.'+owner;
  let waiting=[];
  if(admin){
    try{
      const saved=JSON.parse(localStorage.getItem(pendingKey));
      if(Array.isArray(saved))waiting=saved.filter(f=>f?.name&&f.size&&f.performer&&f.song);
    }catch{}
  }
  function showPending(){
    const box=$('Pending');
    box.replaceChildren();
    if(!waiting.length)return;
    box.append(el('strong','자동 등록 대기 '+waiting.length+'편'));
    for(const f of waiting){
      const cancel=button('대기 취소',()=>forget(f.name));
      cancel.disabled=syncing;
      box.append(item(f.performer+' · '+f.song,f.name,cancel));
    }
  }
  function persist(){
    try{
      if(waiting.length)localStorage.setItem(pendingKey,JSON.stringify(waiting));
      else localStorage.removeItem(pendingKey);
    }catch{status('대기 목록을 이 기기에 저장하지 못했습니다. 등록이 끝날 때까지 탭을 열어 두세요.',true);}
    showPending();
  }
  function forget(name){
    waiting=waiting.filter(f=>f.name!==name);
    persist();
  }
  function enqueue({name,size},{title,date,performer,song,start,end,category}){
    const f={name,size,title,date,performer,song,category};
    if(Number.isFinite(start)&&end>start)Object.assign(f,{start,duration:end-start});
    waiting=waiting.filter(x=>x.name!==name);
    waiting.push(f);
    persist();
  }
  const mayPublish=()=>admin&&!disposed&&app.isAdmin()&&app.user()?.uid===owner;
  const ytLabels={
    processing:'YouTube 처리 중 · 완료 시 자동 등록',saving:'홈페이지에 등록 중',
    retry:'연결 또는 저장 지연 · 자동 재시도 중',connect:'업로드한 YouTube 계정으로 다시 연결하세요.',
    changed:'원래 게시물이 수정되거나 삭제되어 자동 등록을 멈췄습니다.',
    failed:'YouTube 처리 실패 · Studio에서 확인하세요.',channel:'채널이 달라 자동 등록을 중지했습니다.'
  };
  async function reconnectYouTube(){
    if(!mayPublish()||busy)return;
    await task(async(progress,signal)=>{
      progress('YouTube 다시 연결');
      let session;
      try{session=await youtubeSession(app.user(),signal,true);}
      catch{throw Error('업로드한 운영자 계정으로 YouTube 조회를 허용해 주세요. 등록 대기는 유지됩니다.');}
      if(!mayPublish()||signal.aborted)return;
      ytQueue.connect(session);
      ytQueue.check(true);
    });
  }
  let lastPendingIds='';
  function showYouTubeJobs(jobs,{running,persistent,connected}){
    const box=$('YouTubePending');
    box.replaceChildren();
    box.hidden=!jobs.length;
    const ids=jobs.map(j=>j.recordId).join(',');
    if(lastPendingIds!==ids){lastPendingIds=ids;library();}
    if(!jobs.length)return;
    const top=el('div',undefined,'v-between');
    top.append(el('h3','YouTube 자동 등록 대기 · '+jobs.length+'편'));
    const reconnect=!connected||jobs.some(j=>j.state==='connect');
    const check=button(reconnect?'YouTube 다시 연결':running?'확인 중…':'지금 확인',reconnect?reconnectYouTube:()=>ytQueue.check(true),'btn-secondary');
    check.disabled=running;
    top.append(check);
    box.append(top);
    if(!persistent)box.append(el('p','대기 목록을 저장할 수 없습니다. 등록 완료까지 탭을 닫지 마세요.','v-error'));
    for(const job of jobs){
      const cancel=button('등록 취소',()=>{
        if(confirm('자동 등록만 취소할까요? YouTube에 올린 영상은 남습니다.'))ytQueue.cancel(job);
      });
      cancel.disabled=job.state==='saving';
      const label=job.privacy==='unlisted'?'일부 공개':'전체 공개';
      const note=job.state==='visibility'?'공개 상태 불일치 · Studio에서 '+label+' 설정을 확인하세요.':ytLabels[job.state];
      box.append(item(job.fields.performer+' · '+job.fields.song,note,
        link('Studio에서 확인 ↗','https://studio.youtube.com/video/'+job.videoId+'/edit'),cancel));
    }
  }
  let ytStorage;
  if(admin)try{ytStorage=localStorage;}catch{}
  const ytQueue=admin?registrations({owner,app,allowed:mayPublish,storage:ytStorage,changed:showYouTubeJobs,
    registered:job=>{
      if(job.manualName)forget(job.manualName);
      status(job.fields.performer+' · '+job.fields.song+' — YouTube 자동 등록 완료');
    }}):null;
  const ytTimer=admin?setInterval(()=>ytQueue.check(),30000):null;
  let studio;
  function stopStudio(message){
    clearTimeout(studio?.timer);
    studio?.controller.abort();
    studio=null;
    $('Studio').hidden=true;
    $('StudioConnect').textContent='YouTube 자동 연결';
    if(message&&!disposed)status(message);
  }
  const skipStudio=id=>ytQueue.has(id)||(!$('Link').hidden&&editId===id);
  async function checkStudio(){
    const run=studio;
    if(!run||run.checking||!mayPublish())return;
    const live=()=>studio===run&&mayPublish();
    clearTimeout(run.timer);
    run.checking=true;
    $('StudioNow').disabled=true;
    const result=$('StudioResult');
    result.textContent=run.session.channel+' · 일부 공개 영상 확인 중…';
    try{
      const keys=new Set([...run.targets.values()].map(t=>t.key));
      const clips=await run.session.studioVideos(title=>keys.has(studioKey(title)),run.controller.signal);
      if(!live())return;
      const match=rows=>studioMatches(rows,run.targets,clips,skipStudio);
      const {links,ambiguous,changed}=match(app.videos());
      for(const id of changed)run.targets.delete(id);
      run.skipped+=changed.length;
      if(Object.keys(links).length){
        const saved=await app.connectStudio(rows=>live()?match(rows).links:{});
        if(!live())return;
        for(const id of saved)run.targets.delete(id);
        run.total+=saved.length;
      }
      const label=run.session.channel+' · 새로 연결한 영상 '+run.total+'편'+(run.skipped?' · 변경으로 제외 '+run.skipped+'편':'');
      if(!run.targets.size)return stopStudio(label+' · 자동 연결 완료');
      result.textContent=label+' · 남은 영상 '+run.targets.size+'편'+(ambiguous?' (중복 '+ambiguous+'편)':'')+
        ' · 5분마다 확인합니다. 탭을 닫거나 인증이 만료되면 다시 시작하세요.';
    }catch(e){
      if(!live())return;
      stopStudio();
      status(e.code==='youtube/authorization'?'YouTube 조회 권한을 확인하고 자동 연결을 다시 시작해 주세요.':
        '자동 연결을 중지했습니다. 저장된 목록을 확인하고 다시 시작하세요. '+e.message,true);
    }finally{
      if(live()){
        run.checking=false;
        $('StudioNow').disabled=false;
        run.timer=setTimeout(checkStudio,300000);
      }
    }
  }
  $('StudioStop').onclick=()=>stopStudio('자동 연결을 중지했습니다. 기존 연결은 유지됩니다.');
  $('StudioNow').onclick=checkStudio;
  $('StudioConnect').onclick=async()=>{
    if(!mayPublish()||busy)return;
    if(studio)return $('Studio').scrollIntoView({block:'nearest'});
    const targets=studioTargets(app.videos(),skipStudio);
    if(!targets.size)return status('자동 연결할 드라이브 영상이 없습니다.');
    await task(async(progress,signal)=>{
      progress('YouTube 채널 확인');
      let session;
      try{session=await youtubeSession(app.user(),signal,true);}
      catch(e){
        if(e.code?.startsWith('auth/'))throw Error('운영자 계정으로 YouTube 조회를 허용해 주세요.');
        throw e;
      }
      if(!mayPublish()||signal.aborted)return;
      if(!confirm('YouTube 채널 · '+session.channel+'\n드라이브 영상 '+targets.size+'편 중 날짜·연주자·곡명이 일치하는 일부 공개 영상만 연결합니다.\n'+youtubeNote+
        '\n연주자 동의를 확인하셨다면 이 탭에서 5분마다 자동 연결을 진행할까요?'))return;
      studio={session,targets,controller:new AbortController(),total:0,skipped:0};
      $('Studio').hidden=false;
      $('StudioConnect').textContent='자동 연결 진행 상황';
    });
    if(studio)await checkStudio();
  };
  const ytStorageChanged=e=>ytQueue.storageChanged(e.key,e.newValue);
  if(admin)window.addEventListener('storage',ytStorageChanged);
  const seen=post=>app.videos()[post.key]||Object.values(app.videos()).some(v=>v.url===post.data.url||v.oneDriveId===post.data.oneDriveId);
  async function syncLinks(index){
    if(syncing||!mayPublish()||google()||(!index&&(!one.root||downloadMode)))return;
    syncing=true;
    const info=$('Info');
    try{
      index??=await readLinks(one.root);
      const blocked=[...(index.folders||[])].filter(([,state])=>state!=='ready');
      $('Blocked').textContent=blocked.length?'자동 등록 보류 · '+blocked.map(([path,state])=>
        path+' ('+(state==='private'?'보기 권한 필요':'공유 설정 확인')+')').join(', '):'';
      if(index.state!=='ready'){
        info.textContent={
          private:'게시할 회차 폴더를 승인 단원에게 특정 사용자 · 보기로 공유하세요.',
          review:'공개 링크 또는 편집 권한이 있는 폴더는 자동 등록하지 않습니다. 개별 보기 링크는 직접 등록할 수 있습니다.',
          offline:'OneDrive-Links.cmd를 실행하고 로그인하세요. 최신 링크 목록이 필요합니다.'
        }[index.state];
        return;
      }
      let count=0;
      for(const f of [...waiting]){
        const post=matchingPost(index,f);
        if(!post||!waiting.includes(f)||!mayPublish()||google())continue;
        if(!seen(post)){
          showPending();
          await app.save(post.key,post.data);
          count++;
        }
        forget(f.name);
      }
      info.textContent='OneDrive 주소 '+index.links.size+'개 확인'+(waiting.length?' · 동기화 대기 중':'');
      if(count)status('승인 단원용 영상 '+count+'편을 등록했습니다.');
    }catch{
      info.textContent='링크 확인 또는 게시에 실패했습니다. 폴더 연결과 로그인 상태를 확인해 주세요. 대기 목록은 유지됩니다.';
    }finally{syncing=false;showPending();}
  }
  const timer=admin?setInterval(()=>{if(waiting.length&&!busy)syncLinks();},8000):null;
  showPending();
  $('CheckLinks').onclick=()=>syncLinks();
  $('Import').onclick=()=>$('Index').click();
  $('Index').onchange=async()=>{
    const file=$('Index').files[0], box=$('Imported');
    $('Index').value='';
    if(!file||!mayPublish())return;
    box.replaceChildren();
    try{
      const index=await readLinkFile(file);
      await syncLinks(index);
      if(index.state!=='ready'||!mayPublish())return;
      const select=el('select');
      select.setAttribute('aria-label','링크 목록의 폴더');
      select.add(new Option('전체 폴더',''));
      for(const folder of new Set([...index.links.values()].map(f=>f.folder)))select.add(new Option(folder,folder));
      const rows=el('div');
      box.append(select,rows);
      const showFiles=()=>{
        rows.replaceChildren();
        for(const f of index.links.values()){
          if(select.value&&select.value!==f.folder)continue;
          if(Object.values(app.videos()).some(v=>v.oneDriveId===f.id||v.url===f.url))continue;
          const match=queue.find(c=>safeName(c.date+' '+c.performer+' - '+c.song)===f.name.replace(/\.[^.]+$/,''));
          const data=match||recalled(f.name);
          const row=item(f.name.split('/').pop(),f.folder+' · '+bytes(f.size),button('등록하기',()=>openLink(data,null,{...f,index,row})));
          rows.append(row);
        }
        if(!rows.childElementCount)rows.append(el('p','새로 등록할 영상이 없습니다.','v-note'));
      };
      select.onchange=showFiles;
      showFiles();
    }catch{status('전용 폴더의 khcg-onedrive-links.json 파일을 선택하세요.',true);}
  };
  $('Folder').onchange=()=>{
    one.folder=$('Folder').value;
    $('Files').replaceChildren();
    $('Link').hidden=true;
    task(()=>storage(false));
  };
  async function storage(scan=true){
    const g=google();
    if(!g&&scan){
      const folders=await one.folders();
      $('Folder').replaceChildren(...folders.map(name=>new Option(name,name)));
      if(!folders.includes(one.folder)){
        one.folder='편집본';
        $('Files').replaceChildren();
        throw Error('선택한 폴더가 없어졌습니다. 저장 폴더를 다시 선택하세요.');
      }
      $('Folder').value=one.folder;
    }
    const {files,quota}=g?await drive.status():{files:await one.files()};
    connectedFiles=files.filter(f=>g?['original','clip'].includes(f.appProperties?.kind):true);
    const originals=connectedFiles.filter(f=>g?f.appProperties.kind==='original':f.original);
    const total=sum(connectedFiles);
    $('Quota').textContent=(g?'Google Drive 전체 '+bytes(quota.usage)+(quota.limit?' / '+bytes(quota.limit):''):'선택한 폴더 · '+one.folder)+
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
      }else if(!original && videoFile(file.name)){
        actions.push(button('자동 등록',()=>openLink(recalled(file.name),null,file)),
          button('링크 등록',()=>openLink(recalled(file.name),null,null,file.name)));
      }
      box.append(item(file.name,(original?'원본':'편집본')+' · '+bytes(file.size),...actions));
    }
    if(!g) box.append(el('p','이 폴더의 파일 합계입니다. OneDrive 전체 잔여 용량은 웹에서 확인하세요.','v-note'),
      link('OneDrive에서 권한·용량 관리 ↗','https://onedrive.live.com/'));
  }
  $('Provider').onchange=()=>{
    $('Link').hidden=true;
    providerUI();
    $('Files').replaceChildren();$('Quota').replaceChildren();
    if(google()?drive.connected:one.root&&!downloadMode)task(storage);
    renderQueue();
  };
  $('Local').onclick=()=>{downloadMode=true;providerUI();renderQueue();status('구간별 또는 전체 내려받기를 선택하세요.');};
  $('Connect').onclick=()=>task(async()=>{
    if(google())await drive.connect();
    else{
      try{await one.connect();}
      catch(e){
        if(e.name==='AbortError')throw e;
        if(!['SecurityError','NotAllowedError','NotSupportedError','TypeError'].includes(e.name))throw e;
        downloadMode=true;renderQueue();
        throw Error('폴더에 쓸 수 없어 내려받기로 전환했습니다. 구간은 그대로 유지됩니다.');
      }
      downloadMode=false;renderQueue();
    }
    await storage();status('저장소가 연결되었습니다.');
    if(!google())await syncLinks();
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
  }
  $('Recital').onchange=()=>{
    $('Category').value='';
    const r=app.recitals().find(r=>r.id===$('Recital').value);
    $('Title').value=r?.title||'';
    $('Date').value=r?.date||app.today();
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
    const ratio=player.videoWidth/player.videoHeight||16/9;
    $('Stage').style.aspectRatio=String(ratio);
    $('Stage').style.maxWidth=56*ratio+'vh';
    $('Seek').max=player.duration;
    $('Seek').value=0;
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
  const pan=$('Pan'),pointers=new Map();
  let frame=framing(),gesture;
  function positionControls(){
    // Keep the transport outside the image whenever a bottom caption is present.
    const native=$('Zoom').value==='100'&&$('Caption').hidden&&!preview;
    if(player.controls!==native)player.controls=native;
    $('Transport').hidden=native;
  }
  function paintFrame(f){
    const pct=Math.round(f.zoom*100);
    player.style.transform='translate('+f.x*100+'%,'+f.y*100+'%) scale('+f.zoom+')';
    $('Scale').textContent=pct+'%';
    $('Zoom').value=pct;
    positionControls();
    $('Zoom').setAttribute('aria-valuetext',pct+'%');
    $('FrameHint').textContent=f.zoom===1?
      '배율을 바꾼 뒤 화면을 끌어 위치를 맞추세요. 구간마다 따로 저장됩니다.':
      '화면을 끌거나 방향키로 이동하세요. '+(f.zoom<1?'빈 공간은 검은색으로 저장됩니다.':'화면 안에 보이는 부분이 저장됩니다.');
  }
  function setFrame(next){
    if(busy)return;
    if(preview)endPreview();
    frame=framing(next);
    paintFrame(frame);
  }
  function zoomTo(zoom){
    const f=framing(preview?.frame||frame), scale=framing({zoom}).zoom;
    setFrame({zoom:scale,x:f.x*scale/f.zoom,y:f.y*scale/f.zoom});
  }
  $('Smaller').onclick=()=>zoomTo((Number($('Zoom').value)-10)/100);
  $('Larger').onclick=()=>zoomTo((Number($('Zoom').value)+10)/100);
  $('Zoom').oninput=()=>zoomTo(Number($('Zoom').value)/100);
  $('ResetFrame').onclick=()=>setFrame({});
  $('Play').onclick=()=>{
    if(player.paused){sound.start();player.play().catch(report);}
    else player.pause();
  };
  $('Seek').oninput=()=>{player.currentTime=Number($('Seek').value);};
  $('Mute').onclick=()=>{player.muted=!player.muted;};
  player.onvolumechange=()=>{$('Mute').textContent=player.muted?'소리 켜기':'음소거';};
  player.onpause=player.onplay=()=>{$('Play').textContent=player.paused?'▶ 재생':'Ⅱ 일시정지';};
  function pointerCenter(){
    const [a,b=a]=pointers.values(),rect=$('Stage').getBoundingClientRect();
    return {x:((a.x+b.x)/2-rect.left)/rect.width-.5,y:((a.y+b.y)/2-rect.top)/rect.height-.5,
      distance:Math.hypot(b.x-a.x,b.y-a.y)};
  }
  function beginPan(){
    gesture=pointers.size?{origin:pointerCenter(),base:framing(preview?.frame||frame)}:null;
    pan.classList.toggle('moving',!!gesture);
  }
  pan.onpointerdown=e=>{
    if(busy||e.button!==0||pointers.size>=2)return;
    pan.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    beginPan();
  };
  pan.onpointermove=e=>{
    if(!pointers.has(e.pointerId)||!gesture)return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const {origin,base}=gesture,now=pointerCenter();
    const zoom=origin.distance?framing({zoom:base.zoom*now.distance/origin.distance}).zoom:base.zoom;
    setFrame({zoom,x:now.x+(base.x-origin.x)*zoom/base.zoom,y:now.y+(base.y-origin.y)*zoom/base.zoom});
  };
  pan.onpointerup=pan.onpointercancel=pan.onlostpointercapture=e=>{
    if(pointers.delete(e.pointerId))beginPan();
  };
  pan.onkeydown=e=>{
    const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!move)return;
    e.preventDefault();
    const step=e.shiftKey ? .05 : .01,f=framing(preview?.frame||frame);
    setFrame({...f,x:f.x+move[0]*step,y:f.y+move[1]*step});
  };
  function endPreview(){
    preview=null;paintFrame(frame);updateCaption();
    displayMix(mix);
  }
  function updateCaption(){
    const cap=$('Caption');
    const c=preview||{performer:$('Name').value,song:$('Song').value};
    cap.hidden=!(c.performer||c.song)||(preview && !showCaption(preview,player.currentTime-preview.start));
    positionControls();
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
    changeMix({reverb:15,volume:100},true);
    frame=framing();paintFrame(frame);
    $('Add').textContent='＋ 구간 추가';$('CancelEdit').hidden=true;
    $('Start').value=stamp(start);$('End').value=stamp(player.duration);
    $('Name').value=$('Song').value='';
    updateCaption();selection();
  }
  $('Name').oninput=$('Song').oninput=endPreview;
  $('Start').oninput=$('End').oninput=()=>{endPreview();selection();};
  $('In').onclick=()=>{$('Start').value=stamp(player.currentTime);endPreview();selection();};
  $('Out').onclick=()=>{$('End').value=stamp(player.currentTime);endPreview();selection();};
  player.ontimeupdate=()=>{
    $('Clock').textContent=stamp(player.currentTime);
    $('Seek').value=player.currentTime;
    if(preview && player.currentTime>=preview.end){player.pause();endPreview();}
    updateCaption();
  };
  async function playCut(c){
    if(!c)return status('시작과 끝 시각을 원본 길이 안에서 선택해 주세요.',true);
    preview=c;player.currentTime=c.start;paintFrame(framing(c.frame));updateCaption();
    displayMix(c,true);
    $('Stage').scrollIntoView({block:'nearest'});
    try{
      await sound.start();
      if(preview===c&&!disposed&&!$('Editor').hidden)await player.play();
    }catch(e){report(e);}
  }
  function pick(){
    const span=selection();
    return span && {...span,title:$('Title').value.trim(),category:$('Category').value,date:$('Date').value,performer:$('Name').value.trim(),
      song:$('Song').value.trim(),always:$('Always').value==='yes',frame:{...frame},...mix};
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
    changeMix(c,true);
    frame=framing(c.frame);paintFrame(frame);
    $('Title').value=c.title;$('Date').value=c.date;
    $('Category').value=c.category||'';
    $('Name').value=c.performer;$('Song').value=c.song;
    $('Start').value=stamp(c.start);$('End').value=stamp(c.end);
    $('Always').value=c.always?'yes':'no';
    $('CancelEdit').hidden=false;$('Add').textContent='구간 수정 완료';
    updateCaption();selection();$('Stage').scrollIntoView({block:'nearest'});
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
        button('내려받기',()=>run([c],true),folderless()?'btn-secondary':'btn-text')];
      if(!folderless())tools.push(button(google()?'게시':'폴더에 저장',()=>run([c]),'btn-secondary'));
      if(c.saved?.one)tools.push(button('링크 등록',()=>openLink(c,null,null,c.saved.one)));
      const zoom=framing(c.frame).zoom;
      const label=[stamp(c.start)+' – '+stamp(c.end),zoom!==1?Math.round(zoom*100)+'%':'',
        clipVolume(c.volume)?'음량 '+clipVolume(c.volume)+'%':'무음',
        reverbLevel(c.reverb)?'리버브 '+reverbLevel(c.reverb)+'%':'리버브 끔',c.saved?.one,c.saved?.google].filter(Boolean).join(' · ');
      $('Cuts').append(item((i+1)+'. '+c.performer+' · '+c.song,label,...tools));
    });
    $('Estimate').textContent='총 '+stamp(duration)+' · 예상 '+bytes(duration*($('Quality').value==='720'?2660000:5160000)/8)+' · 페이지를 닫기 전에 저장하세요.';
  }
  $('Quality').onchange=renderQueue;
  $('All').onclick=()=>run(queue,folderless());

  function run(cuts,local=false){
    return task(async(progress,signal)=>{
      if(editing!==-1)throw Error('먼저 구간 수정을 완료하거나 취소해 주세요.');
      const g=google();
      if(!local)needStorage();
      const batch=local?cuts:cuts.filter(c=>!c.saved?.[g?'google':'one']);
      if(!batch.length)throw Error('이미 이 저장소에 저장했습니다. 다른 편집본이 필요하면 구간을 수정해 주세요.');
      if(!local && !confirm(g?
        '연주자의 동의를 확인하셨나요? 전용 폴더의 보기 권한을 승인 단원과 동기화하고 편집본 '+batch.length+'편을 게시합니다.':
        'OneDrive의 '+one.root.name+'/'+one.folder+' 폴더에 편집본 '+batch.length+'편을 저장할까요? 연주자의 동의와 폴더 공유 대상을 확인하세요.'+
        ($('Auto').checked?' 동기화와 PC 연결 확인 후 승인 단원에게 자동 게시합니다.':' 링크는 직접 등록하세요.'))) return;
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
          rememberFile(file.name,c);
          const url=URL.createObjectURL(file);
          urls.push({url,remove:temp.remove});
          const a=link('↓ '+file.name+' · '+bytes(file.size),url);a.download=file.name;
          const row=el('div',undefined,'v-line');
          row.append(a,button('YouTube 업로드',()=>openLink(c,null,null,null,'upload',file),'btn-secondary'),
            link('OneDrive 웹에서 업로드 ↗','https://onedrive.live.com/'),
            button('업로드 후 링크 등록',()=>openLink(c)));
          $('Downloads').append(row);
          a.click();
          status('편집본 '+i+'편을 만들었습니다. 파일명 옆에서 YouTube에 바로 올릴 수 있습니다. 다운로드되지 않은 파일은 파일명을 누르세요.');
          continue;
        }
        try{
          const show=p=>progress(step+(g?' 업로드 중':' 저장 중'),p);
          if(g){
            guard();
            const result=await drive.upload(file,file.name,folder,show,signal);
            const v={title:c.title,category:c.category||'',date:c.date,performer:c.performer,song:c.song,start:c.start,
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
            if($('Auto').checked)enqueue({name,size:file.size},c);
          }
        }finally{await temp.remove();}
      }
      if(!local){
        await storage();
        status(g?'게시 완료 · Drive에서 재생을 준비하는 동안 잠시 기다려 주세요.':
          $('Auto').checked?'PC에 저장했습니다. 저장 공간에서 자동 등록 상태를 확인하세요.':'PC에 저장했습니다. 동기화 후 보기 링크를 등록하세요.');
        if(!g && $('Auto').checked)await syncLinks();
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
    disposed=true;clearInterval(timer);
    clearInterval(ytTimer);ytQueue?.close();stopStudio();
    window.removeEventListener('storage',ytStorageChanged);
    busy?.abort();drive.disconnect();pause();release();sound.close();
    for(const f of urls){URL.revokeObjectURL(f.url);f.remove();}
    window.removeEventListener('beforeunload',beforeLeave);
    window.removeEventListener('pagehide',pageHidden);
  }
  root.querySelector('.v-admin').hidden=!admin;
  providerUI();refresh();ytQueue?.render();
  return {refresh,pause,dispose,view};
}
