const $=s=>document.querySelector(s), main=$('main'),dlg=$('dialog'),S=DB.stories.map((s,i)=>{
 const art=sceneCues.art[i]
 if(art){
  let key=''
  const frames=s.frames.slice()
  for(const [n,[from]] of Object.entries(sceneCues.pans[i]||{})){
   if(!Object.values(art).includes(from))frames.push([from,+n,true])
  }
  const lines=s.lines.map((r,n)=>{
   if(n in art){
    key=art[n]
    if(key)frames.push([key,n,true])
   }
   if(!key)return r
   const row=r.slice()
   row[2]=key;row[3]=true
   return row
  })
  s={...s,lines,frames:frames.sort((a,b)=>a[1]-b[1])}
 }
 // Format only confirmed nickname placeholders. Keep source rows intact for bookmarks and citations.
 if(!s.nicknameRows)return s
 const lines=s.lines.slice()
 for(const n of s.nicknameRows){
  const row=lines[n].slice()
  row[1]=row[1].replace(/박사\s*박사/g,'박사')
  lines[n]=row
 }
 return {...s,lines}
})
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const titles=[],covers=[]
const nav=[['','홈','house'],['library','스토리','book-open'],['person','인물 도감','users'],['rel','관계도','network'],['world','진영','library'],['time','연표','history'],['gallery','갤러리','images'],['shelf','내 서재','bookmark']]
const who=(n,s,j)=>s?.speaking&&Object.hasOwn(s.speaking,j)?s.speaking[j]:
 s?.localNames&&Object.hasOwn(s.localNames,n)?s.localNames[n]:speakerIds.get(n==='Thermal-EX'&&DB.events[s?.e]?.key==='sandbox_2'?'THRM-EX':n)
const art=(i,v=1)=>DB.cast[i].npc?(DB.cast[i].portrait||DB.people[i]):DB.people[i]+'_'+v,icon=n=>icons[n]||'',pic=(n,c='')=>`<img class="${c}" loading="${c==='cg'||c==='lazy'?'lazy':'eager'}" src="${n}.webp" alt="">`
const link=(url,t,c='')=>`<a class="${c}" href="#${url}">${t}</a>`
const btn=(doit,t,c='',label='')=>`<button class="${c}" onclick="${doit}" ${label?'aria-label="'+label+'" title="'+label+'"':''}>${t}</button>`
const head=(_,title)=>`<div class="heading"><h2>${title}</h2></div>`
function loadLibrary(raw){
 const data=JSON.parse(raw)
 if(!data||typeof data!=='object'||Array.isArray(data))throw Error('library')
 const prefs={pos:{},done:{},marks:{},fav:[],size:19,mode:0,theme:4,...data}
 for(const key of ['pos','done','marks','minutes','choices','portraits']){
  if(prefs[key]===undefined)continue
  if(!prefs[key]||typeof prefs[key]!=='object'||Array.isArray(prefs[key]))throw Error(key)
 }
 for(const key of ['fav','favoriteIds','later','history'])if(key in prefs&&!Array.isArray(prefs[key]))throw Error(key)
 if(![0,1,2].includes(prefs.form))prefs.form=0
 prefs.fav=prefs.fav.filter(i=>Number.isInteger(i)&&DB.cast[i])
 for(const [id,n]of Object.entries(prefs.pos))if(!Number.isInteger(n)||n<0)delete prefs.pos[id]
 for(const [id,k]of Object.entries(prefs.portraits||{})){
  const p=DB.cast[DB.people.indexOf(id)]
  if(DB.forms.includes(id)){
   if(typeof k!=='string'||!k.startsWith(id+'_')||!/^char_[a-z0-9_+-]+$/i.test(k))delete prefs.portraits[id]
   continue
  }
  if(!p)continue
  if(![id+'_1',id+'_2',id+'_3',...(p?.skins||[]).map(row=>row[0])].includes(k))delete prefs.portraits[id]
 }
 return prefs
}
const st=(()=>{
 const raw=localStorage.terra||'{}'
 try{return loadLibrary(raw)}
 catch{
  // Retain unreadable data so startup does not destroy the user's only backup.
  localStorage.setItem('terra-recovery-'+Date.now(),raw)
  return loadLibrary('{}')
 }
})()
delete st.protect
const save=()=>{st.favoriteIds=st.fav.map(i=>DB.people[i]).filter(Boolean);localStorage.terra=JSON.stringify(st)}, list=i=>chapters[i]||[], idx=s=>s.num
const count=i=>list(i).filter(s=>st.done[s.id]).length
const mark=(s,n)=>s.id+':'+n
let route,a,b,cur,line=0,query='',timer
function go(path){if(location.hash=='#'+path)render();else location.hash=path}
function openBox(t){dlg.innerHTML=btn('dlg.close()',icon('x'),'close','닫기')+t;dlg.showModal();}
delete st.quiet
delete st.forceMotion
function backup(){let a=document.createElement('a');a.download='terra.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(st)]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)}
async function restore(el){try{let raw=await el.files[0].text(),x=JSON.parse(raw);loadLibrary(raw);if(x.portraits)for(let k of Object.values(x.portraits))if(!/^char_[a-z0-9_+-]+$/i.test(k))throw Error();if(!x.pos||!x.marks||!x.done||!Array.isArray(x.fav))throw Error();if(confirm('현재 읽기 기록과 메모를 바꿀까요?')){localStorage.terra=JSON.stringify(x);location.reload()}}catch{alert('기록 파일을 확인해 주세요.')}}
const shellIcon=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
const dayIcon=shellIcon('M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0')
const nightIcon=shellIcon('M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z')
function navLinks(){
 return nav.map(([p,t,n])=>{
  const selected=route===p||(p==='library'&&['event','read'].includes(route))
  return `<a href="#${p}" aria-label="${t}" title="${t}" ${selected?'class="on" aria-current="page"':''}>${n==='house'?shellIcon('M3 10L12 2L21 10V21H15V14H9V21H3Z'):icon(n)}<span>${t}</span></a>`
 }).join('')
}
function bar(){
 document.body.dataset.view=route||'home'
 const logo=link('',`<svg viewBox="0 0 48 48" class="crest" aria-hidden="true"><path fill="currentColor" d="M24 1 46 41H2zm0 9L10 37h28Z" fill-rule="evenodd"/><path fill="currentColor" d="m24 14 3 9 9-3-7 9-5 15-5-15-7-9 9 3Z"/></svg><span>TERRA <strong>ARCHIVE</strong></span>`,'brand')
 $('header').innerHTML=folioHeader(logo)
}
function faceSource(i){
 if(typeof i==='string')return guestSprites.has(i)?'castface/'+costumeKey(guestSprites.get(i)):''
 const {npc,focus}=DB.cast[i]
 if(DB.cast[i].faceKey)return DB.cast[i].faceKey
 return focus?art(i):npc?'npc_'+art(i).split('/').at(-1):'face_'+DB.people[i]
}
function face(i){
 if(typeof i==='string')return guestSprites.has(i)?spriteFace(costumeKey(guestSprites.get(i))):'<span class="face guestFace" aria-label="초상 미확인" role="img"></span>'
 const {npc,focus}=DB.cast[i],src=faceSource(i)
 let style='background-image:url('+src+'.webp)'
 if(focus){
  const [x,y,w]=focus
  style+=';background-size:'+(100/w)+'% auto;background-position:'+((x-w/2)/(1-w)*100)+'% '+((y-w/2)/(1-w)*100)+'%'
 }
 return '<span class="face '+(npc?'npcFace':'opFace')+'" style="'+style+'"></span>'
}
function row(s,n=null,desc=''){let l=n==null?'':'/'+n;return link('read/'+idx(s)+l,`<b>${s.code}</b><div>${esc(s.title)} <em>${esc(s.tag)}</em>${desc?'<p>'+esc(desc)+'</p>':''}</div><em>${st.done[s.id]?'완독':s.id in st.pos?'읽는 중':''}</em>${icon('chevron-right')}`,'row')}
function fav(i){st.fav=st.fav.includes(i)?st.fav.filter(x=>x!==i):[...st.fav,i];save();render()}
function shelf(){return shelfOverview()+head('BOOKMARKS','북마크와 메모')+(Object.entries(st.marks).map(([key,m])=>{let [id,n]=key.split(':'),s=S.find(s=>s.id===id);return s?row(s,+n,m||s.lines[n]?.[1]):''}).join('')||'저장한 문장이 없습니다.')+head('FAVORITES','즐겨찾는 인물')+st.fav.filter(i=>names[i]).map(i=>link('person/'+Number(i),face(i)+names[i],'back')).join('')+head('HISTORY','읽은 기록')+([...new Set([...st.history,...Object.keys(st.pos).reverse()])].map(id=>byId.get(id)).filter(Boolean).map(s=>row(s)).join('')||'아직 읽은 이야기가 없습니다.')}
function contextInfo(){
 const ids=[...cur.byActor.keys()]
 openBox(head(cur.code,'장면 정보')+'<p>'+titles[cur.e]+' · '+esc(cur.title)+'</p><p>'+esc(cur.summary)+'</p>'+(hasArt(cur.e)?link('gallery/'+cur.e,'갤러리 ↗','back'):'')+ids.map(i=>link('person/'+i,face(i)+names[i],'back')).join('')+head('CONTENTS','목차')+list(cur.e).map(s=>row(s)).join(''))
}
function note(n){let key=mark(cur,n);openBox(head('BOOKMARK','문장 저장')+`<p>${esc(cur.lines[n][1])}</p><textarea placeholder="메모를 남겨보세요">${esc(st.marks[key])}</textarea>`+btn('record('+n+',true)','저장','primary')+(key in st.marks?btn('record('+n+',false)','삭제'):''))}
function record(n,add){let key=mark(cur,n);if(add)st.marks[key]=$('textarea').value;else delete st.marks[key];save();dlg.close();document.getElementById('l'+n)?.querySelector(':scope>button')?.classList.toggle('gold',add)}
function position(n){line=n;st.pos[cur.id]=n;st.last=cur.id;save();$('#pct').textContent=Math.round(100*(n+1)/cur.lines.length)+'%';$('.readbar').style.setProperty('--pct',$('#pct').textContent)}
function changeMode(){st.mode=+!st.mode;save();read(cur,line)}
// Explicit jumps already saved the exact row. Only infer a position after the reader scrolls away.
let jumpY
function keepJump(){
 clearTimeout(timer)
 jumpY=scrollY
}
window.onscroll=()=>{
 if(route==='time')return syncReturn()
 if(route!=='read'||stageOn())return
 clearTimeout(timer)
 if(scrollY===jumpY)return
 timer=setTimeout(()=>{
  if(route!=='read'||stageOn()||scrollY===jumpY)return
  jumpY=undefined
  const articles=document.querySelectorAll('#page article')
  const el=scrollY<=0?articles[0]:scrollY+innerHeight>=document.documentElement.scrollHeight-1?articles[articles.length-1]:
   [...articles].find(x=>x.getBoundingClientRect().bottom>innerHeight*.42)
  if(el)position(+el.id.slice(1))
 },120)
}
function render(){
 Player.leave()
 graphObserver?.disconnect(); Atlas.stop(); releaseFilms()
 clearTimeout(timer);dlg.close();let [r,i,j]=location.hash.slice(1).split('/');a=Number(i)||0;b=j==null?undefined:Number(j)
 if((r==='person'||r==='rel')&&profileId(a)!==a){
  a=profileId(a);i=String(a)
  const parts=location.hash.split('/');parts[1]=i
  history.replaceState(history.state,'',parts.join('/'))
 }
 if(r==='read'&&(!S[a]||!/^\d+$/.test(i)))r='library'
 if((['event','gallery'].includes(r)&&i!=null&&!E[a])||(['person','rel'].includes(r)&&!DB.cast[a]))r=''
 if(r==='person'&&(!Number.isInteger(b)||b<0||b>4||(b===1&&DB.cast[a].npc)))b=0
 route=r
 if(r==="person"&&a===16&&/^[012]$/.test(location.hash.split("/")[4]||"")){st.form=+location.hash.split("/")[4];save()}
 TerminalUI.cancelBoot()
 bar();window.scrollTo(0,0)
 main.classList.remove('archiveBoot')
 if(r==='read'&&S[a])return read(S[a],Number.isInteger(b)&&b>=0?b:undefined)
 let fn={'':frontPage,cinema:cinema,world:()=>factions(i),event:()=>eventPage(a),person:()=>i==null?directory():person(a,b||0),rel:()=>i==='all'?Atlas.screen():graphPage(i==null?16:a),time:()=>timeline(i),gallery:()=>gallery(i===undefined?null:a),shelf,find:()=>head('SEARCH','통합 검색')+'<input id="q" type="search" placeholder="스토리, 대사, 인물 검색" aria-label="통합 검색" oninput="debounceSearch()"><div id="results"></div>'}
 main.innerHTML=fn[r]?'<div class="wrap inner">'+fn[r]()+'</div>':home()
 if(r==='event')TerminalUI.cover(main.querySelector('.coverArt'))
 if($('#listings')){switchGroup(r==='library'&&labels[i]?i:'all')}
 if(r==='person'&&b===1&&location.hash.split('/')[3]){let el=document.querySelectorAll('details')[Number(location.hash.split('/')[3])-1];if(el){el.open=true;el.scrollIntoView()}}
 if(r==='person'&&i!=null&&DB.cast[a].npc){let tabs=$('.tabs');tabs.children[1].remove()}
 if(r==='find'){$('#q').value=query;$('#q').focus();search()}
}
history.scrollRestoration='manual';window.onhashchange=render
window.onkeydown=e=>{if(dlg.open||/INPUT|TEXTAREA|VIDEO/.test(e.target.tagName))return
 if(e.target.tagName==='SELECT')return
 if(route==='read'&&stageOn()&&Player.key(e))return
 if(e.key==='/'){e.preventDefault();go('find')}
 if(route==='read'&&['ArrowRight','ArrowLeft'].includes(e.key))turn(line+(e.key==='ArrowRight'?1:-1))
 if(e.key==='Escape'&&route)history.back()
}
