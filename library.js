const E=DB.events,near=[0,1,2,3],sea=[7,8,9,10,11]
const chapters=E.map(()=>[]),speakerIds=new Map()
cast.forEach(i=>alias[i].forEach(n=>{if(!speakerIds.has(n))speakerIds.set(n,identity(i))}))
const labels={sea:'에기르',near:'카시미어',main:'메인 스토리',event:'사이드 스토리',mini:'미니 이벤트',record:'개인 레코드',is:'통합전략',ra:'생존연산',extra:'이벤트 부록',guide:'작전 안내',all:'전체',later:'읽을 목록'}
const codes=['MARIA NEARL','PINUS SYLVESTRIS','NEAR LIGHT','AN OBSCURE WANDERER','','','','GRANI AND THE KNIGHTS’ TREASURE','UNDER TIDES','STULTIFERA NAVIS','PATH OF LIFE','EXODUS FROM THE PALE SEA']
function thumb(i){
 const e=E[i]
 return e.kind==='record'?(e.owner==null?'':'face_'+DB.people[e.owner]):storyIndex.art[e.key]?.[0]||storyIndex.art[E[e.parent]?.key]?.[0]||e.illustration||e.cover||''
}
function preview(i){
 const key=thumb(i)
 return key?pic(key,E[i].kind==='record'?'fileFace':''):icon('book-open')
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
// Normalize the direction once. Some links are listed from both storylines.
const storyPairs=new Map(),pairsByLine={}
for(const [g,line] of Object.entries(storyIndex.lines)){
 pairsByLine[g]=[]
 for(const [key,other,kind] of line.links){
  const pair=(kind==='선행'?[other,key]:[key,other]).map(x=>eventIndex.get(x))
  if(!pair.every(Number.isInteger))continue
  storyPairs.set(pair.join('/'),pair)
  pairsByLine[g].push({origin:eventIndex.get(key),pair})
 }
}
function branchLinks(current=null,selected){
 const pairs=current===null
  ?pairsByLine[libraryGroup].filter(x=>selected.has(x.origin)).map(x=>x.pair)
  :[...storyPairs.values()].filter(pair=>pair.includes(current))
 if(!pairs.length)return ''
 const end=(k,side)=>{
  const active=k===current
  const name=active?'현재 스토리':side?'후속':'선행'
  const text=preview(k)+'<span><small>'+name+'</small><b>'+eTitle(k)+'</b></span>'
  return active?'<div class="storyEnd here" aria-current="page">'+text+'</div>':link('event/'+k,text,'storyEnd')
 }
 return `<section class="storyPairs"><div class="pairTitle">연결 스토리${pairs.length>4?'<button aria-expanded="false" onclick="expandPairs(this)">전체 보기 ＋</button>':''}</div><div class="pairGrid">${pairs.map(([a,b])=>'<div class="storyPair">'+end(a,0)+icon('arrow-right')+end(b,1)+'</div>').join('')}</div></section>`
}
function expandPairs(el){
 const more=el.closest('.storyPairs').classList.toggle('expanded')
 el.setAttribute('aria-expanded',String(more))
 el.textContent=more?'접기 −':'전체 보기 ＋'
}
let progressView=false
function eventCard(i,n){
 let e=E[i],im=thumb(i),size=list(i).length,read=count(i),logo=im.replace(/^kv_/,'title_')
 let poster=e.kind==='main',brand=emblems.has(logo)&&!poster
 let art=im?pic(im,'visual')+(brand?pic(logo,'titleArt'):''):'<span class="eventCode">'+esc(list(i)[0].code.split('-')[0])+'</span>'
 return `<a class="tile ${poster?'poster':''}" href="#event/${i}" aria-label="${eTitle(i)}"><div class="coverArt">${art}</div>${n==null?'':'<b>'+String(n+1).padStart(2,'0')+'</b>'}<div class="caption"><h3>${eTitle(i)}</h3>${read?`<footer>${read===size?'✓ 완독':'읽는 중'}</footer><meter value="${read}" max="${size}"></meter>`:''}</div></a>`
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
 document.querySelectorAll('.modes button').forEach((el,i)=>el.classList.toggle('on',n===i))
 showLibrary(0)
}
function progressBoard(){
 return Object.entries(linesOfStory).map(([k,[code,t,r]])=>{
 let group=routes[k]
 return '<section class="track">'+link('library/'+k,pic('storyline_'+code)+'<div><small>'+r+'</small><h2>'+t+'</h2></div>')+'<div class="tiles">'+group.map((i,n)=>eventCard(i,n)).join('')+'</div></section>'
 }).join('')
}
function libraryTabs(){
 const groups=['all',...Object.keys(labels).filter(g=>!linesOfStory[g]&&g!=='all')]
 return `<div class="compactGroups"><select aria-label="스토리 분류" onchange="switchGroup(this.value)"><option disabled value="">서사별 보기</option>${groups.map(g=>`<option value="${g}">${labels[g]}</option>`).join('')}</select>${link('cinema',icon('play')+'영상','filmLink')}</div><div class="filters">${groups.map(g=>`<button data-line="${g}" onclick="switchGroup('${g}')">${labels[g]}</button>`).join('')}${link('cinema',icon('play')+'영상','filmLink')}</div><div class="filterBar"><input type="search" id="libq" aria-label="전체 이야기 검색" placeholder="이벤트, 스테이지, 에피소드 검색" oninput="showLibrary(0)"><select id="sort" aria-label="정렬" onchange="showLibrary(0)"><option>최신 공개순</option><option>오래된 순</option><option>이름순</option><option>짧은 순</option><option>서사 순서</option></select><label><input id="unread" type="checkbox" onchange="showLibrary(0)"> 미독만</label></div><div id="lineFeature"></div><div id="listings"></div>`
}
function switchGroup(g){
 if(route==='library'&&location.hash!=='#library/'+g)history.replaceState(null,'','#library/'+g)
 const root=$('.library'),same=root.dataset.line===g
 if(!wideShelf.matches&&$('.lineDrawer'))$('.lineDrawer').open=false
 libraryGroup=g
 if(!same){$('#libq').value='';$('#sort').options[4].hidden=!routes[g];$('#sort').selectedIndex=0;$('#unread').checked=false}
 for(const b of root.querySelectorAll('button[data-line]')){
  const active=b.dataset.line===g
  b.classList.toggle('on',active)
  b.setAttribute('aria-pressed',String(active))
 }
 root.dataset.line=g
 $('.compactGroups select').value=routes[g]?'':g
 const title=$('.lineDrawer summary span')
 title.textContent=linesOfStory[g]?.[1]||'서사 목록'
 if(!same&&root.dataset.ready)window.scrollTo(0,0)
 root.dataset.ready='1'
 const bg=storyIndex.lines[g]?.background
 if(bg)root.style.setProperty('--backdrop','url('+bg+'.webp)')
 else root.style.removeProperty('--backdrop')
 viewMode(0)
 centerLine()
}
function centerLine(){
 const menu=$('.lineMenu'),current=menu.querySelector('.on')
 if(current&&menu.scrollWidth>menu.clientWidth)menu.scrollLeft+=current.getBoundingClientRect().left-menu.getBoundingClientRect().left-(menu.clientWidth-current.offsetWidth)/2
 if(current&&menu.scrollHeight>menu.clientHeight){
  const y=current.getBoundingClientRect().top-menu.getBoundingClientRect().top
  if(y<0||y+current.offsetHeight>menu.clientHeight)menu.scrollTop+=y-Math.floor(menu.clientHeight/current.offsetHeight/2)*current.offsetHeight-8
 }
}

function alignStrip(el,focus=false){
 const b=el.querySelector('[aria-pressed=true]')
 if(!b)return
 const row=b.parentNode
 row.scrollLeft+=b.getBoundingClientRect().left-row.getBoundingClientRect().left-(row.clientWidth-b.clientWidth)/2
 if(focus)b.focus({preventScroll:true})
}
function pickStory(i){
 const el=$('#lineFeature')
 const button=el.querySelector('[data-choice="'+i+'"]')
 if(!button||button.getAttribute('aria-pressed')==='true')return
 el.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false')
 button.setAttribute('aria-pressed','true')
 updateHero(el,libraryGroup,i)
 alignStrip(el,true)
}
function updateHero(el,group,i){
 const previous=el.querySelector('.heroMedia img.ready')||el.querySelector('.heroMedia img.held')
 const html=lineHero(group,i)
 if(i==null)el.innerHTML=html
 else el.querySelector('.lineHero').outerHTML=html
 TerminalUI.illustration(el,previous)
}
function lineHero(group,selected){
 const [code,title,region]=linesOfStory[group]
 const entries=routes[group].filter(i=>E[i].kind!=='record')
 const stories=entries.flatMap(list),last=stories.find(s=>s.id===st.last)
 const next=last&&!st.done[last.id]?last:stories.find(s=>s.id in st.pos&&!st.done[s.id])||stories.find(s=>!st.done[s.id])||stories[0]
 if(!next)return ''
 const key=selected??next.e,idx=entries.indexOf(key),e=E[key]
 const target=key===next.e?next:list(key).find(s=>!st.done[s.id])||list(key)[0]
 const img=covers[key]||storyIndex.lines[group].background
 const num=n=>String(n+1).padStart(2,'0')
 const subtitle=['가문의 이름을 지키기 위해 마리아가 기사 경기장에 선다.','소나와 감염자 기사들이 피누스 실베스트리스의 깃발 아래 모인다.','빛의 기사가 돌아온 대기사령. 특별 토너먼트의 막이 오른다.','석양 아래, 무에나가 오래된 흔적을 따라 길을 나선다.'][key]||storyIndex.art[e.key]?.[2]?.trim().split(/\n|(?<=[.!?])\s/)[0]
 const choices=selected!=null?null:entries.map((i,j)=>`<button data-choice="${i}" onclick="pickStory(${i})" aria-pressed="${key===i}"><small>${num(j)}</small><span>${eTitle(i)}</span></button>`).join('')
 return `<section class="lineHero"><div class="heroMedia" aria-hidden="true"><img src="${img}.webp" alt="" fetchpriority="high"></div>
 <div class="lineCaption">
 <div class="lineId"><span>${num(idx)} / ${String(entries.length).padStart(2,"0")}</span>${pic('storyline_'+code)}<b>${esc(region)}　·　${esc(title)}</b></div>
 <h1>${eTitle(key)}</h1>
 <div class="lineStats">${labels[e.kind]}${dateOf(key)?'　·　'+dateOf(key):''}</div>
 ${subtitle&&subtitle.length<=74?'<p>'+esc(subtitle)+'</p>':''}
 <div class="lineActions">${link('read/'+target.num,icon('play')+(st.done[target.id]?'다시 읽기':target.id in st.pos?'이어 읽기':'읽기 시작'),'primary')}${link('event/'+key,'목차 열기'+icon('chevron-right'),'quickRead')}</div></div></section>
 ${choices&&entries.length>1?'<div class="storyStrip" role="group" aria-label="서사 순서" data-scroll-region>'+choices+'</div>':''}`
}
function showLibrary(page=0){


 $('.library').classList.toggle('progressView',progressView)
 if(progressView){$('#lineFeature').innerHTML='';$('#listings').innerHTML=progressBoard();return}
 let q=$('#libq').value.trim().toLowerCase(),g=libraryGroup
 const heroGroup=!q&&routes[g]?g:''
 const hero=$('#lineFeature')
 if(hero.dataset.group!==heroGroup||heroGroup&&!hero.childElementCount){
  hero.dataset.group=heroGroup
  if(heroGroup){updateHero(hero,g);alignStrip(hero)}
  else hero.replaceChildren()
 }
 let items=E.filter(e=>(q?([e.title,codes[e.i],e.key,...list(e.i).map(s=>s.title+' '+s.code)].join(' ').toLowerCase().includes(q)):g==='all'||e.group===g||g===e.kind||g==='later'&&st.later.includes(e.key))&&(!$('#unread').checked||count(e.i)<list(e.i).length))
 if(!q&&routes[g])items.sort((x,y)=>(routes[g].indexOf(x.i)+1||999)-(routes[g].indexOf(y.i)+1||999))
 let sort=$('#sort').selectedIndex
 if(sort===0||sort===4&&q)items.sort(byRelease)
 else if(sort!==4)items.sort((a,b)=>sort===1?((a.date>0?a.date:Infinity)-(b.date>0?b.date:Infinity)||a.i-b.i):sort===2?a.title.localeCompare(b.title,'ko'):list(a.i).length-list(b.i).length)
 let path=!q&&routes[g],records=items.filter(e=>e.kind==='record')
 if(path)items=items.filter(e=>e.kind!=='record')
 let pageSize=path?Math.max(12,path.length):12,view=items.slice(page*pageSize,page*pageSize+pageSize)
 const card=e=>!thumb(e.i)&&e.kind!=='record'?plainArchive(e):e.kind==='record'?link('event/'+e.i,(e.owner!=null?face(e.owner):icon('book-open'))+'<div><small>'+esc(names[e.owner]||'개인 레코드')+'</small><h3>'+esc(e.title)+'</h3></div>','recCard'):eventCard(e.i,path&&sort===4?path.indexOf(e.i):null)
 const related=path?branchLinks(null,new Set(view.map(e=>e.i))):''
 const listTitle=head('',q?'전체 검색 결과':path?$('#sort').selectedOptions[0].textContent:labels[g])
 $('#listings').innerHTML=(path?listTitle:listTitle.replaceAll('h2>','h1>'))+related+(view.length?'<div class="tiles">'+view.map(card).join('')+'</div>':g==='later'?'읽을 목록이 비어 있습니다.':'조건에 맞는 기록이 없습니다.')+paginate(page,Math.ceil(items.length/pageSize),'libFlip')+(path&&records.length?head('RECORDS','관련 개인 기록')+'<div class="tiles">'+records.map(card).join('')+'</div>':'')
}
function libFlip(n){showLibrary(n);$('.filters').scrollIntoView()}
const wideShelf=matchMedia('(min-width:1120px)')
wideShelf.addEventListener('change',()=>{const rail=$('.lineDrawer');if(rail)rail.open=wideShelf.matches})
function home(){
 let s=S.find(x=>x.id===st.last)
 return `<div class="library catalogue"><div class="wrap"><details class="lineDrawer" ${wideShelf.matches?"open":""} ontoggle="if(this.open)centerLine()"><summary>${icon('book-open')}<span>서사 목록</span>${icon('chevron-down')}</summary>${lineMenu()}</details><div class="hubTop"><span class="hubLabel">스토리</span><div class="modes">${btn('viewMode(0)','목록','on')}${btn('viewMode(1)','진행 상황')}</div>${s?link('read/'+s.num,icon('play')+'이어 읽기　'+s.code+' · '+esc(s.title),'last'):''}</div><div class="board"><section>${libraryTabs()}</section></div></div></div>`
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
 window.drawPeople=(n=filter)=>{filter=n;let q=$('#personQ').value.trim().toLowerCase();let results=cast.filter(j=>(!$('#campFilter').value||DB.cast[j].camps?.includes($('#campFilter').value))&&[...alias[j],...(DB.cast[j].scoped||[]),DB.cast[j].en||'',DB.people[j]].some(t=>t.toLowerCase().includes(q))&&(!n||(n===1?!DB.cast[j].npc:n===2?DB.cast[j].npc:st.fav.includes(j)))).sort((a,b)=>names[a].localeCompare(names[b],'ko'))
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
