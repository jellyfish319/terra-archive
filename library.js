const E=DB.events,near=[0,1,2,3],sea=[7,8,9,10,11]
const chapters=E.map(()=>[]),speakerIds=new Map()
cast.forEach(i=>alias[i].forEach(n=>{if(!speakerIds.has(n))speakerIds.set(n,identity(i))}))
const labels={sea:'에기르',near:'카시미어',main:'메인 스토리',event:'사이드 스토리',mini:'미니 이벤트',record:'개인 레코드',is:'통합전략',ra:'생존연산',extra:'이벤트 부록',guide:'작전 안내',all:'전체',later:'읽을 목록'}
const codes=['MARIA NEARL','PINUS SYLVESTRIS','NEAR LIGHT','AN OBSCURE WANDERER','','','','GRANI AND THE KNIGHTS’ TREASURE','UNDER TIDES','STULTIFERA NAVIS','PATH OF LIFE','EXODUS FROM THE PALE SEA']
function eventBanner(i){
 const e=E[i]
 // The story-set key visual has feathered edges. The detail background retains the full frame.
 return (e.kind==='event'||e.kind==='mini')&&storyIndex.art[e.key]?.[1]
}
function thumb(i){
 const e=E[i]
 if(e.kind==='record')return e.owner==null?'':'face_'+DB.people[e.owner]
 return eventBanner(i)||storyIndex.art[e.key]?.[0]||storyIndex.art[E[e.parent]?.key]?.[0]||e.illustration||e.cover||''
}
function preview(i){
 const key=thumb(i)
 return key?pic(key,E[i].kind==='record'?'fileFace':eventBanner(i)?'eventBanner':''):icon('book-open')
}
E.forEach((e,i)=>{
 e.i=i;titles[i]=e.title
 covers[i]=e.kind==='record'?art(e.owner):storyIndex.art[e.key]?.[1]||storyIndex.art[E[e.parent]?.key]?.[1]||e.illustration||e.cover
})
const artBase=k=>k.split('~')[0].split('-')[0]
const artOwners=new Map()
for(const i of cast)for(const key of DB.cast[i].artKeys)artOwners.set(key,identity(i))
// Crowd sprites may belong to a named character for just one scene.
function stageOwner(s,n,sprite){
 const base=artBase(sprite)
 const scoped=s.stageRoles?.[base]?.find(([a,b])=>a<=n&&n<=b)
 return scoped?scoped[2]:artOwners.get(base)
}
// Joint dialogue counts for both named speakers only when their on-stage art agrees.
function speakingPair(s,j){
 const [w,,,,[left,right,f]]=s.lines[j]
 if(!w||!left||!right||f!==0||Object.hasOwn(s.speaking||{},j)||!/[&＆/]/.test(w))return
 const labels=w.split(/\s*[&＆/]\s*/)
 if(labels.length!==2)return
 const ids=labels.map(n=>who(n,s,j)),onStage=[left,right].map(k=>stageOwner(s,j,k))
 if(ids[0]!==ids[1]&&ids.every(v=>v!=null&&onStage.includes(v)))return ids
}
S.forEach((s,i)=>{
 s.num=i;chapters[s.e].push(s);s.speakers=new Set();s.byActor=new Map()
 function add(v,k,j){
  if(v==null)return
  if(!s.byActor.has(v))s.byActor.set(v,{direct:[],shown:[]})
  const rows=s.byActor.get(v)[k]
  if(rows.at(-1)!==j)rows.push(j)
 }
 s.lines.forEach((r,j)=>{
  const v=who(r[0],s,j)
  if(v!=null){s.speakers.add(v);add(v,'direct',j)}
  else if(r[0]&&/[&＆/]/.test(r[0])){
   const pair=speakingPair(s,j)
   if(pair){
    s.pairs??=new Map();s.pairs.set(j,pair)
    for(const id of pair){s.speakers.add(id);add(id,'direct',j)}
   }
  }
  for(let a=0;a<2;a++)if(r[4][a])add(stageOwner(s,j,r[4][a]),'shown',j)
 })
})
for(const s of S.filter(s=>s.beforeId)){
 const ch=chapters[s.e],at=ch.findIndex(v=>v.id===s.beforeId)
 if(at>=0){ch.splice(ch.indexOf(s),1);ch.splice(at,0,s)}
}
if(st.favoriteIds)st.fav=st.favoriteIds.map(x=>DB.people.indexOf(x)).filter(i=>i>=0)
st.fav=[...new Set(st.fav.map(profileId))]
st.later??=[];st.choices??={};st.form??=0;st.history??=[];st.minutes??={}
if(!st.version){
 for(let s of S.filter(x=>x.legacy)){
  if(s.id in st.pos)st.pos[s.id]=s.legacy[st.pos[s.id]]??0
 }
 const marks={}
 for(let [id,t] of Object.entries(st.marks)){let [k,n]=id.split(':'),s=S.find(x=>x.id===k);marks[k+':'+(s?.legacy?.[n]??n)]=t}
 st.marks=marks;st.version=2;save()
}
if(st.version<3){
 const storyMap=new Map(S.map(s=>[s.id,s]))
 const remap=(id,n)=>storyMap.get(id)?.migration?.[n]??n
 for(const id in st.pos)st.pos[id]=remap(id,st.pos[id])
 for(const prop of ['marks','choices'])st[prop]=Object.fromEntries(Object.entries(st[prop]).map(([key,val])=>{
  const [id,n]=key.split(':');return [id+':'+remap(id,n),val]
 }))
 st.version=3
}
save()
const routes={},linesOfStory={},eventIndex=new Map(E.map(e=>[e.key,e.i]))
let libraryGroup='all'
function byRelease(a,b){
 const delta=(b.date||0)-(a.date||0)
 return delta || (a.date?a.i-b.i:a.title.localeCompare(b.title,'ko'))
}

function paginate(page,total,f){return total>1?`<div class="pager">${page?btn(f+'('+(page-1)+')','← 이전'):''}<b>${page+1} / ${total}</b>${page+1<total?btn(f+'('+(page+1)+')','다음 →'):''}</div>`:''}
function eTitle(i){return (E[i].kind==='main'?'EP. '+E[i].key.slice(5)+'　':'')+esc(titles[i])}
function dateOf(i){return E[i].date>0?new Date((E[i].date+9*3600)*1000).toISOString().slice(0,10).replaceAll('-','.'):''}
const regions={rl:'로도스 아일랜드',ur:'우르수스',la:'라테라노',kj:'쉐라그',si:'시라쿠사',near:'카시미어',su:'염',rh:'라인 랩',sea:'에기르',le:'라이타니엔',ta:'타라',st:'여름',ts:'테라',main:'메인 스토리'}
for(const [g,line] of Object.entries(storyIndex.lines)){
 linesOfStory[g]=[line.code,line.name,regions[g]]
 labels[g]=regions[g]
 routes[g]=line.items.map(key=>eventIndex.get(key)).filter(i=>i!=null)
 for(const i of routes[g])E[i].group=g
}
// A relationship is sometimes only recorded by the other storyline.
const storyPairs=new Map()
for(const line of Object.values(storyIndex.lines))for(const [key,other,kind] of line.links){
 const pair=(kind==='선행'?[other,key]:[key,other]).map(x=>eventIndex.get(x))
 if(pair.every(Number.isInteger))storyPairs.set(pair.join('/'),pair)
}
function storyNeighbors(i){
 return [...storyPairs.values()].filter(pair=>pair.includes(i)).map(([a,b])=>({id:a===i?b:a,before:b===i})).sort((a,b)=>b.before-a.before)
}
function flowName(i){
 const e=E[i]
 return e.kind==='main'?'EP. '+e.key.slice(5):labels[e.group]||labels[e.kind]
}
function flowChip(i,before){
 const direction=before?'선행':'후속'
 return `<a class="arcChip" href="#event/${i}">${preview(i)}<span><small>${direction} · ${esc(flowName(i))}</small><strong>${esc(titles[i])}</strong></span>${icon('chevron-right')}</a>`
}
function branchLinks(i){
 const neighbors=storyNeighbors(i)
 if(!neighbors.length)return ''
 const group=before=>neighbors.filter(x=>x.before===before).map(x=>flowChip(x.id,before)).join('')
 const prev=group(true),next=group(false)
 return `<div role="navigation" aria-label="연결 스토리" class="arcChain">${prev?'<div>'+prev+'</div>'+icon('arrow-right'):''}<div class="arcHere">${preview(i)}<span><small>현재 · ${esc(flowName(i))}</small><strong>${esc(titles[i])}</strong></span></div>${next?icon('arrow-right')+'<div>'+next+'</div>':''}</div>`
}
let progressView=false
let flowView=true
const lastNode=new Map()
function flowStep(i){
 const e=E[i],ss=list(i),done=count(i)===ss.length
 const target=ss.find(s=>s.id===st.last&&!st.done[s.id])||ss.find(s=>s.id in st.pos&&!st.done[s.id])||ss.find(s=>!st.done[s.id])||ss[0]
 const action=done?'다시 읽기':target.id in st.pos?'이어 읽기':'읽기 시작'
 const sign=e.kind==='main'?'EP. '+e.key.slice(5):labels[e.kind]
 const cross=storyNeighbors(i)
 return `<li class="arcStep" data-node="${i}">
 <div class="arcJoint" aria-hidden="true"><i></i>${icon('chevron-right')}</div>
 <div class="arcCard">
 <a class="arcOpen" href="#event/${i}" aria-label="${eTitle(i)} 목차 열기">
 <span class="arcPoster${e.kind==='main'?' arcSquare':''}" >${preview(i)}${done?'<span class="arcDone">'+icon('check')+'완독</span>':''}</span>
 <span class="arcCopy"><small>${sign}</small><strong>${esc(e.title)}</strong></span>
 </a>
 <a class="arcPlay" href="#read/${target.num}" aria-label="${eTitle(i)} ${action}">${icon('play')}${action}</a></div>
 ${cross.length?'<div class="arcSpurs">'+cross.map(x=>'<div class="arcBranch">'+flowChip(x.id,x.before)+'</div>').join('')+'</div>':''}</li>`
}
function arcGraph(g){
 const ids=routes[g].filter(i=>E[i].kind!=='record')
 const [code,title,region]=linesOfStory[g]
 const menu=ids.map(i=>`<option value="${i}">${eTitle(i)}${storyNeighbors(i).length?"　↗":""}</option>`).join('')
 const cross=ids.some(i=>storyNeighbors(i).length)
 return `<section class="arcMap" aria-label="${esc(title)} 서사 흐름도">
 <div class="arcTop"><div class="arcTitle">${pic('storyline_'+code)}<div><small>${esc(region)}</small><h1>${esc(title)}</h1></div></div>
 <div class="arcJump"><select aria-label="에피소드 바로 가기" onchange="jumpArc(Number(this.value),true)"><option value="" disabled selected>에피소드 이동</option>${menu}</select>
 <button type="button" aria-label="이전 에피소드" onclick="moveArc(-1)">${icon('arrow-left')}</button><button type="button" aria-label="다음 에피소드" onclick="moveArc(1)">${icon('arrow-right')}</button></div></div>
 <div class="arcField"><div class="arcKey"><span>서사 순서</span>${cross?'<span>연결 스토리</span>':''}</div>
 <ol class="arcTrack" aria-label="서사 순서" data-scroll-region>${ids.map(flowStep).join('')}</ol></div></section>`
}
function updateArcNav(){
 const row=$('.arcTrack')
 if(!row)return
 const [left,right]=document.querySelectorAll('.arcJump button')
 const wide=getComputedStyle(row).display==='flex'
 const box=row.getBoundingClientRect()
 for(const step of row.children){
  const pos=step.getBoundingClientRect()
  step.classList.toggle('offTrack',wide&&(pos.right<=box.left+2||pos.left>=box.right-2)&&!step.contains(document.activeElement))
 }
 left.disabled=row.scrollLeft<2
 right.disabled=row.scrollLeft+row.clientWidth>=row.scrollWidth-2
}
function jumpArc(i,focus=false){
 const row=$('.arcTrack'),step=row?.querySelector('[data-node="'+i+'"]')
 if(!step)return
 const motion=matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'
 if(getComputedStyle(row).display==='flex'){
  row.scrollTo({left:step.offsetLeft-(row.clientWidth-step.offsetWidth)/2,behavior:focus?motion:'instant'})
 }else if(focus)step.scrollIntoView({block:'center',behavior:motion})
 if(focus){
  step.querySelector('a').focus({preventScroll:true})
  lastNode.set(libraryGroup,i)
  $('.arcJump select').selectedIndex=0
 }
 updateArcNav()
}
function moveArc(dir){
 const row=$('.arcTrack')
 row.scrollBy({left:dir*row.firstElementChild.offsetWidth,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
}
function bindArc(g){
 const row=$('.arcTrack')
 if(!row)return
 row.onscroll=updateArcNav
 row.addEventListener('focusin',updateArcNav)
 row.onclick=e=>{
  const step=e.target.closest('[data-node]')
  if(step)lastNode.set(g,Number(step.dataset.node))
 }
 row.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
  const step=e.target.closest('[data-node]')
  if(!step)return
  e.preventDefault()
  const next=e.key==='Home'?row.firstElementChild:e.key==='End'?row.lastElementChild:e.key==='ArrowLeft'?step.previousElementSibling:step.nextElementSibling
  if(next)jumpArc(Number(next.dataset.node),true)
 }
 const saved=lastNode.get(g)??routes[g].find(i=>list(i).some(s=>s.id===st.last&&!st.done[s.id]))
 if(saved!=null)jumpArc(saved)
 updateArcNav()
}
window.addEventListener('resize',updateArcNav)

function eventCard(i){
 const e=E[i],im=thumb(i),size=list(i).length,read=count(i),poster=e.kind==='main'
 const art=eventBanner(i)?`<img class="visual eventBanner" loading="lazy" decoding="async" src="${esc(im)}.webp" alt="">`
  :im?pic(im,'visual'):'<span class="eventCode">'+esc(list(i)[0].code.split('-')[0])+'</span>'
 return `<a class="tile ${poster?'poster':''}" href="#event/${i}" aria-label="${eTitle(i)}"><div class="coverArt">${art}</div><div class="caption"><h3>${eTitle(i)}</h3>${read?`<footer>${read===size?'✓ 완독':'읽는 중'}</footer><meter value="${read}" max="${size}"></meter>`:''}</div></a>`
}
function scrollLines(dir){
 const menu=$('.lineMenu')
 menu.scrollBy(0,dir*(menu.clientHeight-62))
}
function lineMenu(time=false){
 return '<div class="lineRail"><div class="railTop">서사 목록'+btn('scrollLines(-1)',icon('chevron-down'),'','앞 서사')+btn('scrollLines(1)',icon('chevron-down'),'','다음 서사')+'</div><div class="lineMenu"  data-scroll-region tabindex="0" aria-label="서사 목록">'+Object.entries(linesOfStory).map(([key,[code,title,region]])=>`<button data-line="${key}" onclick="${time?'go(\'time/'+key+'\')':"switchGroup('"+key+"')"}">${pic('storyline_'+code)}<span><small>${key==='main'?'MAIN STORY':'STORY LINE　/　'+code.toUpperCase()} 　${region}</small>${title}</span></button>`).join('')+'</div></div>'
}
function viewMode(n){
 progressView=!!n
 document.querySelectorAll('.modes button').forEach((el,i)=>{el.classList.toggle('on',n===i);el.setAttribute('aria-pressed',String(n===i))})
 showLibrary(0)
}
function progressBoard(){
 return Object.entries(linesOfStory).map(([k,[code,t,r]])=>{
 let group=routes[k]
 return '<section class="track">'+link('library/'+k,pic('storyline_'+code)+'<div><small>'+r+'</small><h2>'+t+'</h2></div>')+'<div class="tiles">'+group.map(i=>eventCard(i)).join('')+'</div></section>'
 }).join('')
}
function libraryMenu(){
 const routeChoice=(g,html)=>`<button data-line="${g}" onclick="switchGroup('${g}')">${html}</button>`
 const stories=Object.entries(linesOfStory).map(([g,[code,title,r]])=>routeChoice(g,`${pic('storyline_'+code)}<span><small>${r}</small>${title}</span>`)).join('')
 const types=['event','mini','record','is','ra','extra','guide'].map(g=>routeChoice(g,labels[g])).join('')
 const section=(label,items)=>`<details name="arcSections" ${label==='서사별'?'open':''}><summary>${label}${label==='유형별'?'<small>사이드 · 미니 · 레코드</small>':''}${icon('chevron-down')}</summary><div class="arcOptions" data-scroll-region>${items}</div></details>`
 return `<div role="navigation" class="arcMenu" data-scroll-region aria-label="스토리 탐색">
 ${routeChoice('all',icon('library')+'전체 스토리')}
 ${section('서사별',stories)}${section('유형별',types)}
 ${routeChoice('later',icon('bookmark')+'읽을 목록')}${link('cinema',icon('play')+'스토리 영상')}</div>`
}
function libraryTabs(){
 return `<div class="arcTools">
 <input type="search" id="libq" aria-label="전체 이야기 검색" placeholder="이벤트, 스테이지, 에피소드 검색" oninput="showLibrary(0)">
 <div class="arcModes"><button onclick="changeFlow(true)">${icon('network')}흐름도</button><button onclick="changeFlow(false)">${icon('library')}목록</button></div>
 <select id="sort" aria-label="정렬" onchange="showLibrary(0)"><option>최신 공개순</option><option>오래된 순</option><option>이름순</option><option>짧은 순</option><option>서사 순서</option></select><label><input id="unread" type="checkbox" onchange="showLibrary(0)"> 미독만</label></div>
 <div id="lineFeature"></div><div id="listings"></div>`
}
function changeFlow(show){
 flowView=show
 showLibrary()
}
function switchGroup(g){
 if(route==='library'&&location.hash==='#library'&&!$('.library').dataset.ready)g='main'
 if(route==='library'&&location.hash!=='#library/'+g)history.replaceState(null,'','#library/'+g)
 const root=$('.library'),same=root.dataset.line===g
 const drawer=$('.lineDrawer'),mobile=!wideShelf.matches
 if(mobile&&drawer.open){drawer.open=false;drawer.querySelector('summary').focus({preventScroll:true})}
 libraryGroup=g
 if(!same||progressView){
  $('#sort').options[4].hidden=!routes[g]
  $('#sort').selectedIndex=routes[g]?4:0
  $('#unread').checked=false
  flowView=true
 }
 $('#libq').value=''
 for(const button of root.querySelectorAll('button[data-line]')){
  const active=button.dataset.line===g
  button.classList.toggle('on',active)
  button.setAttribute('aria-pressed',String(active))
  if(active&&button.closest('.arcOptions'))button.closest('details').open=true
 }
 root.dataset.line=g
 drawer.querySelector('summary span').textContent=linesOfStory[g]?.[1]||labels[g]
 if(!same&&root.dataset.ready)window.scrollTo(0,0)
 root.dataset.ready='1'
 const bg=storyIndex.lines[g]?.background
 if(bg)root.style.setProperty('--backdrop','url('+bg+'.webp)')
 else root.style.removeProperty('--backdrop')
 viewMode(0)
 centerLine()
}
function centerLine(){
 const menu=$('.arcMenu')||$('.lineMenu')
 if(!menu)return
 const current=menu.querySelector('.on')
 if(!current)return
 const panel=current.closest('.arcOptions')||menu
 if(panel.scrollWidth>panel.clientWidth)panel.scrollLeft+=current.getBoundingClientRect().left-panel.getBoundingClientRect().left-(panel.clientWidth-current.offsetWidth)/2
 if(panel.scrollHeight>panel.clientHeight){
  const y=current.getBoundingClientRect().top-panel.getBoundingClientRect().top
  if(y<0||y+current.offsetHeight>panel.clientHeight)panel.scrollTop+=y-(panel.clientHeight-current.offsetHeight)/2
 }
}
function showLibrary(page=0){
 const q=$('#libq').value.trim().toLowerCase(),g=libraryGroup,path=!q&&routes[g]
 const graph=!!path&&flowView,sort=$('#sort')
 const root=$('.library'),hero=$('#lineFeature'),output=$('#listings')
 root.classList.toggle('progressView',progressView)
 $('.arcTools').hidden=progressView
 $('.arcModes').hidden=!path
 $('.arcModes button').setAttribute('aria-pressed',String(graph))
 $('.arcModes button:last-child').setAttribute('aria-pressed',String(!graph))
 sort.hidden=$('#unread').parentElement.hidden=graph
 sort.options[4].hidden=!path
 if(!path&&sort.selectedIndex===4)sort.selectedIndex=0
 if(path&&root.dataset.searching==='true')sort.selectedIndex=4
 root.dataset.searching=String(!!q)
 hero.replaceChildren()
 if(progressView){output.innerHTML=progressBoard();return}
 const card=e=>!thumb(e.i)&&e.kind!=='record'?plainArchive(e):e.kind==='record'?link('event/'+e.i,(e.owner!=null?face(e.owner):icon('book-open'))+'<div><small>'+esc(names[e.owner]||'개인 레코드')+'</small><h3>'+esc(e.title)+'</h3></div>','recCard'):eventCard(e.i)
 const records=path?E.filter(e=>e.group===g&&e.kind==='record'&&(graph||!$('#unread').checked||count(e.i)<list(e.i).length)):[]
 const related=records.length?head('RECORDS','관련 개인 기록')+'<div class="tiles">'+records.map(card).join('')+'</div>':''
 if(graph){
  hero.innerHTML=arcGraph(g)
  output.innerHTML=related
  bindArc(g)
  return
 }
 let items=E.filter(e=>(q?([e.title,codes[e.i],e.key,...list(e.i).map(s=>s.title+' '+s.code)].join(' ').toLowerCase().includes(q)):path?path.includes(e.i)&&e.kind!=='record':g==='all'||g===e.kind||g==='later'&&st.later.includes(e.key))&&(!$('#unread').checked||count(e.i)<list(e.i).length))
 const order=sort.selectedIndex
 if(order===4&&path)items.sort((a,b)=>path.indexOf(a.i)-path.indexOf(b.i))
 else if(order===0)items.sort(byRelease)
 else items.sort((a,b)=>order===1?((a.date>0?a.date:Infinity)-(b.date>0?b.date:Infinity)||a.i-b.i):order===2?a.title.localeCompare(b.title,'ko'):list(a.i).length-list(b.i).length)
 const pageSize=path?Math.max(12,path.length):12,view=items.slice(page*pageSize,page*pageSize+pageSize)
 const title=q?'전체 검색 결과':path?linesOfStory[g][1]:g==='all'?'전체 스토리':labels[g]
 output.innerHTML=head('',title).replaceAll('h2>','h1>')+(view.length?'<div class="tiles">'+view.map(card).join('')+'</div>':g==='later'?'읽을 목록이 비어 있습니다.':'조건에 맞는 기록이 없습니다.')+paginate(page,Math.ceil(items.length/pageSize),'libFlip')+related
}
function libFlip(n){showLibrary(n);$('.arcTools').scrollIntoView({block:'center'})}

const wideShelf=matchMedia('(min-width:1120px)')
wideShelf.addEventListener('change',()=>{const rail=$('.lineDrawer');if(rail)rail.open=wideShelf.matches})
function home(){
 let s=S.find(x=>x.id===st.last)
 return `<div class="library catalogue"><div class="wrap"><details class="lineDrawer" ${wideShelf.matches?"open":""} ontoggle="if(this.open)centerLine()"><summary>${icon('book-open')}<span>서사 목록</span>${icon('chevron-down')}</summary>${libraryMenu()}</details><div class="hubTop"><span class="hubLabel">스토리</span><div class="modes">${btn('viewMode(0)','탐색','on')}${btn('viewMode(1)','진행 상황')}</div>${s?link('read/'+s.num,icon('play')+'이어 읽기　'+s.code+' · '+esc(s.title),'last'):''}</div><div class="board"><section>${libraryTabs()}</section></div></div></div>`
}
function later(i){let k=E[i].key;st.later=st.later.includes(k)?st.later.filter(v=>v!==k):[k,...st.later];save();render()}
function eventPage(i){
 let e=E[i],route=routes[e.group]||[],n=route.indexOf(i),prev=n>0?route[n-1]:null,next=n>=0?route[n+1]:null
 let related=branchLinks(i)+moreArchives(i)
 let active=list(i).find(s=>s.id===st.last)||list(i).find(s=>!st.done[s.id])||list(i)[0]
 let people=cast.filter(j=>list(i).some(s=>s.speakers.has(j)))
 const record=e.kind==='record', crest=record&&dossier[DB.people[e.owner]]?.[0]
 const visual=covers[i]?`<button type="button" class="coverArt" onclick="openBox(pic(covers[${i}],'full'))" aria-label="${esc(record?names[e.owner]:e.title)} 원화 확대">
   ${crest?pic('logo_'+crest,'coverCrest'):''}<img class="coverImage" fetchpriority="high" alt="" src="${covers[i]}.webp">
 </button>`:''
 return link('library/'+e.group,icon('arrow-left')+' '+labels[e.group],'back')+related+`<div class="banner storyCover${record?' soloCover':''}"><div class="coverInfo"><small>${labels[e.kind]}　${dateOf(i)}</small><h1>${eTitle(i)}</h1>${record?link("person/"+e.owner,esc(names[e.owner])+" ↗","coverName"):""}${storyIndex.art[e.key]?.[2]?'<p class="synopsis">'+esc(storyIndex.art[e.key][2])+'</p>':''}<div class="coverActions">${link('read/'+idx(active),icon('play')+(active.id in st.pos?'이어 읽기':'읽기 시작'),'primary')} ${btn('later('+i+')',st.later.includes(e.key)?'목록에서 제외':'＋ 읽을 목록','ghost')} ${hasArt(i)?link('gallery/'+i,'갤러리','ghost'):''} ${!['main','mini','event'].includes(e.kind)?'':link('time/world/'+i,'사건 연표','ghost')}</div></div>${visual}</div><div class="trail">${prev!=null?link('event/'+prev,'← '+titles[prev]):''}${next!=null?link('event/'+next,titles[next]+' →'):''}</div>`+
 (people.length?'<details><summary>등장인물</summary><div class="members">'+people.map(j=>link('person/'+j,face(j)+names[j])).join('')+'</div></details>':'')+episodeIndex(i)
}
function choosePerson(i,path){
 openBox(head('INDEX','인물 찾기')+`<input type="search" placeholder="오퍼레이터명, 본명, 별칭 검색" id="personQ" aria-label="인물 찾기"><div class="switches">${['전체','오퍼레이터','NPC','즐겨찾기'].map((t,n)=>btn('drawPeople('+n+')',t)).join('')}</div><select id="campFilter" aria-label="진영 선택" onchange="drawPeople()"><option value="">전체 진영</option>${Object.entries(camps).map(([id,t])=>`<option value="${id}">${t}</option>`).join('')}</select><div id="options" data-scroll-region></div>`)
 let filter=0
 window.drawPeople=(n=filter)=>{filter=n;let q=$('#personQ').value.trim().toLowerCase();const graph=path==='rel'
 const pool=graph?[...new Set(cast.map(identity))]:cast
 let results=pool.filter(j=>(!$('#campFilter').value||DB.cast[j].camps?.includes($('#campFilter').value))&&(matchesPerson(j,q,graph)||DB.people[j].toLowerCase().includes(q))&&(!n||(n===1?!DB.cast[j].npc:n===2?DB.cast[j].npc:graph?st.fav.some(v=>identity(v)===j):st.fav.includes(j)))).sort((a,b)=>names[a].localeCompare(names[b],'ko'))
 dlg.querySelectorAll('.switches button').forEach((b,j)=>b.classList.toggle('on',n===j))
 $('#options').scrollTop=0
 $('#options').innerHTML=results.map(j=>btn("dlg.close();go('"+path+'/'+j+"')",face(j)+names[j],i===j?'on':'')).join('')||'<p>일치하는 인물이 없습니다.</p>'}
 $('#personQ').oninput=()=>drawPeople();drawPeople();$('#personQ').focus()
}
function selectPerson(i,path='person'){
 return '<div class="selector">'+btn("choosePerson("+i+",'"+path+"')",face(i)+names[i]+icon('chevron-down'),'choose','인물 변경')+link('find',icon('search')+' 검색')+'</div>'
}
function personStories(i,page=0,q=''){
 const include=!!$('#includeMentions')?.checked
 const data=E.filter(e=>(e.title+' '+e.key).toLowerCase().includes(q.toLowerCase())).sort(byRelease).map(e=>[e,list(e.i).filter(s=>{return s.byActor.has(identity(i))||include&&hits(s,i).mentions.length})]).filter(x=>x[1].length)
 return head('','등장 스토리')+data.slice(page*8,page*8+8).map(([e,ss])=>`<details class="indexGroup"><summary>${preview(e.i)}<span>${eTitle(e.i)}</span>${icon('chevron-down')}</summary>${link('event/'+e.i,'이야기 전체 보기 ↗','back')}${ss.map(s=>appearance(s,i,include)).join('')}</details>`).join('')+paginate(page,Math.ceil(data.length/8),'moreStories')+(!data.length?'공개된 기록이 없습니다.':'')
}
function moreStories(n){$('#personList').innerHTML=personStories(a,n,$('#storyQ').value);$('#storyQ').scrollIntoView()}
function promotion(n){st.form=n;save();history.replaceState(null,'','#person/16/'+(b||0));render()}
function formSwitch(){return '<div class="switches">'+['캐스터','가드','메딕'].map((t,j)=>btn('promotion('+j+')',t,j===st.form?'on':'')).join('')+'</div>'}
function artTile([k,title]){
 const live=liveKeys.has(k.toLowerCase())
 return btn((live?"motion('":"zoomArt('")+k+"')",pic(k)+(live?'<span class="playBadge">▶ LIVE</span>':'')+'<span>'+esc(title)+'</span>',live?'motion':'')
}
const amiyaKeys=['char_002_amiya_sale_21','char_1001_amiya2_sale_16','char_1037_amiya3_sale_13']
function amiyaArt(){
 const looks=st.form?[[DB.forms[st.form]+'_2','프로모션 일러스트'],[amiyaKeys[st.form],st.form===1?'천만 개의 우주 속에서':'우주에 울리는 독주']]:[['char_002_amiya_1','정예화 이전'],['char_002_amiya_1plus','1차 정예화'],['char_002_amiya_2','2차 정예화'],...DB.cast[16].skins]
 return head('ILLUSTRATIONS','일러스트')+'<div class="looks">'+looks.map(artTile).join('')+'</div>'
}
function jsFile(src){return new Promise((ok,fail)=>{let s=document.createElement('script');s.src=src;s.onload=()=>{s.remove();ok()};s.onerror=()=>{s.remove();fail(Error(src))};document.head.append(s)})}
function stillSkin(skin){
 const el=$('#motion'),canvas=el.querySelector('canvas')
 if(!canvas)return
 if(!el.querySelector('img'))el.insertAdjacentHTML('beforeend',pic(skin,'full'))
 const still=!canvas.hidden,pause=$('.pause')
 pause.disabled=false
 if(pause.textContent===(still?'정지 화면':'재생'))pause.click()
 canvas.hidden=still
 el.querySelector('img').style.display=still?'block':'none'
 pause.disabled=still
 $('.still').textContent=still?'모션 보기':'원화 보기'
}
let playerReady
async function motion(id){
 const skin=typeof id==='number'?amiyaKeys[id-1]:id,key=skin.toLowerCase()
 if(!liveKeys.has(key))return zoomArt(skin)
 openBox('<div id="motion">스킨을 불러오는 중…</div><div class="motionControls">'+btn('','정지 화면','pause')+pinButton(skin)+btn("stillSkin('"+skin+"')",'원화 보기','still')+'</div>')
 const box=$('#motion')
 try{
  playerReady??=jsFile('player.js?v=11')
  await Promise.all([playerReady,jsFile('motions/'+key+'.js')])
  if(dlg.open&&box.isConnected)await playSkin(box,key)
 }catch(e){
  box.innerHTML=pic(skin,'full')+'<p>모션을 불러오지 못했습니다. 정지 화면을 표시합니다.</p>'
  dlg.querySelector('.pause')?.remove()
  dlg.querySelector('.still')?.remove()
  console.error(e)
 }finally{delete skinAssets[key]}
}

document.addEventListener('click',e=>{
 const d=!wideShelf.matches&&$('.lineDrawer[open]')
 if(d&&!d.contains(e.target))d.open=false
})
document.addEventListener('keydown',e=>{
 const d=!wideShelf.matches&&$('.lineDrawer[open]')
 if(e.key==='Escape'&&d){e.stopPropagation();d.open=false;d.querySelector('summary').focus()}
})
