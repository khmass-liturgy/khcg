// Public playlist metadata. Titles are shortened and the practice notes are our own.
(function(){
  const courses=[
    ["왕초보를 위한 강좌 I","PLTLVALciJm0m4KtLOxIGH1jUfz3em-xj0","왕초보 I"],
    ["기타입문방","PLTLVALciJm0ks_lNv9uneHSLSjvnvq8fa","기타입문방"],
    ["왕초보를 위한 강좌 II","PLTLVALciJm0kmMSaBBSMfr2OVrlqfLBMK","왕초보 II"],
    ["초보탈출을 위한 강좌 I","PLTLVALciJm0khIKj4DmOoAzNom7eHyXd0","초보탈출 I"]
  ];
  // Course, playlist position, video ID, duration, display title, practice tip.
  const topics=[
    ["기타 선택과 관리","처음 기타를 고르거나 줄을 바꿀 때",[
      [1,1,"bSdQ-X0c7Ag","5:07","클래식기타의 특징","다른 기타와 비교해 줄의 재질과 소리가 어떻게 다른지 들어보세요."],
      [1,3,"U0OwNNLMeGg","10:39","첫 기타 고르기","직접 안아 보고 왼손으로 1프렛을 편하게 짚을 수 있는지 확인하세요."],
      [0,2,"KcEWGCmlOtg","3:44","기타 각 부분의 이름과 기호","내 기타에서 프렛과 브리지를 찾아보고 줄 번호를 소리 내어 말해 보세요."],
      [1,8,"tCg_d47rVno","1:33","기타 줄 교체","기존 줄을 풀기 전에 브리지와 줄감개의 매듭을 사진으로 남겨 두세요."]
    ]],
    ["독학 계획과 연습 습관","매일 무엇을 연습할지 정할 때",[
      [1,2,"J4kzPAgdEDg","11:55","혼자 배우는 클래식기타","짧은 연주를 녹화해 손 모양과 소리를 따로 점검해 보세요."],
      [1,5,"deokDQsGCjA","5:55","배울 내용과 순서","지금 막히는 부분을 하나만 골라 이번 주 연습 목표로 적어 보세요."],
      [0,1,"v5x4vOSCf8o","4:05","연습 전 준비","악보와 발판을 먼저 놓고 오늘 연습할 두 마디를 표시하세요."],
      [1,6,"4v6QD8ivSxk","5:24","매일의 연습법","처음 5분은 천천히 손을 풀고, 마지막에는 어려웠던 한 마디를 다시 쳐 보세요."],
      [1,7,"ySLHhmb-Kx4","10:17","교재와 연습곡 선택","한 줄을 천천히 읽어 보고 손가락이 자주 멈추지 않는 곡부터 시작하세요."]
    ]],
    ["자세·조율과 악보 읽기","첫 소리를 내고 박자를 맞출 때",[
      [0,3,"ejVWErt3AdQ","6:54","연주 자세와 조율","왼손을 떼어도 기타가 흔들리지 않게 앉은 뒤 여섯 줄을 조율하세요."],
      [1,4,"syIZj_KK7Xc","1:58","악보의 기초","짧은 악보에서 박자표와 쉼표를 찾고 연주 전에 리듬을 손뼉으로 쳐 보세요."],
      [2,7,"VFRurq9OkO0","4:32","박자와 악센트","같은 속도로 박을 세면서 첫 박에만 가볍게 무게를 실어 보세요."]
    ]],
    ["코드와 반주","C와 G7을 바꾸고 선율을 살릴 때",[
      [0,4,"qjokJEQ6Rts","5:58","다장조의 으뜸화음 C","코드를 잡고 줄을 하나씩 튕겨 소리가 막히는 곳을 찾으세요."],
      [0,5,"7HL2tExUp1s","1:59","다장조의 딸림7화음 G7","G7에서 C로 돌아올 때 긴장이 어떻게 풀리는지 들어보세요."],
      [0,6,"vp_P3uGGeWE","4:43","C와 G7으로 반주하기","처음엔 한 마디에 한 번만 치고, 코드가 바뀌어도 박을 이어 가세요."],
      [2,4,"zg-piBPyZnE","3:57","선율과 반주의 균형","선율을 먼저 노래한 다음 반주를 작게 넣어 그 선율이 들리는지 확인하세요."],
      [3,4,"WSPfWD10upY","4:54","음계와 화음 연결","화음을 한 번에 짚은 뒤 같은 음을 한 음씩 풀어 쳐 보세요."]
    ]],
    ["양손 주법과 음계","손가락을 고르게 움직이고 자리를 옮길 때",[
      [0,7,"qkZdlA0ibKI","4:31","오른손 탄현","검지와 중지를 번갈아 쓰면서 두 손가락의 소리 크기를 맞춰 보세요."],
      [0,9,"GKl0Znw5N34","3:56","간단한 음계","오르내릴 때 줄이 바뀌는 지점만 따로 반복하세요."],
      [3,3,"KMYrC9j8nfE","3:40","왼손 운지","한 음을 짚었다 뗄 때 나머지 손가락이 지판에서 멀어지지 않는지 보세요."],
      [2,5,"7nkeP9fC9jY","4:14","6도 음정","두 음을 따로 확인한 뒤 함께 튕겨 한쪽이 묻히지 않는지 들어보세요."],
      [3,1,"IbFmCrnClUU","6:09","아르페지오 기본 동작","왼손을 쉬게 하고 개방현에서 오른손만으로 간격을 고르게 맞추세요."],
      [3,7,"2NeM9n6lRD0","4:42","세하와 왈츠","세하를 잡은 채 한 줄씩 소리를 확인하고, 왈츠의 첫 박에 맞춰 짚어 보세요."],
      [3,8,"Q-73D_3JuEc","5:52","포지션 이동","옮겨 갈 프렛을 눈으로 먼저 찾고 손을 이동해 보세요."]
    ]],
    ["첫 선율과 독주곡","짧은 선율에서 한 곡 완주로 넘어갈 때",[
      [0,8,"DpQVBNuY2oQ","3:17","봄소식 · 첫 선율","한 소절을 흥얼거린 뒤 같은 길이와 호흡으로 따라 쳐 보세요."],
      [2,1,"-3RxZRI0DoM","5:37","왈츠 ① · 독주 시작","세 박을 입으로 세고 첫 박의 저음만 골라 연습해 보세요."],
      [2,2,"QOxRUOVrl58","4:35","왈츠 ② · 이어 치기","마디의 마지막 박과 다음 첫 박을 연결해 끊기는 곳을 줄이세요."],
      [2,3,"WM-GxG4ioqA","3:21","Long Long Ago","반복되는 선율을 찾아 표시하고, 끝부분이 달라지는 곳을 비교해 보세요."],
      [2,6,"Hu2Hfut8clg","2:55","독주곡 연습","어려운 마디만 연습한 뒤 앞뒤 한 마디씩 붙여서 이어 보세요."],
      [2,8,"7of1fKIg__A","3:54","그린슬리브스","높은 음의 선율만 따로 연습한 뒤 저음을 더해 보세요."],
      [2,9,"TiOt4BaXYZc","4:32","미뉴엣","세 박의 흐름을 유지하며 한 악구가 끝날 때 자연스럽게 숨을 쉬어 보세요."]
    ]],
    ["주법을 곡에 적용하기","아르페지오와 포지션 이동을 실제 곡에서 익힐 때",[
      [3,2,"3T7ywV8nZnE","3:46","안단테 · 아르페지오","반복되는 오른손 패턴을 먼저 익히고 화음이 바뀌어도 속도를 유지하세요."],
      [3,5,"fGk5dLO_R2w","5:34","로망스 · 선율과 화음","높은 선율을 또렷하게, 그 사이를 채우는 음은 한결 작게 쳐 보세요."],
      [3,6,"c_RY3wrazgY","6:36","소르의 안단테","악구마다 가장 강조하고 싶은 음에 표시하고 녹음해 비교해 보세요."],
      [3,9,"2PisvbaHV6w","3:56","사장조 왈츠 · 포지션 이동","이동 전 마지막 음과 이동 후 첫 음을 한 쌍으로 묶어 반복하세요."]
    ]]
  ];
  // YouTube description links by video ID. Each entry holds title, Drive ID and public download status.
  const scores={
    "qjokJEQ6Rts": [["봄소식 2중주","1qhUEw41wS5PhfIGFBNAUUj8WY0lHo2Wd",true],["봄소식 2중주 · 큰 음표","1dvzQQXwKsfxm8wAWwGZ0Z0QtZm3o_1QT",false]],
    "qkZdlA0ibKI": [["오른손 연습","1m17lsWEgDd-5qVbr3KTWRSL2n2Gq5wmW",false]],
    "DpQVBNuY2oQ": [["봄소식 2중주","1uI5xOLxd5GA_1fTUyBiFx9geRdA_ZiWg",true]],
    "-3RxZRI0DoM": [["카룰리 왈츠","1H5ySYw4ZYOx1hc5beJvhbvcTMMCrULm9",true]],
    "QOxRUOVrl58": [["카룰리 왈츠","1H5ySYw4ZYOx1hc5beJvhbvcTMMCrULm9",true]],
    "WM-GxG4ioqA": [["Long Long Ago · 선율","1yHDa0X3gCGS0EYpebfODkDEdChVG0t9-",true],["Long Long Ago · 전체","1078JHkG2N3dnGbQ6Ik0Np4VGyw9ZmBVo",true]],
    "zg-piBPyZnE": [["나비야 · 선율과 개방현","1Nx7pNucrrLPyXL_610KXTffaFZ_FurlK",true],["나비야 · 선율과 저음","1TaONkFH3oKC7mNqLkYpvf6g2kgFeMS9Z",true]],
    "7nkeP9fC9jY": [["코스트 연습곡 · 6도 음정","1KOq4i5E9oosMj4MhurI5itW7VfRoULTE",true]],
    "Hu2Hfut8clg": [["카노 연습곡","1bLAZGd8wdY3pt8phl4Xy__HJFNpakkzk",true]],
    "7of1fKIg__A": [["그린슬리브스 · 선율","1tRLxnMlc54L3Vpak8QN-_w2fn-n9APG7",true],["그린슬리브스 · 전체","1USuRMT2ESTreLr-AcYMZsxmdmT2X3tml",true]],
    "TiOt4BaXYZc": [["미뉴엣","1VpAFDRUpSN4BZhSvM4c-thMVjKuvqyoW",true]],
    "IbFmCrnClUU": [["화음과 아르페지오","16L5PxYBLUP7pS_gH17L1YCLFggpgocSq",true]],
    "3T7ywV8nZnE": [["안단테","1Mbuj6XjCsEw0OVo1FJWRZYVpaIKl5cfE",true]],
    "KMYrC9j8nfE": [["왼손 화음 연습","1rjQi3NT4ep98sGP1s7LKRvRZ_k_S4gru",true],["소르의 안단테","1eZcUacq9-LYeuIuICq-jZUhRYxpgLJQV",true]],
    "WSPfWD10upY": [["음계와 화음","1JzUirSXnzREx6TgHFM8BH2uy9y84dMjM",true]],
    "fGk5dLO_R2w": [["메르츠의 로망스","1Jj3m-VrdNC2jqYaDBtByRx0bQTWv-_Vj",true]],
    "c_RY3wrazgY": [["소르의 안단테","1osBsr5VGTwa8OudRFxN2J7XPqPzPTJ6p",true]],
    "2NeM9n6lRD0": [["세하 연습 · 왈츠","1gg29vzzoxkJM5k7cs2HDaqK0c6tq0nu0",true],["세하 기초 연습","1Gk1UqTUg0xSTamocEAK3OP6_jBIX4SEv",true]],
    "Q-73D_3JuEc": [["포지션 이동 연습","1-mwtrNGV-LwkyUHHLxmtr4JAkiVsvApQ",true]],
    "2PisvbaHV6w": [["사장조 왈츠","1tEHTbiCM3AGpjI7HV7Ep9LtEz-WMJkf1",true]]
  };
  const root=document.getElementById('beginner');
  const find=id=>root.querySelector('#'+id);
  function add(parent,tag,text,cls){
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text)el.textContent=text;
    parent.appendChild(el);
    return el;
  }
  function link(parent,text,url){
    const el=add(parent,'a',text);
    el.href=url;
    el.target='_blank';
    el.rel='noopener noreferrer';
    return el;
  }
  const courseSelect=find('beginnerCourse'),search=find('beginnerSearch'),onlyScores=find('beginnerScores');
  function scoreLink(row,[title,id,available]){
    const box=add(row,'div',null,'beginner-score');
    add(box,'b',title);
    const view=link(box,available?'악보 보기':'원본 링크 ↗','https://drive.google.com/file/d/'+id+'/view?usp=share_link');
    view.setAttribute('aria-label',title+' '+view.textContent);
    if(available){
      const download=link(box,'↓ 악보 다운로드','https://drive.google.com/uc?export=download&id='+id);
      download.className='score-download';
      download.setAttribute('aria-label',title+' PDF 악보 다운로드');
    }else{
      add(box,'small','Google 로그인 필요 · 접근 권한 미확인');
    }
  }
  for(const i of [1,0,2,3]){
    const [name,id,short]=courses[i];
    courseSelect.add(new Option(name,i));
    const source=link(find('beginnerSources'),short+' ↗','https://www.youtube.com/playlist?list='+id);
    source.title=name;
    source.setAttribute('aria-label',name+' 재생목록 열기');
  }
  const normalize=s=>s.normalize('NFC').toLowerCase().replace(/\s+/g,'');
  const groups=topics.map(([title,description,items],i)=>{
    const group=add(find('beginnerTopics'),'details');
    const heading=add(group,'summary');
    add(heading,'strong',title);
    const count=add(heading,'span');
    add(group,'p',description,'beginner-goal');
    const list=add(group,'ol');
    const rows=items.map(([course,pos,id,duration,name,tip])=>{
      const [full,playlist,short]=courses[course];
      const row=add(list,'li');
      const label=course===1?short:short+' · '+(course===2?pos+9:pos)+'회';
      const video=link(row,name,'https://www.youtube.com/watch?v='+id+'&list='+playlist+'&index='+pos);
      video.className='beginner-video';
      video.setAttribute('aria-label',name+' 유튜브에서 열기');
      add(row,'span',label+' · '+duration);
      add(row,'p',tip);
      const files=scores[id]||[];
      files.forEach(file=>scoreLink(row,file));
      return {row,course:String(course),downloadable:files.some(file=>file[2]),
        text:normalize([title,full,short,name,tip,...files.map(file=>file[0])].join(' '))};
    });
    group.open=i===0;
    count.textContent=rows.length+'강';
    return {group,rows,count};
  });
  function filter(){
    const query=normalize(search.value),course=courseSelect.value;
    let total=0;
    groups.forEach(({group,rows,count},i)=>{
      let hits=0;
      for(const r of rows){
        r.row.hidden=!!((course&&r.course!==course)||(query&&!r.text.includes(query))||(onlyScores.checked&&!r.downloadable));
        if(!r.row.hidden)hits++;
      }
      group.hidden=!hits;
      group.open=query||course||onlyScores.checked?hits>0:i===0;
      count.textContent=hits+'강';
      total+=hits;
    });
    find('beginnerResult').textContent=total?'총 '+total+'강':'일치하는 강좌가 없습니다. 검색어나 과정을 바꿔 보세요.';
  }
  search.oninput=courseSelect.onchange=onlyScores.onchange=filter;
  find('beginnerReset').onclick=()=>{search.value='';courseSelect.value='';onlyScores.checked=false;filter();};
  filter();
})();
