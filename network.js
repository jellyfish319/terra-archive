// Colours follow the same faction as the person's file, including subteams.
const affiliation=i=>typeof i==='number'&&camps[dossier[DB.people[i]]?.[0]]?dossier[DB.people[i]][0]:''
const nationName=k=>camps[k]||'소속 미상'
const factionHue={
 rhodes:217,elite:205,sweep:232,action4:193,reserve1:241,reserve4:198,reserve6:225,
 yan:5,lungmen:167,lgd:160,lee:65,sui:354,egir:186,abyssal:252,bolivar:104,
 columbia:153,rhine:174,blacksteel:202,higashi:329,iberia:34,kazimierz:40,pinus:13,
 kjerag:207,karlan:223,laterano:16,leithanien:281,minos:49,rim:141,sami:179,
 sargon:26,siracusa:343,ursus:356,victoria:264,babel:308,glasgow:312,penguin:194,
 siesta:189,tara:99,chiave:10,followers:289,rainbow:118,student:3,laios:89,mujica:322
}
function factionColor(k,night=false){
 if(!k)return night?'#8894a8':'#8c98ad'
 const h=factionHue[k]??[...k].reduce((v,c)=>v*13+c.charCodeAt(0),0)%360
 const green=h>48&&h<192
 return 'hsl('+h+' '+(night?64:green?52:61)+'% '+(night?71:green?38:h>205&&h<320?58:49)+'%)'
}
function clanMark(key){
 return camps[key]?'<img class="atlasMark" alt="" src="logo_'+key+'.webp">':''
}
function factionTag(key){
 return '<span class="clanTag" style="--dayClan:'+factionColor(key)+';--nightClan:'+factionColor(key,true)+'">'+clanMark(key)+esc(nationName(key))+'</span>'
}
// Spatial neighbours only. A person's badge, colour and filter always use the original camp.
const regionalCamps={
 rhodes:['elite','sweep','action4','reserve1','reserve4','reserve6','babel'],
 yan:['sui','lungmen'],lungmen:['lgd','lee','penguin'],
 columbia:['rhine','blacksteel','siesta'],victoria:['glasgow','tara'],
 kazimierz:['pinus'],kjerag:['karlan'],ursus:['student'],egir:['abyssal'],
 siracusa:['chiave']
}
const priorityRegion=new Set(['yan','lungmen','sui'])
const campParents=new Map(Object.entries(regionalCamps).flatMap(([k,v])=>v.map(id=>[id,k])))
function campRegion(k){
 while(campParents.has(k))k=campParents.get(k)
 return k
}
function campOrder(key){
 const path=[]
 while(campParents.has(key)){
  const parent=campParents.get(key)
  path.unshift(regionalCamps[parent].indexOf(key)+1)
  key=parent
 }
 return path.reduce((sum,v,i)=>sum+v/10**i,0)
}
function packRegions(groups){
 // Place a region as a unit. Link counts decide which regions border one another.
 const regions=new Map()
 for(const g of groups.values()){
  const key=campRegion(g.key)
  if(!regions.has(key))regions.set(key,{key,members:[],links:new Map()})
  g.region=regions.get(key)
  g.region.members.push(g)
  g.r=1.04*Math.sqrt(g.members.length)+.7
 }
 function pack(items,local){
  const placed=[]
  for(const g of items){
   const parent=local&&groups.get(campParents.get(g.key))
   let best=Infinity
   function test(x,y){
    let score=1.65*Math.hypot(x,y*(local?1:1.24))
    for(const p of placed){
     const gap=Math.hypot(x-p.x,y-p.y)-g.r-p.r
     if(gap<-.01)return
     score+=gap*((p===parent?7:0)+Math.log1p(g.links.get(p)||0)*.17)
    }
    if(score<best){best=score;g.x=x;g.y=y}
   }
   if(!placed.length)test(0,0)
   for(const p of placed)for(let j=0;j<72;j++){
    const a=j*Math.PI/36
    test(p.x+(p.r+g.r)*Math.cos(a),p.y+(p.r+g.r)*Math.sin(a))
   }
   placed.push(g)
  }
 }
 for(const region of regions.values()){
  const list=region.members
  list.sort((a,b)=>campOrder(a.key)-campOrder(b.key)||b.r-a.r)
  pack(list,true)
  // Recenter the enclosing disk of each group while keeping the Rhodes hub at the origin.
  let x=0,y=0,r=list[0].r
  for(const g of list){
   for(const [other,n] of g.links)if(other.region!==region)
    region.links.set(other.region,n+(region.links.get(other.region)||0))
   const d=Math.hypot(g.x-x,g.y-y)
   if(d+g.r<=r)continue
   if(!d||region.key==='rhodes'){r=d+g.r;continue}
   const shift=(d+g.r-r)/2
   x+=(g.x-x)*shift/d;y+=(g.y-y)*shift/d;r+=shift
  }
  region.r=r+.35
  for(const g of list){g.x-=x;g.y-=y}
 }
 const ordered=[...regions.values()].sort((a,b)=>Number(b.key==='rhodes')-Number(a.key==='rhodes')||b.r-a.r)
 pack(ordered,false)
 const placed=[]
 for(const region of ordered){
  const angle=Math.atan2(region.y,region.x)
  for(const g of region.members){
   const x=g.x,y=g.y
   g.x=region.x+x*Math.cos(angle)-y*Math.sin(angle)
   g.y=region.y+x*Math.sin(angle)+y*Math.cos(angle)
   placed.push(g)
  }
 }
 return placed
}

// Leave unknown affiliations intact. Only their spatial anchor follows the closest linked group.
function placeClusters(all,edges){
 const groups=new Map()
 const bucket=n=>n.anchor
 for(const n of all)n.anchor=n.camp
 for(let pass=0;pass<5;pass++){
  const moves=[]
  for(const n of all){
   if(bucket(n)||!n.links.length)continue
   const score=new Map()
   for(const e of n.links){
    const key=bucket(e.src===n?e.dst:e.src)
    if(key)score.set(key,(score.get(key)||0)+(e.kinds.has('curated')?3:1))
   }
   if(score.size)moves.push([n,[...score].sort((a,b)=>b[1]-a[1])[0][0]])
  }
  for(const [n,k] of moves)n.anchor=k
  if(!moves.length)break
 }
 for(const n of all){
  if(!n.links.length&&!n.camp)continue
  if(!groups.has(n.anchor))groups.set(n.anchor,{key:n.anchor,members:[],links:new Map()})
  n.cluster=groups.get(n.anchor);n.cluster.members.push(n)
 }
 for(const {src:a,dst:b} of edges){
  if(a.cluster===b.cluster)continue
  for(const [s,t] of [[a.cluster,b.cluster],[b.cluster,a.cluster]])s.links.set(t,1+(s.links.get(t)||0))
 }
 const placed=packRegions(groups)
 for(const [index,g] of placed.entries()){
  g.members.sort((a,b)=>Number(!!b.camp)-Number(!!a.camp)||b.links.length-a.links.length)
  g.members.forEach((n,i)=>{
   const angle=2.39996*i+.113*index
   n.x=g.x+Math.cos(angle)*Math.sqrt(i)*1.05
   n.y=g.y+Math.sin(angle)*Math.sqrt(i)*1.05
  })
 }
 // Short-range repulsion and springs within each community, with a weak pull towards external contacts.
 for(let tick=0;tick<46;tick++){
  const alpha=1-tick/50
  for(const g of placed){
   const ns=g.members
   for(let i=0;i<ns.length;i++){
    const n=ns[i],dx=g.x-n.x,dy=g.y-n.y
    const d=Math.hypot(dx,dy)
    const gravity=.036+(n.camp ? .055 : 0)+Math.max(0,d-g.r+1)*.13
    n.u=gravity*dx;n.v=gravity*dy
    for(let j=0;j<i;j++){
     const a=ns[j],x=n.x-a.x,y=n.y-a.y,s=x*x+y*y
     if(s>12)continue
     const k=.16/(s+.01)+.36*Math.max(0,1.68/Math.sqrt(s+.001)-1)
     n.u+=x*k;n.v+=y*k;a.u-=x*k;a.v-=y*k
    }
   }
  }
  for(const {src:a,dst:b} of edges){
   const x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y)||1
   const k=a.cluster===b.cluster ? .056*(1-1.8/d):.064/d
   a.u+=x*k;a.v+=y*k;b.u-=x*k;b.v-=y*k
  }
  for(const g of placed)for(const n of g.members){
   const t=alpha*.76/Math.sqrt(1+n.links.length*.17)
   n.x+=n.u*t;n.y+=n.v*t
  }
 }
 const linked=all.filter(n=>n.links.length||n.camp)
 for(const axis of ['x','y']){
  const coords=linked.map(n=>n[axis]),min=Math.min(...coords),max=Math.max(...coords)
  for(const n of linked)n[axis]=.97*n[axis]/(n[axis]<0?-min:max||1)
 }
 const solo=all.filter(n=>!n.links.length&&!n.camp)
 solo.forEach((n,i)=>{
  const a=2*Math.PI*i/solo.length
  n.x=1.22*Math.cos(a);n.y=1.22*Math.sin(a)
 })
}

// Each history entry owns its filters. Returning along a link restores the previous selection.
function peerPath(v,j){
 const mode=Number($('#networkToggle .on')?.dataset.shared)
 return 'rel/'+j+'/'+(Number.isInteger(mode)?mode:0)+'/'+v
}
function nextNetwork(v,j){
 return link(peerPath(v,j),icon('network')+'<span>'+esc(names[j])+' 관계도 보기</span>'+icon('arrow-right'),'shiftCenter')
}
function networkTitle(v){
 const all=v==null,prev=history.state?.fromGraph
 const back=prev?btn('history.back()',icon('arrow-left')+esc(prev),'graphBack'):''
 const tabs='<div class="lens">'+link('rel/'+(v??Atlas.selected()),icon('users')+'인물별',all?'':'active')+link('rel/all',icon('network')+'전체 그래프',all?'active':'')+'</div>'
 return '<div class="netTitle"><h1>인물 관계도</h1>'+tabs+(all?'':selectPerson(v,'rel'))+'</div>'+back
}
document.addEventListener('click',event=>{
 const anchor=event.target.closest('a.shiftCenter, .toLocal, .lens a')
 if(!anchor||event.defaultPrevented||event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
 event.preventDefault()
 if(location.hash===anchor.hash)return
 const prev=location.hash==='#rel/all'?'전체 그래프':names[identity(location.hash==='#rel'?16:a)]
 if(anchor.hash==='#rel/all')Atlas.center(location.hash==='#rel'?16:identity(a))
 history.pushState({fromGraph:prev},'',anchor.hash)
 render()
})
function portraitStyle(id){
 const k=affiliation(id)
 return '--dayClan:'+factionColor(k)+';--nightClan:'+factionColor(k,true)
}
const Atlas=(()=>{
 let currentClan="",model,dispose,focus=16,filter='',includeSolo=false,cam={x:0,y:0,z:1}
 const fold=text=>text.normalize('NFKC').toLowerCase().replace(/[\s‘’“”'·.-]/g,'')
 function create(){
  const terms=new Map()
  DB.cast.forEach((p,i)=>{
   const j=identity(i)
   if(!terms.has(j))terms.set(j,new Set())
   for(const word of [p.name,p.en,...p.aliases,...(p.scoped||[])])if(word)terms.get(j).add(fold(word))
  })
  const nodes=new Map(),edges=[],pairs=new Map()
  function ensure(id){
   if(!nodes.has(id)){
    const guest=typeof id==='string',name=guest?id:names[id]
    const aliases=guest?[fold(name)]:[...terms.get(id)]
    nodes.set(id,{id,name,camp:affiliation(id),guest,npc:guest||DB.cast[id].npc,q:aliases,links:[],x:0,y:0,u:0,v:0})
   }
   return nodes.get(id)
  }
  for(const i of new Set(cast.map(identity)))ensure(i)
  for(const [i,proofs] of proofsByPerson)for(const r of proofs){
   if(typeof r.j==='number'&&r.j<i)continue
   const src=ensure(i),dst=ensure(r.j)
   if(!pairs.has(src))pairs.set(src,new Map())
   let edge=pairs.get(src).get(dst)
   if(!edge){
    edge={src,dst,kinds:new Map()}
    edges.push(edge);src.links.push(edge);dst.links.push(edge)
    pairs.get(src).set(dst,edge)
   }
   if(!edge.kinds.has(r.kind))edge.kinds.set(r.kind,r.label)
  }
  const all=[...nodes.values()].sort((a,b)=>b.links.length-a.links.length)
  return {all,edges,nodes}
 }
 function screen(){
  model??=create()
  queueMicrotask(()=>{if($('#graphCanvas'))dispose=mount(model)})
  return networkTitle(null)+`<div class="atlas">
  <div class="graphTools"><label>${icon('search')}<input type="search" id="atlasQ" placeholder="이름 또는 이명 검색" aria-label="전체 그래프 인물 검색" autocomplete="off"></label>
  <button id="atlasOptions" type="button" aria-expanded="false">${shellIcon('M3 7h4m4 0h10M7 5h4v4H7zM3 17h10m4 0h4m-8-2h4v4h-4z')}필터</button>
  <select id="edges23"  aria-label="연결 종류"><option value="">모든 관계</option>${Object.entries(proofKinds).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select>
  <button type="button" class="clanSelect" id="clan24" aria-haspopup="dialog"><i></i><span>모든 진영</span>${icon('chevron-down')}</button>
  <label><input type="checkbox" id="solos23">연결 없는 인물 포함</label></div>
  <div class="atlasSplit"><section class="mapStage">
  <canvas tabindex="0" id="graphCanvas" aria-label="전체 인물 그래프. 방향키로 이동, 더하기와 빼기로 확대 및 축소, 홈 키로 초기화"></canvas>
  <div id="mapStatus" role="status">관계 배치 중…</div>
  <div class="mapControls"><output id="zoom24"></output>${btn('','＋','','확대')}${btn('','−','','축소')}${btn('',shellIcon('M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M8 8h8v8H8Z'),'','화면 맞춤')}</div></section>
  <aside class="atlasInfo"><div id="inspect23" aria-live="polite"></div><div id="graphIndex" data-scroll-region></div></aside></div></div>`
 }
 function mount(m){
  const clan=$('#clan24'),canvas=$('#graphCanvas'),ctx=canvas.getContext('2d'),q=$('#atlasQ'),kind=$('#edges23'),solo=$('#solos23')
  let w,h,scaleX,scaleY,raf,hover=null,renderId,shown=[],edges=[],active,near,results=[],selected,indexLimit=50
  const other=(e,n)=>e.src===n?e.dst:e.src
  const match=e=>!filter||e.kinds.has(filter)
  const describe=e=>e.kinds.get(filter)||e.kinds.values().next().value

  const reset=()=>{hover=null;cam={x:0,y:0,z:1};draw()}
  const focusGroup=()=>{
   if(!clan.value||clan.value==='none'||!results.length||!m.ready)return reset()
   // Frame the whole branch for a regional selection. The list retains the exact affiliation.
   const branch=new Set([clan.value])
   for(const k of branch)for(const child of regionalCamps[k]||[])branch.add(child)
   const frame=shown.filter(n=>branch.has(n.camp))
   const xs=frame.map(p=>p.x),ys=frame.map(p=>p.y)
   const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2
   const z=Math.min(9,(w-88)/Math.max(1,(Math.max(...xs)-Math.min(...xs))*scaleX),
     (h-112)/Math.max(1,(Math.max(...ys)-Math.min(...ys))*scaleY))
   cam={x,y,z:Math.max(1,z)};draw()
  }
  const locate=n=>{cam={x:n.x,y:n.y,z:Math.max(cam.z,4.2)};draw()}
  const el=$('#graphIndex'),split=$('.atlasSplit')
  let boxes=[],tags=[],groups=[],trail=[]
  const marks=new Map()
  function crest(k){
   if(!marks.has(k)){
    const im=new Image()
    im.onload=()=>{if(!disposed)draw()}
    im.src='logo_'+k+'.webp'
    marks.set(k,im)
   }
   return marks.get(k)
  }
  function inspect(n){
   selected=n;focus=n.id
   near=new Set(n.links.filter(match).map(e=>other(e,n)))
   const dest=n.guest?(near.size?relationURL(n.links.find(match)):null):'rel/'+n.id
   $('.lens a').href='#'+(n.guest&&dest?dest:'rel/'+Atlas.selected())
   const url=near.size?dest:n.guest?null:'person/'+n.id
   const label=near.size?(n.guest?'관계 근거 보기':'인물 관계도 보기'):'인물 도감 열기'
   $('#inspect23').innerHTML=`<button id="atlasBack" aria-label="이전 인물" ${trail.length?'':'disabled'}>${icon('arrow-left')}</button>
    <button id="atlasLocate" aria-label="${esc(n.name)} 위치 보기">${face(n.id)}<span>${factionTag(n.camp)}<b>${esc(n.name)}</b></span></button>`+
    (url?`<a class="toLocal" href="#${url}" aria-label="${label}" title="${label}">${icon('arrow-right')}</a>`:'')
   $('#atlasLocate').onclick=()=>locate(n)
   $('#atlasBack').onclick=()=>{if(trail.length)pick(trail.pop(),false)}
   indexLimit=50;index();draw()
  }
  function relationURL(e){
   const j=e.dst.id
   const reverse=!e.dst.guest&&e.dst===selected
   return 'rel/'+(reverse?j:e.src.id)+'/'+Object.keys(proofKinds).indexOf(filter||e.kinds.keys().next().value)+'/'+(e.dst.guest?'g'+encodeURIComponent(j):reverse?e.src.id:j)
  }
  // Prioritize the directly connected cast on the map and in the adjacent list.
  const preferred=['켈시','테레시아','박사','첸','새비지','블레이즈','니어','로즈몬티스','미샤','로고스']
  function rank(n){
   const pos=selected.id===16?preferred.indexOf(n.name):-1
   return pos<0?-n.links.length:pos-10000
  }
  function index(more=false){
   const term=fold(q.value.trim())
   split.classList.toggle('finding',!!(term||clan.value))
   const rankMatch=n=>fold(n.name)===term?2:n.q.includes(term)?1:0
   let list
   if(term||clan.value){
    results=shown.filter(n=>(!clan.value||(n.camp||'none')===clan.value)&&(!term||n.q.some(v=>v.includes(term)))).sort((a,b)=>rankMatch(b)-rankMatch(a))
    list=results.map(n=>[n,nationName(n.camp)])
   }else{
    list=selected.links.filter(match).sort((a,b)=>rank(other(a,selected))-rank(other(b,selected))).map(e=>[other(e,selected),describe(e),e])
    results=list.map(([n])=>n)
   }
   const scroll=more?el.scrollTop:0,left=more?el.scrollLeft:0
   el.innerHTML='<h3>'+(term||clan.value?'검색 결과':'주요 관계')+'</h3>'+list.slice(0,indexLimit).map(([n,label,e],i)=>
    `<div><button data-idx="${i}" aria-pressed="${selected===n}">${face(n.id)}<b>${esc(n.name)}</b><small>${esc(label)}</small></button>${e?link(relationURL(e),'<span>근거</span>'+icon('chevron-right'),'toLocal'):''}</div>`).join('')+
    (!list.length?'<p>일치하는 인물이 없습니다.</p>':list.length>indexLimit?'<button id="more23">더 보기</button>':'')
   for(const a of el.querySelectorAll('.toLocal'))a.setAttribute('aria-label','관계 근거 보기')
   el.scrollTop=scroll;el.scrollLeft=left
  }
  function pick(n,push=true){
   if(push&&selected!==n)trail.push(selected)
   q.blur();q.value='';clearClan();hover=null;inspect(n)
   // Keep the user's scale and position unless the target would be clipped.
   if(n.px<48||n.px>w-48||n.py<52||n.py>h-74||n.px>w-220&&n.py>h-140){
    cam.x=n.x;cam.y=n.y;draw()
   }
  }
  function previewRow(e){
   const b=e.target.closest('button[data-idx]')
   const n=b?results[+b.dataset.idx]:null
   if(n!==hover){hover=n;draw()}
  }
  el.onpointerover=previewRow;el.addEventListener('focusin',previewRow)
  el.onpointerleave=()=>{hover=null;draw()};el.addEventListener('focusout',el.onpointerleave)
  function populate(){
   filter=kind.value;includeSolo=solo.checked
   edges=m.edges.filter(match)
   shown=m.all.filter(n=>includeSolo||n.links.some(match))
   active=new Set(shown)
   trail=trail.filter(n=>active.has(n))
   groups=[...shown.reduce((out,n)=>{
    if(n.camp){if(!out.has(n.camp))out.set(n.camp,[]);out.get(n.camp).push(n)}
    return out
   },new Map())].sort((a,b)=>b[1].length-a[1].length)

   hover=null
   inspect(active.has(m.nodes.get(focus))?m.nodes.get(focus):shown[0])
  }
  function legend(){
   currentClan=clan.value
   clan.querySelector('span').textContent=currentClan?nationName(currentClan):'모든 진영'
   clan.querySelector('i').innerHTML=clanMark(currentClan)
   clan.setAttribute('aria-label','진영 선택 · '+clan.querySelector('span').textContent)
   clan.style.cssText='--dayClan:'+factionColor(currentClan)+';--nightClan:'+factionColor(currentClan,true)
   clan.classList.toggle('filtered',!!currentClan)
  }
  function clearClan(){clan.value='';legend()}
  const options=$('#atlasOptions')
  options.onclick=()=>options.setAttribute('aria-expanded',String(options.getAttribute('aria-expanded')!=='true'))
  clan.value=currentClan;legend()
  clan.onclick=()=>{
   const totals=new Map()
   for(const n of shown)totals.set(n.camp,(totals.get(n.camp)||0)+1)
   const weight=new Map()
   for(const [k,v] of totals)weight.set(campRegion(k),v+(weight.get(campRegion(k))||0))
   const keys=[...totals.keys()].sort((a,b)=>{
    const x=campRegion(a),y=campRegion(b)
    return Number(!a)-Number(!b)||weight.get(y)-weight.get(x)||x.localeCompare(y)||campOrder(a)-campOrder(b)
   })
   const option=(k,label)=>`<button type="button" data-camp="${k}" aria-pressed="${k===clan.value}">${label}</button>`
   openBox('<h2 id="campHead">진영별 보기</h2><div class="campPicker">'+option('','모든 진영')+keys.map(k=>option(k||'none',factionTag(k))).join('')+'</div>')
   dlg.querySelector('.campPicker').onclick=e=>{
    const item=e.target.closest('button')
    if(!item)return
    dlg.close();selectCamp(item.dataset.camp)
   }
   dlg.querySelector('[aria-pressed=true]')?.focus()
  }
  function selectCamp(k){
    clan.value=k
    const compact=options.offsetWidth>0
    if(compact)options.setAttribute('aria-expanded','false')
    const target=compact?options:clan
    target.focus({preventScroll:true});clan.onchange()
  }
  clan.onchange=()=>{
   legend();indexLimit=50;q.value='';hover=null;index();focusGroup()
  }
  kind.value=filter;solo.checked=includeSolo
  kind.onchange=solo.onchange=()=>{populate();size();if(clan.value&&!results.length&&!q.value){clearClan();index()}focusGroup()}
  q.oninput=()=>{indexLimit=50;hover=null;index();draw()
  }
  q.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&results.length)pick(results[0]);if(e.key==='Escape'){q.value='';q.oninput()}}
  el.onclick=e=>{
   if(e.target.id==='more23'){indexLimit+=50;index(true);return}
   const target=e.target.closest('button[data-idx]')
   if(target)pick(results[+target.dataset.idx])
  }
  function draw(){
   if(!renderId)renderId=requestAnimationFrame(paint)
  }
  // Only decode photos that are actually visible at this scale.
  const photos=new Map()
  let disposed=false
  function photo(n){
   if(n.guest&&!guestSprites.has(n.id))return
   if(photos.has(n)){
    const current=photos.get(n)
    photos.delete(n);photos.set(n,current)
    return current
   }
   if(photos.size>=128)photos.delete(photos.keys().next().value)
   const img=new Image()
   photos.set(n,img)
   img.decoding='async'
   img.onload=()=>{if(!disposed)draw()}
   img.onerror=()=>{photos.set(n,null)}
   img.src=faceSource(n.id)+'.webp'
   return img
  }
  function paint(){
   renderId=0
   if(disposed||!m.ready||!w||!h)return
   const style=getComputedStyle(canvas),night=document.documentElement.dataset.skin==='night'
   const color=k=>style.getPropertyValue('--'+k).trim()
   const wire=color('wire'),ink=color('ink'),base=color('base'),accent=color('accent'),paper=color('graph')
   const term=fold(q.value.trim()),searching=term.length>0||!!clan.value
   const c=ctx,W=w,H=h,z=cam.z,rx=scaleX,ry=scaleY,mobile=w<600
   const fg=ink,acc=accent,line=wire
   c.clearRect(0,0,W,H)
   boxes=[];tags=[]
   let loaded=0,badges=0
   const regional=clan.value&&campRegion(clan.value)
   const trace=near.has(hover),lit=searching?new Set(results):near
   const midY=H/2-(H<300?12:0)
   for(const n of shown){
    n.px=W/2+(n.x-cam.x)*rx*z;n.py=midY+(n.y-cam.y)*ry*z
    n.portrait=0;n.tint=factionColor(n.camp,night)
   }
   const xy=n=>({x:n.px,y:n.py})
   const visible=(n,r=0)=>n.px>=-r&&n.py>=-r&&n.px<W+r&&n.py<H+r
     const circles=(x,y,r,col,op=1,stroke=0,ry=r)=>{
    c.globalAlpha=op;c.beginPath();c.ellipse(x,y,r,ry,0,0,Math.PI*2)
    if(stroke){c.lineWidth=stroke;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}c.globalAlpha=1
   }
   const edge=(a,b,col,op,width,bend=0)=>{
    c.globalAlpha=op;c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(a.x,a.y)
    c.quadraticCurveTo((a.x+b.x)/2-(b.y-a.y)*bend,(a.y+b.y)/2+(b.x-a.x)*bend,b.x,b.y);c.stroke();c.globalAlpha=1
   }
   const label=(s,x,y,col,size=14,weight=600,back=paper)=>{

    c.font=weight+' '+size+'px "Malgun Gothic", sans-serif';c.textBaseline='middle';c.textAlign='center'
    if(back){c.strokeStyle=back;c.lineJoin='round';c.lineWidth=5;c.strokeText(s,x,y,Math.max(8,Math.min(x,W-x)*2-6))}
    c.fillStyle=col;c.fillText(s,x,y,Math.max(8,Math.min(x,W-x)*2-6))
   }
   c.fillStyle=line;c.globalAlpha=.22
   for(let y=12;y<H;y+=24)for(let x=12;x<W;x+=24)c.fillRect(x,y,1.2,1.2)
   c.globalAlpha=1
   const zones=[]
   // At overview scale, the shared outline connects the parent and its subteams.
   // Use actual on-screen members rather than pre-normalisation pack coordinates.
   const branches=new Map()
   for(const [k,points] of groups){
    const root=campRegion(k)
    if(!regionalCamps[root]||regional&&regional!==root)continue
    if(!branches.has(root))branches.set(root,[])
    branches.get(root).push(...points)
   }
   for(const [root,points] of branches){
    const sorted=points.map(xy).sort((a,b)=>a.x-b.x||a.y-b.y)
    if(sorted.length<3)continue
    const chain=points=>{
     const path=[]
     for(const p of points){
      while(path.length>=2){
       const a=path.at(-2),b=path.at(-1)
       if((b.x-a.x)*(p.y-a.y)>(b.y-a.y)*(p.x-a.x))break
       path.pop()
      }
      path.push(p)
     }
     path.pop()
     return path
    }
    const hull=chain(sorted).concat(chain(sorted.reverse()))
    c.save()
    c.beginPath();hull.forEach(p=>c.lineTo(p.x,p.y));c.closePath()
    c.strokeStyle=c.fillStyle=factionColor(root,night)
    c.globalAlpha=regional?.09:.05
    c.lineJoin='round';c.lineWidth=mobile?13:22;c.stroke();c.fill();c.restore()
   }
   for(const [key,g] of groups){
    if(clan.value&&campRegion(key)!==campRegion(clan.value))continue
    const x=g.reduce((sum,n)=>sum+n.px,0)/g.length,y=g.reduce((sum,n)=>sum+n.py,0)/g.length
    const tint=g[0].tint,r=Math.min(.18,Math.max(...g.map(n=>Math.hypot((n.px-x)/rx,(n.py-y)/ry)))/z+.022)
    const alpha=Math.min(1,Math.max(.06,(z-.95)*.8))
    circles(x,y,r*rx*z,tint,alpha*.052,0,r*ry*z)
    if(g.length>=(mobile?14:9)||priorityRegion.has(key)||z>1.35||clan.value||key===selected.camp)zones.push({x,y,key,tint,d:r*ry*z})
   }
   for(const {src:a,dst:b} of edges){
    if(Math.min(a.px,b.px)>W||Math.max(a.px,b.px)<0||Math.min(a.py,b.py)>H||Math.max(a.py,b.py)<0)continue
    const local=Math.hypot(a.x-b.x,a.y-b.y)<.27
    const on=searching?lit.has(a)&&lit.has(b):a===selected||b===selected
    edge(xy(a),xy(b),on?acc:line,on?(trace?.09:.24):(trace||searching?.42:1)*(local?.31:.096),local||on?.85:.65,on?.035:.05)
   }
   for(const n of shown){
    if(!visible(n,14))continue
    const r=Math.min(6.6,1.1+Math.sqrt(n.links.length)*.65)*(mobile?.74:1)*Math.min(2.6,Math.sqrt(z))
    circles(n.px,n.py,r,n.tint,lit.has(n)?1:searching?(regional&&campRegion(n.camp)===regional ? .66 : .17):trace?.4:n.camp?.87:.48)
   }
   const blocks=[],chosen=[],titles=[]
   const controls=canvas.parentElement.querySelector('.mapControls')
   const cxMin=controls.offsetLeft-6,cyMin=controls.offsetTop-6
   const fits=(x,y,bw,bh)=>x-bw/2>3&&x+bw/2<W-3&&y-bh/2>3&&y+bh/2<H-4&&!(y+bh/2>cyMin&&x+bw/2>cxMin)&&!blocks.some(b=>Math.abs(x-b.x)<(bw+b.bw)/2&&Math.abs(y-b.y)<(bh+b.bh)/2)
   function add(n){
    if(!n||!visible(n)||n.portrait)return
    const x=n.px,y=n.py,primary=searching?results.length===1&&n===results[0]:n===selected
    const r=primary?(H<300?18:mobile?24:32):Math.min(29,(mobile?12:16)+z*2)
    const bw=Math.max(r*2+19,n.name.length*(mobile?12:14)+14),bh=r*2+(primary?48:32)
    if(!primary&&(n.guest&&!guestSprites.has(n.id)||!fits(x,y+10,bw,bh)))return
    if(primary&&(x<r||x>W-r||y<r||y>H-r-38||x+r>cxMin&&y+r+(H<300?30:38)>cyMin))return
    n.portrait=r
    chosen.push({n,x,y,r,primary});blocks.push({x,y:y+10,bw,bh})
   }
   if(!searching)add(selected)
   if(!mobile&&!searching)for(const n of results.slice(0,8))add(n)
   if(searching&&results.length===1)add(results[0])
   // Keep neighbouring labels near their own cloud. Mark off-axis labels with a short leader.
   const priority=k=>k===clan.value?0:k===(clan.value?campRegion(clan.value):selected.camp)?1:priorityRegion.has(k)?2:3
   zones.sort((a,b)=>priority(a.key)-priority(b.key))
   for(const {x:cx0,y,key,tint,d} of zones){
    if(W<340&&H<300&&!searching&&key===selected.camp)continue
    if(mobile&&!searching&&z<1.35&&priority(key)>2&&zones.some(g=>g.key!==key&&priority(g.key)===2&&Math.abs(g.x-cx0)<68&&Math.abs(g.y-y)<68))continue
    if(cx0<0||cx0>W||y<0||y>H)continue
    const name=nationName(key),size=mobile?12:13,bw=name.length*size+36
    const gap=Math.min(clan.value?86:52,d+17)
    const offsets=[[0,-gap],[0,gap],[0,-gap-31],[0,gap+31]]
    if(mobile&&!searching&&key==='yan')offsets.unshift([-bw*.62,-gap-4])
    if(mobile&&!searching&&key==='lungmen')offsets.unshift([0,-gap-37],[0,-gap-53])
    if(mobile&&!searching&&key==='sui')offsets.unshift([0,gap+5])
    if(priority(key)<3||z>1.35)for(const dx of [bw*.6,-bw*.6]){
     offsets.push([dx,-gap],[dx,gap],[dx,0])
    }
    if(clan.value)for(const sign of [-1,1])for(const dy of [0,-32,32,-64,64])offsets.push([sign*(bw/2+Math.min(60,d+12)),dy])
    if(priority(key)<3)offsets.push([0,-gap-62],[0,gap+62])
    // Prefer an empty area near the right cluster over crossing another label or camp.
    let x,yy,best=Infinity
    for(const [dx,dy] of offsets){
     const tx=Math.min(W-bw/2-5,Math.max(bw/2+5,cx0+dx)),ty=y+dy
     if(!fits(tx,ty,bw,30))continue
     let score=Math.hypot(tx-cx0,dy)
     if(clan.value)for(const p of shown)if(p.camp&&campRegion(p.camp)===regional&&Math.abs(p.px-tx)<bw/2+7&&Math.abs(p.py-ty)<21)score+=38
     for(const t of zones)if(t.key!==key&&Math.abs(t.x-tx)<bw/2+7&&Math.abs(t.y-ty)<24)score+=70
     for(const t of blocks){
      const u=Math.min(.98,Math.max(.02,((t.x-cx0)*(tx-cx0)+(t.y-y)*dy)/((tx-cx0)**2+dy*dy)))
      if(Math.abs(t.x-cx0-(tx-cx0)*u)<t.bw/2&&Math.abs(t.y-y-dy*u)<t.bh/2)score+=85
     }
     if(score<best){best=score;x=tx;yy=ty}
    }
    if(yy===undefined)continue
    edge({x:cx0,y},{x,y:yy},tint,.7,1)
    tags.push({x,y:yy,bw,key});blocks.push({x,y:yy,bw,bh:30})
    titles.push(()=>{
     const im=crest(key),cx=x-bw/2+13
     c.fillStyle=paper;c.beginPath();c.roundRect(x-bw/2,yy-13,bw,26,6);c.fill()
     if(im.naturalWidth){
      c.save();c.filter=night?'brightness(0) invert(1)':'brightness(0)'
      c.drawImage(im,cx-11,yy-11,22,22);c.restore();badges++
     }else circles(cx,yy,3.2,tint)
     label(name,x+11,yy,night?tint:fg,size,600)
    })
   }
   const limit=(h<310?4:mobile?6:12)*Math.min(3,z)
   for(const pool of searching?[results]:[results,shown]){
    for(const n of pool){if(chosen.length>=limit)break;add(n)}
   }
   for(const {n} of chosen)if(!searching&&near.has(n))edge(xy(selected),xy(n),acc,trace?.12:.67,1.18,.035)
   if(trace)edge(xy(selected),xy(hover),acc,1,2.4,.035)
   for(const paint of titles)paint()
   if(hover&&!hover.portrait&&visible(hover)){
    circles(hover.px,hover.py,11,acc,.95,1.5);circles(hover.px,hover.py,6,hover.tint)
   }
   for(const {n,x,y,r,primary} of chosen.reverse()){
    const img=photo(n)
    if(primary){
     circles(x,y,r+14,acc,.09);circles(x,y,r+12,acc,.62,1)
     for(let a=0;a<4;a++){
      const t=Math.PI*a/2
      edge({x:x+Math.cos(t)*(r+9),y:y+Math.sin(t)*(r+9)},{x:x+Math.cos(t)*(r+18),y:y+Math.sin(t)*(r+18)},acc,1,1.8)
     }
    }
    if(n===hover)circles(x,y,r+8,acc,.95,1.8)
    circles(x,y,r+5,paper);circles(x,y,r+2.4,primary?acc:n.tint,1,primary?2.6:1.8)
    circles(x,y,r,base)
    ctx.save();ctx.clip()
    if(img?.complete&&img.naturalWidth){
     const [cx,cy,width]=DB.cast[n.id]?.focus||[.5,.5,1]
     const side=img.naturalWidth*width
     ctx.drawImage(img,img.naturalWidth*cx-side/2,img.naturalHeight*cy-side/2,side,side,x-r,y-r,2*r,2*r)
     loaded++
    }else{
     circles(x,y,r,paper)
     ctx.save()
     ctx.translate(x,y);ctx.scale(r/16,r/16);ctx.lineWidth=1.65;ctx.strokeStyle=ink
     ctx.beginPath();ctx.arc(0,-5,4.4,0,2*Math.PI);ctx.stroke()
     ctx.beginPath();ctx.ellipse(0,10,9,7,0,Math.PI,2*Math.PI);ctx.stroke()
     ctx.restore()

    }
    ctx.restore()

    const ty=y+r+(primary?(H<300?19:26):17),size=primary?(H<300?14:17):mobile?12:14
    const len=Math.min(W-8,n.name.length*size+12),tx=Math.max(len/2+4,Math.min(x,W-len/2-4))
    label(n.name,tx,ty,fg,size,700)
    boxes.push([tx-len/2,ty-10,len,n])
   }
   if(hover&&hover!==selected&&visible(hover)){
    const relation=trace?hover.links.find(e=>match(e)&&other(e,hover)===selected):null
    const text=hover.name+(relation?'  ·  '+describe(relation):'')
    c.font='600 14px "Malgun Gothic",sans-serif'
    const bw=Math.min(W-12,c.measureText(text).width+28),tx=Math.max(bw/2+5,Math.min(W-bw/2-5,hover.px)),ty=hover.py>83?hover.py-58:hover.py+84
    c.fillStyle=base;c.strokeStyle=color('edge');c.lineWidth=1;c.beginPath();c.roundRect(tx-bw/2,ty-18,bw,36,9);c.fill();c.stroke()
    label(text,tx,ty,fg,14,600,null)
   }
   canvas.dataset.photos=loaded
   canvas.dataset.marks=badges
   canvas.dataset.zoom=z.toFixed(2)
   $('#zoom24').textContent=Math.round(z*100)+'%'
  }

  function size(){
   w=canvas.clientWidth;h=canvas.clientHeight
   const d=Math.min(devicePixelRatio,2)
   canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0)
   const span=includeSolo?1.28:1
   scaleX=w*(w<600?.427:.442)/span;scaleY=Math.max(78,(h-(h<310?64:108))*.484)/span
   // Maintain the same world coordinates at every width, including the five hub characters.
   if(clan.value&&!q.value)focusGroup()
   draw()
  }
  function zoom(k,x=w/2,y=h/2){
   const z=Math.min(15,Math.max(.7,cam.z*k))
   cam.x+=(x-w/2)*(1/cam.z-1/z)/scaleX;cam.y+=(y-h/2+(h<300?12:0))*(1/cam.z-1/z)/scaleY;cam.z=z;draw()
  }
  function pan(x,y){cam.x-=x/(scaleX*cam.z);cam.y-=y/(scaleY*cam.z);draw()}
  const tagAt=(x,y)=>tags.find(t=>Math.abs(t.x-x)<=t.bw/2&&Math.abs(t.y-y)<=14)
  function hit(x,y){
   const portrait=shown.find(n=>n.portrait&&Math.hypot(n.px-x,n.py-y)<=n.portrait+3)
   if(portrait)return portrait
   const label=boxes.find(([a,b,width])=>x>=a&&x<=a+width&&y>=b&&y<=b+21)
   if(label)return label[3]
   let best=15,node=null
   for(const n of shown){
    const d=Math.hypot(n.px-x,n.py-y)
    if(d<best){best=d;node=n}
   }
   return node
  }
  const controls=document.querySelectorAll('.mapControls button')
  controls[0].onclick=()=>zoom(1.5);controls[1].onclick=()=>zoom(1/1.5);controls[2].onclick=focusGroup
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-Math.sign(e.deltaY)*.18),e.offsetX,e.offsetY)}
  canvas.onkeydown=e=>{
   const f={ArrowLeft:()=>pan(50,0),ArrowRight:()=>pan(-50,0),ArrowUp:()=>pan(0,50),ArrowDown:()=>pan(0,-50),'+':()=>zoom(1.4),'=':()=>zoom(1.4),'-':()=>zoom(.7),Home:focusGroup,Enter:()=>locate(selected),Escape:()=>$('#atlasBack').click()}[e.key]
   if(f){e.preventDefault();f()}
  }
  const pointers=new Map()
  let moved=0
  canvas.onpointerdown=e=>{
   canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.offsetX,e.offsetY]);moved=pointers.size===1?0:10;hover=null
  }
  canvas.onpointermove=e=>{
   const x=e.offsetX,y=e.offsetY,prev=pointers.get(e.pointerId)
   if(!prev){const tag=tagAt(x,y);hover=tag?null:hit(x,y);canvas.style.cursor=tag||hover?'pointer':'grab';draw();return}
   const [a,b]=prev,otherPoint=[...pointers].find(([id])=>id!==e.pointerId)?.[1]
   if(otherPoint){
    const [u,v]=otherPoint
    zoom(Math.hypot(x-u,y-v)/Math.max(1,Math.hypot(a-u,b-v)),(u+a)/2,(v+b)/2)
   }
   pointers.set(e.pointerId,[x,y]);moved+=Math.hypot(x-a,y-b)
   if(moved>5)pan((x-a)/pointers.size,(y-b)/pointers.size)
  }
  canvas.onpointerup=e=>{
   pointers.delete(e.pointerId)
   if(moved>5)return
   const tag=tagAt(e.offsetX,e.offsetY)
   if(tag){selectCamp(tag.key===clan.value?'':tag.key);return}
   const n=hit(e.offsetX,e.offsetY)
   if(n){
    if(n===selected&&!clan.value&&!q.value&&n.links.some(match)){$('#inspect23 a')?.click();return}
    pick(n)
   }
  }
  canvas.onpointercancel=e=>pointers.delete(e.pointerId)
  canvas.onpointerleave=()=>{hover=null;draw()}
  const observer=new ResizeObserver(size),theme=new MutationObserver(draw)
  observer.observe(canvas);theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-skin']})
  function run(){
   if(!m.ready){placeClusters(m.all,m.edges);m.ready=true}
   $('#mapStatus').hidden=true;size()
  }
  populate();raf=requestAnimationFrame(run)
  return ()=>{disposed=true;photos.clear();marks.clear();observer.disconnect();theme.disconnect();cancelAnimationFrame(raf);cancelAnimationFrame(renderId)}
 }
 return {screen,center(v){focus=v;currentClan='';filter='';includeSolo=!proofsByPerson.has(v);cam={x:0,y:0,z:1}},selected:()=>typeof focus==='number'?focus:16,stop(){dispose?.();dispose=null}}
})()