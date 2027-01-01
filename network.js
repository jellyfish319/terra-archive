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
function factionTag(key){
 return '<span class="clanTag" style="--dayClan:'+factionColor(key)+';--nightClan:'+factionColor(key,true)+'">'+esc(nationName(key))+'</span>'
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
  if(!n.links.length)continue
  if(!groups.has(n.anchor))groups.set(n.anchor,{key:n.anchor,members:[],links:new Map()})
  n.cluster=groups.get(n.anchor);n.cluster.members.push(n)
 }
 for(const {src:a,dst:b} of edges){
  if(a.cluster===b.cluster)continue
  for(const [s,t] of [[a.cluster,b.cluster],[b.cluster,a.cluster]])s.links.set(t,1+(s.links.get(t)||0))
 }
 // Pack related communities close together, leaving space for the paths between them.
 const placed=[]
 for(const g of [...groups.values()].sort((a,b)=>b.members.length-a.members.length)){
  const r=g.r=1.06*Math.sqrt(g.members.length)+.85
  let best=Infinity
  function test(x,y){
   let score=1.7*Math.hypot(x,y*1.35)
   for(const p of placed){
    const d=Math.hypot(x-p.x,y-p.y)
    if(d<r+p.r-.01)return
    score+=Math.log1p(g.links.get(p)||0)*(d-p.r-r)*.13
   }
   if(score<best){best=score;g.x=x;g.y=y}
  }
  if(!placed.length)test(0,0)
  for(const p of placed)for(let j=0;j<72;j++){
   const a=j*Math.PI/36
   test(p.x+(p.r+r)*Math.cos(a),p.y+(p.r+r)*Math.sin(a))
  }
  placed.push(g)
  g.members.sort((a,b)=>Number(!!b.camp)-Number(!!a.camp)||b.links.length-a.links.length)
  g.members.forEach((n,i)=>{
   const angle=2.39996*i+.113*placed.length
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
    const gravity=.025+(n.camp ? .015 : 0)+Math.max(0,d-g.r+1)*.13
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
 const linked=all.filter(n=>n.links.length)
 for(const axis of ['x','y']){
  const coords=linked.map(n=>n[axis]),min=Math.min(...coords),max=Math.max(...coords)
  for(const n of linked)n[axis]=1.92*((n[axis]-min)/(max-min||1)-.5)
 }
 const solo=all.filter(n=>!n.links.length)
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
 function create(){
  const nodes=new Map(),edges=[],pairs=new Map()
  function ensure(id){
   if(!nodes.has(id)){
    const guest=typeof id==='string',name=guest?id:names[id]
    const aliases=guest?[]:[...alias[id],DB.cast[id].en,...(DB.cast[id].scoped||[])]
    nodes.set(id,{id,name,camp:affiliation(id),guest,npc:guest||DB.cast[id].npc,q:[name,...aliases].join(' ').toLowerCase(),links:[],x:0,y:0,u:0,v:0})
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
  <select id="edges23" aria-label="연결 종류"><option value="">모든 관계</option>${Object.entries(proofKinds).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select>
  <button type="button" class="clanSelect" id="clan24" aria-haspopup="dialog"><i></i><span>모든 진영</span>${icon('chevron-down')}</button>
  <label><input type="checkbox" id="solos23">연결 없는 인물 포함</label></div>
  <div class="atlasSplit"><section class="mapStage"><div class="mapCaption"><b id="atlasCount"></b><div id="mapKey"></div></div>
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
  const count=n=>n.links.filter(match).length
  const reset=()=>{hover=null;cam={x:0,y:0,z:1};draw()}
  const focusGroup=()=>{
   if(!clan.value||!results.length||!m.ready)return reset()
   const xs=results.map(p=>p.x),ys=results.map(p=>p.y)
   const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2
   const z=Math.min(7,1.7/Math.max(.2,Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)))
   cam={x,y,z:Math.max(1,z)};draw()
  }
  const locate=n=>{cam={x:n.x,y:n.y,z:Math.max(cam.z,4.2)};draw()}
  const el=$('#graphIndex'),split=$('.atlasSplit')
  let boxes=[]
  function inspect(n){
   selected=n;focus=n.id
   near=new Set(n.links.filter(match).map(e=>other(e,n)))
   const dest=n.guest?(near.size?relationURL(n.links.find(match)):null):'rel/'+n.id
   $('#inspect23').innerHTML=`<div>${face(n.id)}<div><b>${esc(n.name)}</b>${factionTag(n.camp)}<small>${near.size}명과 연결</small></div></div>`+
    (near.size?link(dest,(n.guest?'관계 근거 보기':'인물 관계도 보기')+icon('arrow-right'),'toLocal'):n.guest?'':link('person/'+n.id,'인물 도감 열기 ↗'))
   indexLimit=50;index();draw()
  }
  function relationURL(e){
   const j=e.dst.id
   const reverse=!e.dst.guest&&e.dst===selected
   return 'rel/'+(reverse?j:e.src.id)+'/'+Object.keys(proofKinds).indexOf(filter||e.kinds.keys().next().value)+'/'+(e.dst.guest?'g'+encodeURIComponent(j):reverse?e.src.id:j)
  }
  function index(more=false){
   const term=q.value.trim().toLowerCase()
   split.classList.toggle('finding',!!term)
   let list
   if(term||clan.value){
    results=shown.filter(n=>(!clan.value||(n.camp||'none')===clan.value)&&n.q.includes(term)).sort((a,b)=>Number(b.name.toLowerCase()===term)-Number(a.name.toLowerCase()===term))
    list=results.map(n=>[n,nationName(n.camp)+' · '+count(n)+'명'])
   }else{
    list=selected.links.filter(match).map(e=>[other(e,selected),describe(e),e])
    results=list.map(([n])=>n)
   }
   const scroll=more?el.scrollTop:0
   el.innerHTML='<h3>'+(term||clan.value?'검색 결과 '+list.length:'연결 인물')+'</h3>'+list.slice(0,indexLimit).map(([n,label,e],i)=>
    `<div><button data-idx="${i}" aria-pressed="${selected===n}"><i aria-hidden="true" title="${esc(nationName(n.camp))}" style="${portraitStyle(n.id)}"></i><b>${esc(n.name)}</b><small>${esc(label)}</small></button>${e?link(relationURL(e),'<span>근거</span>'+icon('chevron-right'),'toLocal'):''}</div>`).join('')+
    (!list.length?'<p>일치하는 인물이 없습니다.</p>':list.length>indexLimit?'<button id="more23">더 보기</button>':'')
   el.scrollTop=scroll
  }
  function pick(n){
   q.blur();q.value='';clearClan();hover=null;inspect(n);locate(n)
   if(w<650)canvas.scrollIntoView({block:'center'})
  }
  function populate(){
   filter=kind.value;includeSolo=solo.checked
   edges=m.edges.filter(match)
   shown=m.all.filter(n=>includeSolo||n.links.some(match))
   active=new Set(shown)
   $('#atlasCount').textContent=shown.length.toLocaleString('ko')+'명　·　'+edges.length.toLocaleString('ko')+'쌍'
   const totals=new Map()
   for(const n of shown)totals.set(n.camp,(totals.get(n.camp)||0)+1)
   const top=[...totals].filter(([k])=>k).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k])=>k)
   $('#mapKey').innerHTML=[...top,''].map(factionTag).join('')
   hover=null
   inspect(active.has(m.nodes.get(focus))?m.nodes.get(focus):shown[0])
  }
  function legend(){
   currentClan=clan.value
   clan.querySelector('span').textContent=currentClan?nationName(currentClan):'모든 진영'
   clan.setAttribute('aria-label','진영 선택 · '+clan.querySelector('span').textContent)
   clan.style.cssText='--dayClan:'+factionColor(currentClan)+';--nightClan:'+factionColor(currentClan,true)
   clan.classList.toggle('filtered',!!currentClan)
  }
  function clearClan(){clan.value='';legend()}
  clan.value=currentClan;legend()
  clan.onclick=()=>{
   const totals=new Map()
   for(const n of shown)totals.set(n.camp,(totals.get(n.camp)||0)+1)
   const keys=[...totals.keys()].sort((a,b)=>totals.get(b)-totals.get(a)||nationName(a).localeCompare(nationName(b),'ko'))
   const option=(k,label,count)=>`<button type="button" data-camp="${k}" aria-pressed="${k===clan.value}">${label}<small>${count}</small></button>`
   openBox('<h2 id="campHead">진영별 보기</h2><div class="campPicker">'+option('','모든 진영',shown.length)+keys.map(k=>option(k||'none',factionTag(k),totals.get(k))).join('')+'</div>')
   dlg.querySelector('.campPicker').onclick=e=>{
    const item=e.target.closest('button')
    if(!item)return
    clan.value=item.dataset.camp;dlg.close();clan.focus({preventScroll:true});clan.onchange()
   }
   dlg.querySelector('[aria-pressed=true]')?.focus()
  }
  clan.onchange=()=>{
   legend();indexLimit=50;q.value='';hover=null;index();focusGroup()
  }
  kind.value=filter;solo.checked=includeSolo
  kind.onchange=solo.onchange=()=>{populate();if(clan.value&&!results.length&&!q.value){clearClan();index()}focusGroup()}
  q.oninput=()=>{indexLimit=50;index();draw()
   if(q.value.trim()&&results.length===1)locate(results[0]);else focusGroup()
  }
  q.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&results.length)pick(results[0])}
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
   if(!m.ready||!w||!h)return
   const style=getComputedStyle(canvas),night=document.documentElement.dataset.skin==='night'
   const color=k=>style.getPropertyValue('--'+k).trim()
   const wire=color('wire'),ink=color('ink'),base=color('base'),accent=color('accent'),paper=color('graph')
   const zoom=cam.z,term=q.value.trim(),searching=term.length>0||!!clan.value
   const focusNode=hover||selected
   const lit=new Set(searching?results:hover?[hover,...hover.links.filter(match).map(e=>other(e,hover))]:[...near,selected])
   const small=w<530,visible=[],portraits=[]
   ctx.clearRect(0,0,w,h)
   for(const n of shown){
    n.px=w/2+(n.x-cam.x)*scaleX*zoom;n.py=h/2+(n.y-cam.y)*scaleY*zoom
    n.radius=(Math.min(6.4,1.55+Math.sqrt(n.links.length)*.61))*Math.min(1.9,Math.sqrt(zoom))*(small?.83:1)
    n.tint=factionColor(n.camp,night)
    n.hot=lit.has(n)
    n.portrait=0
    if(n.px>=-65&&n.py>=-65&&n.px<w+65&&n.py<h+65)visible.push(n)
   }
   const priority=n=>n===focusNode&&(!searching||n.hot)?1e6:n===selected&&!searching?1e5:(searching&&n.hot?1e4:0)+(n.hot&&zoom>1.25?180:0)+(n.camp?12:0)+n.links.length
   visible.sort((a,b)=>priority(b)-priority(a))
   const at=(n,x,y)=>Math.hypot(n.px-x,n.py-y)
   const blocked=(x,y,r)=>x+r>w-226&&y+r>h-62
   const seen=new Set()
   for(const n of visible){
    const main=n===focusNode||n===selected
    if(searching&&!n.hot)continue
    if(n.guest&&!guestSprites.has(n.id)&&!main&&!(searching&&results.length===1))continue
    const center=main&&!searching||searching&&n.hot&&results.length===1
    if(!center&&zoom<1.35&&(portraits.length>=(small?3:7)||!n.camp||seen.has(n.camp)||n.links.length<7))continue
    if(!center&&(blocked(n.px,n.py,28)||n.px<15||n.py<15||n.px>w-15||n.py>h-15))continue
    const radius=center?Math.min(49,(small?16:21)+zoom*5):Math.min(38,(small?9:11)+zoom*3.6)
    const gap=zoom<1.35?(small?62:92):zoom<2?27:12
    if(portraits.some(p=>at(p,n.px,n.py)<radius+p.portrait+gap))continue
    // Keep the label below an earlier, more relevant portrait unobstructed.
    if(portraits.some(p=>n.py>p.py&&n.py-p.py<p.portrait+radius+34&&Math.abs(n.px-p.px)<radius+Math.min(90,16+p.name.length*8)))continue
    n.portrait=radius;portraits.push(n);seen.add(n.camp)
   }
   // Draw long and short ties separately so that distant links recede.
   for(const layer of [0,1,2]){
    ctx.beginPath()
    for(const {src:a,dst:b} of edges){
     const highlighted=searching?a.hot&&b.hot:a===focusNode||b===focusNode
     if((highlighted?2:a.cluster===b.cluster?1:0)!==layer)continue
     const dx=b.px-a.px,dy=b.py-a.py
     const bend=Math.min(.115,55/(Math.hypot(dx,dy)||1))
     ctx.moveTo(a.px,a.py)
     ctx.quadraticCurveTo(a.px+dx*.5-dy*bend,a.py+dy*.5+dx*bend,b.px,b.py)
    }
    ctx.globalAlpha=layer===2?(hover||zoom>1.4?.77:.38):(searching||hover?.1:layer?.44:.19)
    ctx.lineWidth=layer===2?1.35:layer?.9:.65
    ctx.strokeStyle=layer===2?focusNode.tint:wire;ctx.stroke()
   }
   for(const n of visible){
    if(n.portrait)continue
    ctx.globalAlpha=n.hot?1:searching||hover?.2:n.camp?.93:.66
    ctx.beginPath();ctx.arc(n.px,n.py,n.guest?Math.max(2,n.radius):n.radius,0,2*Math.PI)
    ctx.fillStyle=n.tint;ctx.fill()
   }
   ctx.globalAlpha=1
   const circle=(x,y,r,c)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
   let loaded=0
   for(const n of portraits){
    const x=n.px,y=n.py,r=n.portrait
    const img=photo(n)
    const primary=n===selected||n===hover
    if(primary){ctx.globalAlpha=.16;circle(x,y,r+11,n.tint);ctx.globalAlpha=1}
    circle(x,y,r+5,base);circle(x,y,r+(primary?3.6:2.2),n.tint);circle(x,y,r,base)
    ctx.save();ctx.clip()
    if(img?.complete&&img.naturalWidth){
     const [cx,cy,width]=DB.cast[n.id]?.focus||[.5,.5,1]
     const side=img.naturalWidth*width
     ctx.drawImage(img,img.naturalWidth*cx-side/2,img.naturalHeight*cy-side/2,side,side,x-r,y-r,2*r,2*r)
     loaded++
    }else{
     circle(x,y,r,paper)
     ctx.save()
     ctx.translate(x,y);ctx.scale(r/16,r/16);ctx.lineWidth=1.65;ctx.strokeStyle=ink
     ctx.beginPath();ctx.arc(0,-5,4.4,0,2*Math.PI);ctx.stroke()
     ctx.beginPath();ctx.ellipse(0,10,9,7,0,Math.PI,2*Math.PI);ctx.stroke()
     ctx.restore()

    }
    ctx.restore()
   }
   canvas.dataset.photos=loaded
   canvas.dataset.zoom=zoom.toFixed(2)
   const labels=boxes=[]
   ctx.font='600 13px "Malgun Gothic",sans-serif';ctx.textAlign='center'
   for(const n of portraits){
    const width=Math.min(w-6,ctx.measureText(n.name).width+16)
    const x=Math.max(2,Math.min(w-width-2,n.px-width/2))
    const y=[n.py+n.portrait+6,n.py-n.portrait-28].find(y=>y>1&&y<h-21&&!blocked(x+width,y+21,0)
      &&!labels.some(([a,b,c])=>x<a+c+4&&a<x+width+4&&Math.abs(y-b)<24)
      &&!portraits.some(p=>p!==n&&at(p,Math.min(x+width,Math.max(x,p.px)),Math.min(y+21,Math.max(y,p.py)))<p.portrait+3))
    if(y==null)continue
    labels.push([x,y,width,n])
    ctx.fillStyle=n===focusNode?ink:base
    ctx.beginPath();ctx.roundRect(x,y,width,21,7);ctx.fill()
    ctx.fillStyle=n===focusNode?base:ink
    ctx.fillText(n.name,x+width/2,y+15,width-6)
   }
   $('#zoom24').textContent=Math.round(zoom*100)+'%'
  }

  function size(){
   w=canvas.clientWidth;h=canvas.clientHeight
   const d=Math.min(devicePixelRatio,2)
   canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0)
   const span=includeSolo?2.64:2.08
   scaleX=Math.max(1,(w-32)/span);scaleY=Math.max(1,(h-44)/span)
   draw()
  }
  function zoom(k,x=w/2,y=h/2){
   const z=Math.min(15,Math.max(.7,cam.z*k))
   cam.x+=(x-w/2)*(1/cam.z-1/z)/scaleX;cam.y+=(y-h/2)*(1/cam.z-1/z)/scaleY;cam.z=z;draw()
  }
  function pan(x,y){cam.x-=x/(scaleX*cam.z);cam.y-=y/(scaleY*cam.z);draw()}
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
  controls[0].onclick=()=>zoom(1.5);controls[1].onclick=()=>zoom(1/1.5);controls[2].onclick=reset
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-Math.sign(e.deltaY)*.18),e.offsetX,e.offsetY)}
  canvas.onkeydown=e=>{
   const f={ArrowLeft:()=>pan(50,0),ArrowRight:()=>pan(-50,0),ArrowUp:()=>pan(0,50),ArrowDown:()=>pan(0,-50),'+':()=>zoom(1.4),'=':()=>zoom(1.4),'-':()=>zoom(.7),Home:reset,Enter:()=>locate(selected)}[e.key]
   if(f){e.preventDefault();f()}
  }
  const pointers=new Map()
  let moved=0
  canvas.onpointerdown=e=>{
   canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.offsetX,e.offsetY]);moved=pointers.size===1?0:10;hover=null
  }
  canvas.onpointermove=e=>{
   const x=e.offsetX,y=e.offsetY,prev=pointers.get(e.pointerId)
   if(!prev){hover=hit(x,y);canvas.style.cursor=hover?'pointer':'grab';draw();return}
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
   const n=hit(e.offsetX,e.offsetY)
   if(n){
    if(n===selected&&!clan.value&&!q.value&&n.links.some(match)){$('#inspect23 a').click();return}
    q.value='';clearClan();hover=null;inspect(n);if(cam.z<2)locate(n)
    if(w<650)canvas.scrollIntoView({block:'center'})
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
  return ()=>{disposed=true;photos.clear();observer.disconnect();theme.disconnect();cancelAnimationFrame(raf);cancelAnimationFrame(renderId)}
 }
 return {screen,center(v){focus=v;currentClan='';filter='';includeSolo=!proofsByPerson.has(v);cam={x:0,y:0,z:1}},selected:()=>typeof focus==='number'?focus:16,stop(){dispose?.();dispose=null}}
})()