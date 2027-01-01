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
const Atlas=(()=>{
 let model,dispose,focus=16,filter='',includeSolo=false,cam={x:0,y:0,z:1}
 function create(){
  const nodes=new Map(),edges=[],pairs=new Map()
  function ensure(id){
   if(!nodes.has(id)){
    const guest=typeof id==='string',name=guest?id:names[id]
    const aliases=guest?[]:[...alias[id],DB.cast[id].en,...(DB.cast[id].scoped||[])]
    nodes.set(id,{id,name,guest,npc:guest||DB.cast[id].npc,q:[name,...aliases].join(' ').toLowerCase(),links:[],x:0,y:0,u:0,v:0})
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
  const connected=all.filter(n=>n.links.length)
  connected.forEach((n,i)=>{
   const angle=i*2.399963,r=12*Math.sqrt(i)
   n.x=r*Math.cos(angle);n.y=r*Math.sin(angle)
  })
  return {all,connected,edges,nodes,tick:0}
 }
 // Deterministic spring layout, cached across views. Filters never displace nodes.
 function step({connected:ns,edges,tick}){
  const alpha=1-tick/158
  for(let i=0;i<ns.length;i++){
   const a=ns[i]
   for(let j=i+1;j<ns.length;j++){
    const b=ns[j],x=a.x-b.x,y=a.y-b.y,d=x*x+y*y
    const k=(d<350?42:10)/(d+1)
    a.u+=x*k;a.v+=y*k;b.u-=x*k;b.v-=y*k
   }
  }
  for(const {src:a,dst:b} of edges){
   const x=b.x-a.x,y=b.y-a.y,d=Math.sqrt(x*x+y*y)||1
   const k=.18*(1-24/d)
   a.u+=x*k;a.v+=y*k;b.u-=x*k;b.v-=y*k
  }
  for(const n of ns){
   const scale=.58/Math.sqrt(1+n.links.length)
   n.u=(n.u-.038*n.x)*scale;n.v=(n.v-.038*n.y)*scale
   n.x+=Math.max(-32,Math.min(32,n.u))*alpha
   n.y+=Math.max(-32,Math.min(32,n.v))*alpha
  }
 }
 function complete(m){
  const rx=Math.max(...m.connected.map(n=>Math.abs(n.x))),ry=Math.max(...m.connected.map(n=>Math.abs(n.y)))
  // Spread the dense core without rotating clusters. Repel any remaining overlaps.
  const dist=n=>Math.hypot(n.x/rx,n.y/ry)
  const ordered=m.connected.slice().sort((a,b)=>dist(a)-dist(b))
  ordered.forEach((n,i)=>{
   const radius=dist(n)||.001
   const k=(.74*Math.sqrt((i+.5)/ordered.length)+.26*radius)/radius
   n.x*=k/rx;n.y*=k/ry
  })
  for(let pass=0;pass<10;pass++)for(let i=0;i<ordered.length;i++){
   const n=ordered[i]
   for(let j=0;j<i;j++){
    const a=ordered[j],x=n.x-a.x,y=n.y-a.y,d=x*x+y*y
    if(d>.004)continue
    const k=Math.max(0,(.042+.001*Math.min(22,n.links.length+a.links.length))/Math.sqrt(d||1)-1)*.43
    a.x-=x*k;a.y-=y*k;n.x+=x*k;n.y+=y*k
   }
  }
  const solo=m.all.filter(n=>!n.links.length)
  solo.forEach((n,i)=>{
   const angle=2*Math.PI*i/solo.length
   n.x=Math.cos(angle)*1.13;n.y=Math.sin(angle)*1.13
  })
 }
 function screen(){
  model??=create()
  queueMicrotask(()=>{if($('#graphCanvas'))dispose=mount(model)})
  return networkTitle(null)+`<div class="atlas">
  <div class="graphTools"><label>${icon('search')}<input type="search" id="atlasQ" placeholder="이름 또는 이명 검색" aria-label="전체 그래프 인물 검색" autocomplete="off"></label>
  <select id="edges23" aria-label="연결 종류"><option value="">모든 관계</option>${Object.entries(proofKinds).map(([k,t])=>`<option value="${k}">${t}</option>`).join('')}</select>
  <label><input type="checkbox" id="solos23">연결 없는 인물 포함</label></div>
  <div class="atlasSplit"><section class="mapStage"><div class="mapCaption"><b id="atlasCount"></b><span>오퍼레이터</span><span>NPC · 기타</span></div>
  <canvas tabindex="0" id="graphCanvas" aria-label="전체 인물 그래프. 방향키로 이동, 더하기와 빼기로 확대 및 축소, 홈 키로 초기화"></canvas>
  <div id="mapStatus" role="status">관계 배치 중…</div>
  <div class="mapControls">${btn('','＋','','확대')}${btn('','−','','축소')}${btn('',shellIcon('M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M8 8h8v8H8Z'),'','화면 맞춤')}</div></section>
  <aside class="atlasInfo"><div id="inspect23" aria-live="polite"></div><div id="graphIndex" data-scroll-region></div></aside></div></div>`
 }
 function mount(m){
  const canvas=$('#graphCanvas'),ctx=canvas.getContext('2d'),q=$('#atlasQ'),kind=$('#edges23'),solo=$('#solos23')
  let w,h,scaleX,scaleY,raf,hover=null,renderId,shown=[],edges=[],active,near,results=[],selected,indexLimit=50
  const other=(e,n)=>e.src===n?e.dst:e.src
  const match=e=>!filter||e.kinds.has(filter)
  const describe=e=>e.kinds.get(filter)||e.kinds.values().next().value
  const count=n=>n.links.filter(match).length
  const reset=()=>{cam={x:0,y:0,z:1};draw()}
  const locate=n=>{cam={x:n.x,y:n.y,z:Math.max(cam.z,3)};draw()}
  const el=$('#graphIndex'),split=$('.atlasSplit')
  let boxes=[]
  function inspect(n){
   selected=n;focus=n.id
   near=new Set(n.links.filter(match).map(e=>other(e,n)))
   const dest=n.guest?(near.size?relationURL(n.links.find(match)):null):'rel/'+n.id
   $('#inspect23').innerHTML=`<div>${n.guest?'':face(n.id)}<div><b>${esc(n.name)}</b><small>${near.size}명과 연결</small></div></div>`+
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
   if(term){
    results=shown.filter(n=>n.q.includes(term)).sort((a,b)=>Number(b.name.toLowerCase()===term)-Number(a.name.toLowerCase()===term))
    list=results.map(n=>[n,count(n)+'명'])
   }else{
    list=selected.links.filter(match).map(e=>[other(e,selected),describe(e),e])
    results=list.map(([n])=>n)
   }
   const scroll=more?el.scrollTop:0
   el.innerHTML='<h3>'+(term?'검색 결과 '+list.length:'연결 인물')+'</h3>'+list.slice(0,indexLimit).map(([n,label,e],i)=>
    `<div><button data-idx="${i}" aria-pressed="${selected===n}"><b>${esc(n.name)}</b><small>${esc(label)}</small></button>${e?link(relationURL(e),'<span>근거</span>'+icon('chevron-right'),'toLocal'):''}</div>`).join('')+
    (!list.length?'<p>일치하는 인물이 없습니다.</p>':list.length>indexLimit?'<button id="more23">더 보기</button>':'')
   el.scrollTop=scroll
  }
  function pick(n){
   q.blur();q.value='';hover=null;inspect(n);locate(n)
   if(w<650)canvas.scrollIntoView({block:'center'})
  }
  function populate(){
   filter=kind.value;includeSolo=solo.checked
   edges=m.edges.filter(match)
   shown=m.all.filter(n=>includeSolo||n.links.some(match))
   active=new Set(shown)
   $('#atlasCount').textContent=shown.length.toLocaleString('ko')+'명　·　'+edges.length.toLocaleString('ko')+'쌍'
   hover=null
   inspect(active.has(m.nodes.get(focus))?m.nodes.get(focus):shown[0])
  }
  kind.value=filter;solo.checked=includeSolo
  kind.onchange=solo.onchange=()=>{populate();reset()}
  q.oninput=()=>{indexLimit=50;index();draw()
   if(q.value.trim()&&results.length===1)locate(results[0]);else reset()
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
  function paint(){
   renderId=0
   if(m.tick<156||!w||!h)return
   const style=getComputedStyle(canvas)
   const color=k=>style.getPropertyValue('--'+k).trim(),opDot=color('opDot'),npcDot=color('npcDot')
   const wire=color('wire'),ink=color('ink'),base=color('base'),accent=color('accent')
   ctx.clearRect(0,0,w,h)
   const term=q.value.trim(),searching=term.length>0
   const focusNode=hover||selected
   const adjacent=hover?new Set(hover.links.filter(match).map(e=>other(e,hover))):near
   const lit=new Set(searching?results:[...adjacent,focusNode])
   const zoom=cam.z
   for(const n of shown){
    n.px=w/2+(n.x-cam.x)*scaleX*zoom;n.py=h/2+(n.y-cam.y)*scaleY*zoom
    n.radius=(Math.min(8,1.35+Math.sqrt(n.links.length)*.59))*Math.min(1.85,Math.sqrt(zoom))*Math.min(1,w/620)
   }
   for(const strong of [false,true]){
    ctx.beginPath()
    for(const {src:a,dst:b} of edges){
     if((searching?lit.has(a)||lit.has(b):a===focusNode||b===focusNode)!==strong)continue
     ctx.moveTo(a.px,a.py);ctx.lineTo(b.px,b.py)
    }
    ctx.globalAlpha=strong?.69:searching||hover?.12:.32;ctx.strokeStyle=strong?accent:wire
    ctx.lineWidth=strong?1.35:.8;ctx.stroke()
   }
   const labels=boxes=[],candidates=[]
   for(const n of shown){
    if(n.px<-18||n.py<-18||n.px>w+18||n.py>h+18)continue
    const hot=lit.has(n)
    ctx.globalAlpha=hot?1:searching||hover?.33:.85
    ctx.beginPath()
    ctx.arc(n.px,n.py,Math.max(hot?3:1.25,n.radius),0,Math.PI*2)
    ctx.fillStyle=hot?accent:n.npc?npcDot:opDot;ctx.fill()
    if(n===focusNode||n===selected){
     ctx.strokeStyle=base;ctx.lineWidth=2;ctx.stroke()
     ctx.beginPath();ctx.arc(n.px,n.py,Math.max(n.radius,4)+4,0,Math.PI*2)
     ctx.strokeStyle=accent;ctx.lineWidth=1.6;ctx.stroke()
    }
    if(n===focusNode||hot&&(hover||searching||zoom>1.4)||!searching&&!hover&&(n.links.length>=28/zoom||zoom>4))candidates.push(n)
   }
   ctx.globalAlpha=1;ctx.font='600 13px "Malgun Gothic",sans-serif';ctx.textAlign='center'
   candidates.sort((a,b)=>Number(b===focusNode)-Number(a===focusNode)||Number(lit.has(b))-Number(lit.has(a)))
   for(const n of candidates){
    const width=ctx.measureText(n.name).width+14
    const x=Math.max(2,Math.min(w-width-2,n.px-width/2)),y=Math.max(0,Math.min(h-21,n.py+(n.py>h-42?-n.radius-30:n.radius+7)))
    if(labels.some(([a,b,c])=>x<a+c+5&&a<x+width+5&&Math.abs(y-b)<25))continue
    if(labels.length>=Math.max(3,Math.floor(w*h/41000*Math.min(4,zoom))))break
    labels.push([x,y,width,n])
    ctx.fillStyle=n===focusNode?accent:base
    ctx.beginPath();ctx.roundRect(x,y,width,21,5);ctx.fill()
    ctx.fillStyle=n===focusNode?color('tagInk'):ink
    ctx.fillText(n.name,x+width/2,y+15)
   }
  }
  function size(){
   w=canvas.clientWidth;h=canvas.clientHeight
   const d=Math.min(devicePixelRatio,2)
   canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0)
   scaleX=Math.max(1,(w-16)/2.31);scaleY=Math.max(1,(h-22)/2.31)
   draw()
  }
  function zoom(k,x=w/2,y=h/2){
   const z=Math.min(15,Math.max(.7,cam.z*k))
   cam.x+=(x-w/2)*(1/cam.z-1/z)/scaleX;cam.y+=(y-h/2)*(1/cam.z-1/z)/scaleY;cam.z=z;draw()
  }
  function pan(x,y){cam.x-=x/(scaleX*cam.z);cam.y-=y/(scaleY*cam.z);draw()}
  function hit(x,y){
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
    if(n===selected&&n.links.some(match)){$('#inspect23 a').click();return}
    q.value='';hover=null;inspect(n)
    if(w<650)canvas.scrollIntoView({block:'center'})
   }
  }
  canvas.onpointercancel=e=>pointers.delete(e.pointerId)
  canvas.onpointerleave=()=>{hover=null;draw()}
  const observer=new ResizeObserver(size),theme=new MutationObserver(draw)
  observer.observe(canvas);theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-skin']})
  function run(){
   const end=performance.now()+12
   while(m.tick<156&&performance.now()<end){step(m);m.tick++}
   if(m.tick<156){raf=requestAnimationFrame(run);return}
   if(!m.ready){complete(m);m.ready=true}
   $('#mapStatus').hidden=true;size()
  }
  populate();run()
  return ()=>{observer.disconnect();theme.disconnect();cancelAnimationFrame(raf);cancelAnimationFrame(renderId)}
 }
 return {screen,center(v){focus=v;filter='';includeSolo=!proofsByPerson.has(v);cam={x:0,y:0,z:1}},selected:()=>typeof focus==='number'?focus:16,stop(){dispose?.();dispose=null}}
})()