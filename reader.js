const $=s=>document.querySelector(s), main=$('main'),dlg=$('dialog'),S=DB.stories
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const titles=[],covers=[]
const nav=[['','스토리','book-open'],['person','인물 도감','users'],['rel','관계도','network'],['world','진영','library'],['time','연표','history'],['gallery','갤러리','images'],['shelf','내 서재','bookmark']]
const who=(n,s,j)=>s?.speaking&&Object.hasOwn(s.speaking,j)?s.speaking[j]:speakerIds.get(n)
const art=(i,v=1)=>DB.cast[i].npc?(DB.cast[i].portrait||DB.people[i]):DB.people[i]+'_'+v,icon=n=>icons[n]||'',pic=(n,c='')=>`<img class="${c}" loading="${c==='cg'||c==='lazy'?'lazy':'eager'}" src="${n}.webp" alt="">`
const link=(url,t,c='')=>`<a class="${c}" href="#${url}">${t}</a>`
const btn=(doit,t,c='',label='')=>`<button class="${c}" onclick="${doit}" ${label?'aria-label="'+label+'" title="'+label+'"':''}>${t}</button>`
const head=(en,t)=>`<div class="heading"><h2>${t}</h2><small>${en}</small></div>`
const st=Object.assign({pos:{},done:{},marks:{},fav:[],size:19,mode:0,theme:0},JSON.parse(localStorage.terra||'{}'))
delete st.protect
const save=()=>{st.favoriteIds=st.fav.map(i=>DB.people[i]).filter(Boolean);localStorage.terra=JSON.stringify(st)}, list=i=>chapters[i]||[], idx=s=>s.num
const count=i=>list(i).filter(s=>st.done[s.id]).length
const mark=(s,n)=>s.id+':'+n
let route,a,b,cur,line=0,query='',timer
function go(path){if(location.hash=='#'+path)render();else location.hash=path}
function openBox(t){dlg.innerHTML=btn('dlg.close()',icon('x'),'close','닫기')+t;dlg.showModal();}
function transitions(enabled,force=false){
 st.quiet=!enabled
 st.forceMotion=enabled&&force
 TerminalUI.configure(st)
 save()
}
function settings(){
 const motion=st.quiet?'off':st.forceMotion?'on':'system'
 openBox(head('SETTINGS','환경 설정')+`<div class="effectOptions">
 <label class="motionSwitch">화면 전환 효과<select onchange="transitions(this.value!=='off',this.value==='on')">
 ${[['system','기기 설정 따르기'],['on','항상 켜기'],['off','끄기']].map(([k,t])=>`<option value="${k}" ${k===motion?'selected':''}>${t}</option>`).join('')}</select></label>
 <button id="previewMotion" onclick="previewMotion()" ${TerminalUI.enabled()?'':'disabled'}>미리 보기</button></div>
 <div id="effectSample" aria-hidden="true"></div>`+updatePanel()+`<h3>리소스 정보</h3><p>한국 PC 설치본 · 대사 ${S.length}편, 삽화 및 배경<br>ArknightsAssets / kr · 장면 목록, 인사 파일, 모듈<br>비공식 개인용 자료실 · © Hypergryph / Yostar</p>`+btn('backup()','기록 내보내기')+`<label>기록 복원 <input type="file" accept=".json" onchange="restore(this)"></label>`)}
function backup(){let a=document.createElement('a');a.download='terra.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(st)]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)}
function previewMotion(){
 $('#effectSample').innerHTML='<i></i><i></i><i></i><i></i>'
}
async function restore(el){try{let x=JSON.parse(await el.files[0].text());if(x.portraits)for(let k of Object.values(x.portraits))if(!/^char_[a-z0-9_+-]+$/i.test(k))throw Error();if(!x.pos||!x.marks||!x.done||!Array.isArray(x.fav))throw Error();if(confirm('현재 읽기 기록과 메모를 바꿀까요?')){localStorage.terra=JSON.stringify(x);location.reload()}}catch{alert('기록 파일을 확인해 주세요.')}}
const shellIcon=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
const dayIcon=shellIcon('M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0')
const nightIcon=shellIcon('M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z')
function tone(){
 const night=document.documentElement.dataset.skin==='night'
 document.documentElement.dataset.skin=night?'day':'night'
 localStorage.terraSkin=document.documentElement.dataset.skin
 setToneLabel()
}
function setToneLabel(){
 const night=document.documentElement.dataset.skin==='night',el=$('.changeTone')
 el.innerHTML=night?dayIcon:nightIcon
 el.title=night?'밝은 화면':'어두운 화면'
 el.setAttribute('aria-label',el.title)
}
function navLinks(){
 return nav.map(([p,t,n])=>{
  const selected=route===p||(!p&&['event','read','library'].includes(route))||p==='gallery'&&route==='cinema'
  return `<a href="#${p}" aria-label="${t}" title="${t}" ${selected?'class="on" aria-current="page"':''}>${icon(n)}<span>${t}</span></a>`
 }).join('')
}
function bar(){
 document.body.dataset.view=route||'library'
 const logo=link('',`<svg viewBox="0 0 48 48" class="crest" aria-hidden="true"><path fill="currentColor" d="M24 1 46 41H2zm0 9L10 37h28Z" fill-rule="evenodd"/><path fill="currentColor" d="m24 14 3 9 9-3-7 9-5 15-5-15-7-9 9 3Z"/></svg><span>TERRA <strong>ARCHIVE</strong></span>`,'brand')
 $('header').innerHTML=`${logo}<nav aria-label="주 메뉴" data-scroll-region>${navLinks()}</nav><div class="tools"><a href="#find" class="tool" aria-label="통합 검색">${icon('search')}</a>${btn('tone()','','changeTone','화면 테마')}${btn('settings()',icon('settings-2'),'','환경 설정')}</div>`
 setToneLabel()
 const selected=$('nav .on')
 if(selected)$('nav').scrollLeft=selected.offsetLeft-$('nav').offsetLeft-24
}
function face(i){
 const {npc,focus}=DB.cast[i]
 const src=focus?art(i):npc?'npc_'+DB.people[i].split('/').at(-1):'face_'+DB.people[i]
 let style='background-image:url('+src+'.webp)'
 if(focus){
  const [x,y,w]=focus
  style+=';background-size:'+(100/w)+'% auto;background-position:'+((x-w/2)/(1-w)*100)+'% '+((y-w/2)/(1-w)*100)+'%'
 }
 return '<span class="face '+(npc?'npcFace':'opFace')+'" style="'+style+'"></span>'
}
function row(s,n=null,desc=''){let l=n==null?'':'/'+n;return link('read/'+idx(s)+l,`<b>${s.code}</b><div>${esc(s.title)} <em>${esc(s.tag)}</em>${desc?'<p>'+esc(desc)+'</p>':''}</div><em>${st.done[s.id]?'완독':s.id in st.pos?'읽는 중':s.minutes+'분'}</em>${icon('chevron-right')}`,'row')}
function fav(i){st.fav=st.fav.includes(i)?st.fav.filter(x=>x!==i):[...st.fav,i];save();render()}
function shelf(){return shelfOverview()+head('BOOKMARKS','북마크와 메모')+(Object.entries(st.marks).map(([key,m])=>{let [id,n]=key.split(':'),s=S.find(s=>s.id===id);return s?row(s,+n,m||s.lines[n]?.[1]):''}).join('')||'본문 오른쪽 책갈피를 눌러 문장과 메모를 저장하세요.')+head('FAVORITES','즐겨찾는 인물')+st.fav.filter(i=>names[i]).map(i=>link('person/'+Number(i),face(i)+names[i],'back')).join('')+head('HISTORY','읽은 기록')+([...new Set([...st.history,...Object.keys(st.pos).reverse()])].map(id=>byId.get(id)).filter(Boolean).map(s=>row(s)).join('')||'아직 읽은 이야기가 없습니다.')}
function contextInfo(){
 const ids=[...cur.byActor.keys()]
 openBox(head(cur.code,'장면 정보')+'<p>'+titles[cur.e]+' · '+esc(cur.title)+'</p><p>'+esc(cur.summary)+'</p>'+(hasArt(cur.e)?link('gallery/'+cur.e,'갤러리 ↗','back'):'')+ids.map(i=>link('person/'+i,face(i)+names[i],'back')).join('')+head('CONTENTS','목차')+list(cur.e).map(s=>row(s)).join(''))
}
function note(n){let key=mark(cur,n);openBox(head('BOOKMARK','문장 저장')+`<p>${esc(cur.lines[n][1])}</p><textarea placeholder="메모를 남겨보세요">${esc(st.marks[key])}</textarea>`+btn('record('+n+',true)','저장','primary')+(key in st.marks?btn('record('+n+',false)','삭제'):''))}
function record(n,add){let key=mark(cur,n);if(add)st.marks[key]=$('textarea').value;else delete st.marks[key];save();dlg.close();document.getElementById('l'+n)?.querySelector(':scope>button')?.classList.toggle('gold',add)}
function position(n){line=n;st.pos[cur.id]=n;st.last=cur.id;save();$('#pct').textContent=Math.round(100*(n+1)/cur.lines.length)+'%';$('.readbar').style.setProperty('--pct',$('#pct').textContent)}
// Preserve the saved IDs of the original three reading themes.
const themes=[[0,'야간','#13171c'],[3,'회색','#353e47'],[2,'백색','#f7f8f9'],[1,'세피아','#eee8da']]
function themeBar(){
 return '<div class="themeBar" role="group" aria-label="읽기 테마"><strong>테마</strong>'+themes.map(([id,name,color])=>`<button data-theme="${id}" onclick="theme(${id})"><i style="background:${color}"></i>${name}</button>`).join('')+'</div>'
}
function stylePage(){
 $('#page').style.setProperty('--reading',st.size+'px')
 $('#page').className=stageOn()?'':['','sepia','light','slate'][st.theme]||''
 document.querySelectorAll('[data-theme]').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.theme===st.theme)))
}
function changeMode(){st.mode=+!st.mode;save();read(cur,line)}
function font(v){st.size=Math.max(15,Math.min(33,st.size+v));save();stylePage();turn(line)}
function theme(id){st.theme=id;save();stylePage()}
window.onscroll=()=>{if(route==='time')return syncReturn();if(route!=='read'||stageOn())return;clearTimeout(timer);timer=setTimeout(()=>{if(route!=='read'||stageOn())return;let el=[...document.querySelectorAll('article')].find(x=>x.getBoundingClientRect().bottom>innerHeight*.42);if(el)position(+el.id.slice(1))},120)}
function render(){
 releaseFilms()
 clearTimeout(timer);dlg.close();let [r,i,j]=location.hash.slice(1).split('/');a=Number(i)||0;b=j==null?undefined:Number(j)
 if((r==='event'&&!E[a])||(['person','rel'].includes(r)&&!DB.cast[a]))r=''
 route=r
 if(r==="person"&&a===16&&/[012]$/.test(location.hash.split("/")[4]||"")){st.form=+location.hash.split("/")[4];save()}
 TerminalUI.cancelBoot()
 bar();window.scrollTo(0,0)
 if(r==='read'&&S[a])return read(S[a],Number.isInteger(b)&&b>=0?b:undefined)
 let fn={cinema:cinema,world:()=>factions(i),event:()=>eventPage(a),person:()=>person(a,b||0),rel:()=>graphPage(i==null?1:a),time:()=>timeline(i),gallery:()=>gallery(i===undefined?null:a),shelf,find:()=>head('SEARCH','통합 검색')+'<input id="q" type="search" placeholder="마리아, MN-1, 기사…" aria-label="통합 검색" oninput="debounceSearch()"><div id="results"></div>'}
 main.classList.remove("archiveBoot")
 main.innerHTML=fn[r]?'<div class="wrap inner">'+fn[r]()+'</div>':home()
 if(r==='event')TerminalUI.cover(main.querySelector('.coverArt'))
 if($('#listings')){switchGroup(r==='library'&&labels[i]?i:libraryGroup)}
 if(r==='person'&&b===1&&location.hash.split('/')[3]){let el=document.querySelectorAll('details')[Number(location.hash.split('/')[3])-1];if(el){el.open=true;el.scrollIntoView()}}
 if(r==='person'&&DB.cast[a].npc){let tabs=$('.tabs');tabs.children[1].remove()}
 if(r==='find'){$('#q').value=query;$('#q').focus();search()}
}
history.scrollRestoration='manual';window.onhashchange=render
window.onkeydown=e=>{if(dlg.open||/INPUT|TEXTAREA|VIDEO/.test(e.target.tagName))return
 if(e.target.tagName==='SELECT')return
 if(e.key==='/'){e.preventDefault();go('find')}
 if(route==='read'&&['ArrowRight','ArrowLeft'].includes(e.key))turn(line+(e.key==='ArrowRight'?1:-1))
 if(e.key==='Escape'&&route)history.back()
}
