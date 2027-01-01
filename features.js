const classes={CASTER:'캐스터',WARRIOR:'가드',MEDIC:'메딕',PIONEER:'뱅가드',SNIPER:'스나이퍼',SPECIAL:'스페셜리스트',SUPPORT:'서포터',TANK:'디펜더'}
function selectCamp(i,key){
 go('world/'+key)
}
function badge(p,i){
 const [key,no,job,sub]=dossier[p]||[]
 return `<div class="idBand">${key?btn("selectCamp("+i+",'"+key+"')",pic('logo_'+key,'camp'),'campJump',camps[key]+' 인물 보기'):''}<span><small>${group(i)}${no?'　 /　 '+no:''}</small><strong>${camps[key]||''}</strong></span>${job?'<span class="job">'+pic('sub_'+sub+'_icon')+classes[job]+'</span>':''}</div>`
}
st.portraits??={}
function portraitKey(i){return i===16?DB.forms[st.form]:DB.people[i]}
function pinPortrait(k){const p=portraitKey(a);if(st.portraits[p]===k)delete st.portraits[p];else st.portraits[p]=k;save();render()}
function pinButton(k){return btn("pinPortrait('"+k+"')",st.portraits[portraitKey(a)]===k?'기본 일러스트로 복원':'프로필에 적용','applyArt')}
const byId=new Map(S.map(s=>[s.id,s]))
const chronology=[...E].filter(e=>e.date>0).sort((x,y)=>x.date-y.date)
const seaPhases=['보물을 둘러싼 만남','살비엔토의 노랫소리','황금의 대함대와 마지막 항해','에기르로 향하는 길','이베리아의 바다와 쏜즈']
const nearPhases=['기사 경기 예선','대회 전후의 회상','토너먼트와 후일담','영지를 떠난 뒤']
function jumpYear(y){
 const target=document.querySelector('[data-year="'+y+'"]')
 if(!target)return
 target.scrollIntoView({block:'start'})
 target.querySelector('a').focus({preventScroll:true})
}
function syncReturn(){
 const top=$('.returnTop')
 if(top)top.hidden=window.scrollY<140
}
function returnTop(){
 window.scrollTo(0,0)
 $('.timeTabs .on').focus({preventScroll:true})
}
let timeGroup='sea'
function timeline(g){
 if(g==='world')return terraTime(b)
 const release=g==='release'
 if(!Object.hasOwn(routes,g))g=timeGroup
 if(!release)timeGroup=g
 const tabs='<div class="switches timeTabs">'+link('time/'+timeGroup,'서사별',release?'':'on')+link('time/world','세계관 사건')+link('time/release','한국 서버 공개순',release?'on':'')+'</div>'
 const order=release?chronology.filter(e=>['main','event','mini'].includes(e.kind)).map(e=>e.i):routes[g]
 const years=[...new Set(order.map(k=>dateOf(k).slice(0,4)))]
 const rail=release?'<div class="years">'+years.map(y=>btn("jumpYear("+y+")",y)).join('')+'</div>':lineMenu(true)
 const events=order.map((k,i)=>{
  const s=list(k)[0],date=dateOf(k)
  const phase=g==='sea'?seaPhases[i]:g==='near'?nearPhases[i]:null
  const info=release?'':phase||''
  return `<section data-year="${date.slice(0,4)}" class="milestone"><b>${release?date:String(i+1).padStart(2,'0')}</b>${link('event/'+k,preview(k)+'<div><small>'+labels[E[k].kind]+'　/　'+(release?s.code:date)+'</small><h3>'+eTitle(k)+'</h3><em>'+info+'</em></div>'+icon('chevron-right'))}</section>`
 }).join('')
 if(!release)queueMicrotask(()=>{
  const selected=$('.timeBoard [data-line="'+g+'"]')
  if(selected){selected.classList.add('on');selected.setAttribute('aria-current','page');centerLine()}
 })
 const detail=!release&&g==='near'?nearTimeline():''
 return tabs+'<div class="'+(release?'releaseList':'board timeBoard')+'">'+rail+'<section>'+head('CHRONOLOGY',release?'한국 서버 공개 순서':linesOfStory[g][1])+'<div class="chronicle">'+events+'</div>'+detail+'</section></div><button class="returnTop" onclick="returnTop()" hidden>↑ 맨 위로</button>'
}
function personalTime(v){
 const items=[]
 for(const e of E){
  const owned=e.kind==='record'&&e.owner!=null&&identity(e.owner)===v
  const scenes=list(e.i).flatMap(s=>{
   const hit=s.byActor.get(v)
   if(!hit&&!owned)return []
   const n=hit?.direct[0]??hit?.shown[0]??0
   return [{s,n,label:hit?.direct.length?'대사':hit?'장면 등장':'개인 레코드'}]
  })
  if(!scenes.length)continue
  const parent=E[e.parent]||e
  const group=linesOfStory[parent.group]?.[1]||labels[e.kind]
  const date=e.date>0?e.date:0
  const html=`<details class="chapterLine"><summary>${preview(e.i)}<span><small>${dateOf(e.i)}　${esc(group)}</small>${eTitle(e.i)}</span></summary>${scenes.map(({s,n,label})=>row(s,n,label+'　'+s.lines[n][1])).join('')}</details>`
  items.push({date,html,id:e.i,scenes})
 }
 if(!items.length)return head('CHRONOLOGY','개인 연표')+'<p>공개된 장면이 없습니다.</p>'
 const appearances=new Map(items.flatMap(o=>o.scenes.map(({s})=>[s.num,s.byActor.get(v)])))
 // Keep a narrative time anchor separate from the character's own dialogue.
 const milestones=[],context=[]
 for(const r of dated){
  const hit=appearances.get(r.k)
  if(!hit)continue
  const script=S[r.k],lines=script.lines
  const near=arr=>arr.reduce((best,j)=>best==null||Math.abs(j-r.line)<Math.abs(best-r.line)?j:best,null)
  const anchor=near(hit.direct)??near(hit.shown)
  if(anchor==null)continue
  const verified=v===0&&['level_act13d5_08_end','level_act13side_04_end','level_act13side_10_end','level_main_01-01_beg'].includes(script.id)
  const named=alias[v].some(a=>a.length>=2&&a!=='???'&&[r.title,r.note].some(t=>t.includes(a)))
  const close=Math.abs(r.line-anchor)<=10&&lines.slice(Math.min(anchor,r.line),Math.max(anchor,r.line)+1).every(row=>row[2]===lines[anchor][2])
  // Material encountered in a story (e.g. history or a play) does not date its cast.
  const background=['역사','기록','극중극'].includes(r.branch)
  const direct=verified||(!background&&named&&close&&hit.direct.length>0)
  const section=direct?milestones:context
  section.push({...r,personal:{anchor,spoken:!!hit.direct.length}})
 }
 const orderedDates=arr=>arr.sort((a,b)=>a.order-b.order).map(dateRow).join('')
 const moments=orderedDates(milestones)+(context.length?'<h3 class="timeGroup">등장 회차의 관련 사건</h3>'+orderedDates(context):'')
 const ordered=items.sort((a,b)=>(a.date||Infinity)-(b.date||Infinity)||a.id-b.id)
 const groups=new Map()
 for(const x of ordered){
  const year=x.date?dateOf(x.id).slice(0,4):'공개일 미확인'
  if(!groups.has(year))groups.set(year,[])
  groups.get(year).push(x.html)
 }
 const published=[...groups].map(([year,rows])=>'<h3 class="timeGroup">'+year+'</h3>'+rows.join('')).join('')
 return head('','개인 연표')+(moments?`<div class="switches personOrder"><button class="on" aria-pressed="true" onclick="chronicleView(0)">작중 시점</button><button aria-pressed="false" onclick="chronicleView(1)">한국 서버 공개순</button></div><div id="moments">${moments}</div>`:'<h3>한국 서버 공개순</h3>')+'<div id="published" '+(moments?'hidden':'')+'>'+published+'</div>'
}
function chronicleView(mode){
 $('#moments').hidden=!!mode
 $('#published').hidden=!mode
 document.querySelectorAll('.personOrder button').forEach((b,i)=>{b.classList.toggle('on',i===mode);b.setAttribute('aria-pressed',String(i===mode))})
}
function personnelFile(p){
 const record=DB.books[p]||[]
 if(!record.length)return '<p>등록된 파일이 없습니다.</p>'
 function contents(name,text){
  const parts=text.trim().split(/\n(?=\[[^\]\n]+\])/)
  const data=parts.map(t=>t.match(/^\[([^\]\n]+)\]\s*([\s\S]*)$/))
  if(!['기본정보','종합검진'].includes(name)||!data.every(Boolean))return '<p>'+esc(text)+'</p>'
  return '<dl>'+data.map(([,k,v])=>`<div class="${v.length>18||k.includes('감염')?'wideField':''}"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')+'</dl>'
 }
 const [camp,id]=dossier[p]||[]
 return `<div class="personnel"><div class="fileBand">${icon('library')} 인사 파일 <small>${esc(id)}　/　${esc(camps[camp]||'')}</small></div>`+
 record.map(([name,t],k)=>`<details class="filePage" ${k===0?'open':''}><summary data-index="${String(k+1).padStart(2,'0')}">${esc(name)}${icon('chevron-down')}</summary>${contents(name,t)}</details>`).join('')+'</div>'
}
function profileNames(v){
 const {identifiers=[],appearances=[],scoped=[]}=DB.cast[v]
 const displayed=new Set([...identifiers.map(pair=>pair[1]),...appearances.map(row=>row[1])])
 const others=scoped.filter(w=>!displayed.has(w))
 const fields=others.length?[...identifiers,['장면별 호칭',others.join(' · ')]]:identifiers
 const info=fields.length?'<dl class="profileNames">'+fields.map(([type,value])=>'<div><dt>'+esc(type)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>':''
 const looks=appearances.map(([key,title,sid,n])=>{
  const s=byId.get(sid)
  return link('read/'+s.num+'/'+n,spriteFace(key)+'<span>'+esc(title)+'<small>'+esc(s.code)+' ↗</small></span>','aliasLook')
 })
 return info+(looks.length?'<div class="aliasLooks">'+looks.join('')+'</div>':'')
}
function person(i,tab){
 let p=i===16?DB.forms[st.form]:DB.people[i],v=identity(i),content='',alt=variants.find(pair=>pair.includes(i))?.filter(k=>k!==i)
 if(tab===1)content=personnelFile(p)
 else if(tab===4)content=personalTime(v)
 else if(tab===2)content=relations(v)
 else if(tab===3)content=i===16?amiyaArt():artbook(i)
 else{
 let records=E.filter(e=>e.owner!=null&&identity(e.owner)===v)
 if(records.length)content=head('RECORD','개인 레코드')+records.map(e=>link('event/'+e.i,esc(e.title)+' ↗','back')).join('')
 content+='<input id="storyQ" type="search" placeholder="등장한 이야기 제목으로 검색" aria-label="등장 스토리 검색" oninput="moreStories(0)"><label class="mentionsToggle"><input id="includeMentions" type="checkbox" onchange="moreStories(0)"> 이름 언급 후보 포함</label><div id="personList">'+personStories(i)+'</div>'
 }
 return selectPerson(i)+`<div class="split"><aside class="portrait"><div class="portraitCode" aria-hidden="true">${esc(dossier[p]?.[1]||"")}</div>${dossier[p]?.[0]?pic('logo_'+dossier[p][0],'watermark'):''}${pic(st.portraits[p]||(i===16&&st.form?p+'_2':art(i)),'full')}</aside><section>${badge(p,i)}<h1>${names[i]} ${btn('fav('+i+')',icon('star'),st.fav.includes(i)?'gold':'','즐겨찾기 전환')}</h1><div class="operatorEnglish">${esc(DB.cast[i].en||"")}</div>${profileNames(v)}${i===16?formSwitch():alt!=null?alt.map(k=>link('person/'+k+'/'+tab,names[k]+' ↗','gold')).join('　'):''}<div class="tabs">${['등장 스토리','파일','관계','일러스트','연표'].map((t,j)=>link('person/'+i+'/'+j,t,tab===j?'on':'')).join('')}</div>${content}</section></div>`
}
function relations(i){
 const v=identity(i),ss=S.filter(s=>s.speakers.has(v)&&s.speakers.size>1)
 const allProofs=connections(v),buckets=Object.keys(proofKinds).map(kind=>allProofs.map(r=>{
  const proofs=r.proofs.filter(p=>p.kind===kind)
  return proofs.length?{...r,proofs,k:proofs[0].k,n:proofs[0].line,label:proofs[0].label}:null
 }).filter(Boolean).sort((a,b)=>{
  const rank=r=>r.proofs[0].rank===1||DB.people[v]==='char_002_amiya'?r.proofs[0].rank??100:100
  return rank(a)-rank(b)
 }))

 if(!allProofs.length&&!ss.length)return '<p>공개된 관계가 없습니다.</p>'
// One selection drives the diagram, the index and the document inspector.
 const filter=`<div class="filterBar" id="peerFilters"><label class="searchBox">${icon('search')}<input type="search" id="peerQ" placeholder="이름 또는 관계 검색" aria-label="이름 또는 관계 검색" oninput="peerPage(0)"></label><select aria-label="이야기 필터" id="peerEvent" onchange="peerPage(0)"><option value="">전체 근거</option></select></div>`
 const saved=history.state?.network
 const deep=location.hash.split('/')[3]
 const state=saved?.owner===location.hash?saved:{}
 if(state!==saved&&route==='rel'&&deep){
  try{
   state.picked=deep.startsWith('g')?decodeURIComponent(deep.slice(1)):+deep
   if(['아근','미오 (극동)','리암'].includes(state.picked))state.picked=names.indexOf(state.picked)
   const oldGuest=new Map([['야나','야나 (밀림의 화근)'],['형 선생','형 선생 (옥문)'],['미나','미나 (의료부)']])
   if(oldGuest.has(state.picked))state.picked=oldGuest.get(state.picked)
   if(names[v]==='무에나'&&names[state.picked]==='리암')state.picked='실버랜스 기사단'
   if(state.picked==='침묵하는 여인 (긴 여정)')state.picked=personId('char_4204_mantra')
   if(state.picked==='컬럼비아 부통령')state.picked=personId('poses/avg_npc_897_1')
   if(DB.people[v]==='char_197_poca'&&DB.people[state.picked]==='poses/avg_npc_1159_1')state.picked='타티야나 (우르수스 학생)'
   if(typeof state.picked==='number'&&DB.cast[state.picked])state.picked=identity(state.picked)
   state.mode=b}catch{}
 }
 let active=buckets.findIndex(arr=>arr.length),primary=[],shared=false,page=0,rows=[],pairs=[],picked=state.picked
 let table=state.table??false
 const size=6
 const memo=()=>history.replaceState({...history.state,network:{owner:location.hash,mode:active,table,picked,q:$('#peerQ').value,event:$('#peerEvent').value}},'')
 const map=()=>$('#networkMap')
 const sync=(index)=>{
  const row=rows[index]
  if(!row)return
  picked=row.j
  window.viewProofs=()=>showProofs(row.proofs)
  map().querySelectorAll('button.starNode,button.peerItem').forEach((el,n)=>el.setAttribute('aria-pressed',String(index===n)))
  map().querySelectorAll('.starWheel svg path').forEach((el,n)=>el.classList.toggle('lit',index===n))
  const panel=map().querySelector('.starInfo')
  panel.innerHTML=peerInfo(v,row)+(shared?peerRows([row.group]):'')
  const follow=panel.querySelector('.shiftCenter')
  if(follow){
   const name=panel.querySelector('.starName')
   name.insertAdjacentHTML('afterend',factionTag(affiliation(row.j)))
   panel.querySelector('.starBio').append(follow)
  }
  const item=map().querySelector('.peerItem[aria-pressed=true]')
  if(item){
   const box=item.parentElement
   if(item.offsetTop<box.scrollTop||item.offsetTop+item.offsetHeight>box.scrollTop+box.clientHeight)
    box.scrollTop=item.offsetTop-box.clientHeight/2+item.offsetHeight/2
  }
  memo()
 }
 let tapped
 window.inspectPeer=index=>{
  const peer=rows[index]?.j
  if(peer===tapped&&peer===picked&&typeof peer==='number'&&map().querySelector('.starNode[aria-pressed=true],.peerItem[aria-pressed=true]')){
   map().querySelector('.shiftCenter').click();return
  }
  tapped=peer;sync(index)
  const info=map().querySelector('.starInfo')
  const box=info.getBoundingClientRect()
  if(box.width>map().clientWidth*.85&&box.top>innerHeight-205)
   window.scrollBy({top:box.top-innerHeight+205,behavior:TerminalUI.enabled()?'smooth':'instant'})
 }
 window.setPeerMode=value=>{
  if(table===value)return
  table=value
  peerPage()
 }
 window.peerPage=n=>{
  tapped=undefined
  const event=$('#peerEvent').value,q=$('#peerQ').value.trim().toLowerCase()
  pairs=shared?peerData(ss,v,event,q).map(group=>{
    const [j,stories]=group
    return {group,j,label:'동시 등장',k:stories[0].num,n:stories[0].byActor.get(j).direct[0]}
  }):primary.filter(r=>matchesPerson(r.j,q)||searchFold(r.label).includes(searchFold(q))).map(r=>{
    if(!event)return r
    const proofs=r.proofs.filter(p=>p.k==null?event==='file':S[p.k].e===+event)
    return proofs.length?{...r,proofs,k:proofs[0].k,n:proofs[0].line,label:proofs[0].label}:null
  }).filter(Boolean)
  const at=pairs.findIndex(r=>r.j===picked)
  const max=Math.ceil(pairs.length/size)
  page=Math.max(0,Math.min(max-1,n??Math.floor(at/size)))
  rows=table?pairs:pairs.slice(page*size,(page+1)*size)
  const view=map()
  graphObserver?.disconnect()
  view.classList.toggle('searching',!!q)
  view.innerHTML=!rows.length?`<div class="noMatch">일치하는 인물이 없습니다.${btn('resetPeers()','필터 초기화','ghost')}</div>`:table?peerTable(rows):orbit(v,rows,shared||event?null:Object.keys(proofKinds)[active])
  $('#mapPages').innerHTML=table||max<2?'':`<button aria-label="이전 인물" onclick="peerPage(${page-1})" ${page===0?'disabled':''}>${icon('arrow-left')}</button><span>${page+1} / ${max}</span><button aria-label="다음 인물" onclick="peerPage(${page+1})" ${page===max-1?'disabled':''}>${icon('arrow-right')}</button>`

  document.querySelectorAll('.networkModes button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===Number(table))))
  if(!rows.length){view.onkeydown=null;memo();return}
  if(!table)alignNetwork(view)
  sync(Math.max(0,rows.findIndex(r=>r.j===picked)))
  view.onkeydown=e=>{
   if(!e.target.matches('button.starNode,button.peerItem'))return
   const step={ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1}[e.key]
   if(!step)return
   e.preventDefault();e.stopPropagation()
   const nodes=[...view.querySelectorAll('button.starNode,button.peerItem')]
   let k=nodes.indexOf(e.target)+step
   // Follow visual direction. DOM order is evidence rank, not screen order.
   if(!table&&getComputedStyle(e.target).position==='absolute'){
    const horizontal=e.key==='ArrowRight'||e.key==='ArrowLeft'
    const from=e.target.getBoundingClientRect()
    let best=Infinity
    k=-1
    nodes.forEach((node,i)=>{
     const r=node.getBoundingClientRect()
     const dx=r.x+r.width/2-from.x-from.width/2,dy=r.y+r.height/2-from.y-from.height/2
     const forward=step*(horizontal?dx:dy),side=Math.abs(horizontal?dy:dx)
     const score=forward+3*side
     if(forward>1&&score<best){best=score;k=i}
    })
    if(k<0&&!horizontal)return
   }
   if(!nodes[k]&&!table){
    if(page+step<0||page+step>=max)return
    peerPage(page+step)
    k=step>0?0:rows.length-1
   }
   const next=(k+rows.length)%rows.length
   sync(next)
   view.querySelectorAll('button.starNode,button.peerItem')[next].focus()

  }
 }
 window.resetPeers=()=>{$('#peerQ').value='';$('#peerEvent').value='';peerPage(0);$('#peerQ').focus()}
 window.drawNetwork=(mode,restore=false)=>{
  active=mode;shared=mode<0;primary=buckets[mode]||[]
  $('#peerQ').value=restore?state.q||'':''
  document.querySelectorAll('#networkToggle button').forEach(el=>{
   const current=el.dataset.shared===String(mode)
   el.classList.toggle('on',current)
   el.setAttribute('aria-pressed',String(current))
  })
  const items=shared?ss.map(s=>s.e):primary.flatMap(row=>row.proofs.map(proof=>S[proof.k]?.e??'file'))
  const unique=[...new Set(items)].sort((x,y)=>x==='file'?1:y==='file'?-1:byRelease(E[x],E[y]))
  $('#peerEvent').hidden=!shared&&(unique.length<2||Object.keys(proofKinds)[mode]==='team')
  $('#peerEvent').innerHTML='<option value="">전체 근거</option>'+unique.map(k=>k==='file'?'<option value="file">파일 · 대사</option>':`<option value="${k}">${eTitle(k)}</option>`).join('')
  if(restore&&state.event&&unique.map(String).includes(state.event))$('#peerEvent').value=state.event
  peerPage()
 }
 queueMicrotask(()=>{
  if(!map())return
  const initial=(buckets[state.mode]?.length||(state.mode===-1&&ss.length))?state.mode:active
  drawNetwork(initial,true)
 })
 const toggle=buckets.map((arr,k)=>arr.length?`<button data-shared="${k}" onclick="drawNetwork(${k})">${Object.values(proofKinds)[k]}</button>`:'').join('')+(ss.length?'<button data-shared="-1" onclick="drawNetwork(-1)">동시 등장</button>':'')
 return `<div class="networkView"><div class="networkHeader"><div class="switches" id="networkToggle" role="group" aria-label="관계 분류">${toggle}</div>
 <div class="networkTools">${filter}<div id="mapPages"></div>
 <div class="networkModes" role="group" aria-label="관계 표시 방식"><button onclick="setPeerMode(false)" aria-label="그래프" title="그래프">${icon('network')}<span>그래프</span></button><button onclick="setPeerMode(true)" aria-label="목록" title="목록">${shellIcon('M4 6h2m4 0h10M4 12h2m4 0h10M4 18h2m4 0h10')}<span>목록</span></button></div></div></div><div id="networkMap"></div></div>`
}

function peerData(ss,v,event,q){
 const map=new Map()
 for(let s of ss)if(event===''||+event===s.e)for(let j of s.speakers){
 if(v===j||!matchesPerson(j,q))continue
 if(!map.has(j))map.set(j,[])
 map.get(j).push(s)
 }
 return [...map].sort((x,y)=>y[1].length-x[1].length)
}
function peerRows(rows){
 return rows.map(([j,stories])=>`<details class="peer"><summary>${face(j)}<b>${names[j]}</b>${icon('chevron-down')}</summary>${link('rel/'+j,'관계도 ↗','back')}${link('person/'+j,'인물 도감 ↗','back')}${[...new Set(stories.map(s=>s.e))].map(k=>'<div class="proof"><strong>'+eTitle(k)+'</strong>'+stories.filter(s=>s.e===k).map(s=>link('read/'+s.num+'/'+s.byActor.get(j).direct[0],s.code+' '+s.tag)).join('')+'</div>').join('')}</details>`).join('')
}
function shelfOverview(){

 return head('','내 서재')+link('library/later','읽을 목록 ↗','back')
}
const stageOn=()=>st.mode&&(cur.rich??E[cur.e].rich)
const choiceAt=n=>st.choices[mark(cur,n)]??cur.lines[n]?.[5]?.options?.[0]?.[0]
function visible(n){let gate=cur.lines[n]?.[5];return !Array.isArray(gate)||gate[1].includes(choiceAt(gate[0]))}
function nextLine(n,step){while(n>=0&&n<cur.lines.length&&!visible(n))n+=step;return n}
function turn(n){
 n=nextLine(n,n>=line?1:-1)
 if(n<0||n>=cur.lines.length)return
 position(n)
 if(stageOn())draw();else {const el=document.getElementById('l'+n);(el?.previousElementSibling?.matches('.clipBox')?el.previousElementSibling:el?.nextElementSibling?.matches('.clipBox')&&cur.videos?.some(v=>v[0]===n&&v[2]==='after')?el.nextElementSibling:el)?.scrollIntoView({block:'center'})}
 if(!stageOn())keepJump()
}
function pick(n,k){
 st.choices[mark(cur,n)]=cur.lines[n][5].options[k][0]
 position(n);draw()
 if(stageOn())turn(n+1)
 else {document.getElementById('l'+n).scrollIntoView({block:'center'});keepJump()}
}
function nextStory(){
 const chapter=list(cur.e),following=chapter[chapter.indexOf(cur)+1]
 if(following)return following
 const seq=routes[E[cur.e].group]||[],i=seq.indexOf(cur.e)
 if(i>=0&&seq[i+1]!=null)return list(seq[i+1])[0]
}
function finish(){
 st.done[cur.id]=true;st.pos[cur.id]=0
 const next=nextStory()
 if(!next)delete st.last
 save();go(next?'read/'+next.num:'event/'+cur.e)
}
function openSceneArt(){
 const r=cur.lines[line]
 if(!r[2]||!r[3])return
 openBox('<div class="sceneViewer"><button type="button" class="artScale" aria-pressed="false">원본 크기</button><div class="scenePan" tabindex="0" data-scroll-region>'+pic(r[2],'sceneFull')+'</div></div>')
 const pan=dlg.querySelector('.scenePan'),toggle=dlg.querySelector('.artScale')
 pan.querySelector('img').alt=cur.title+' 장면 삽화'
 toggle.onclick=()=>{
  const large=pan.classList.toggle('original')
  toggle.setAttribute('aria-pressed',String(large))
  toggle.textContent=large?'화면에 맞춤':'원본 크기'
  pan.scrollTo((pan.scrollWidth-pan.clientWidth)/2,(pan.scrollHeight-pan.clientHeight)/2)
 }
}
function sceneArtwork(r){
 const key=r[2]||(!r[1]&&cur.videos&&covers[cur.e])
 const clean=r[2]&&r[3]&&!r[4].slice(0,2).some(k=>k&&k!=='char_empty')
 if(!clean)return '<div class="stage" style="background-image:'+(key?'url('+key+'.webp)':'none')+'">'+figures(r)
 return '<div class="stage stillScene">'+pic(key,'sceneFrame')+'<button class="showScene" aria-label="장면 삽화 확대" title="장면 삽화 확대" onclick="openSceneArt()"><span aria-hidden="true"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/></svg></span></button>'
}
function draw(){
 const s=cur,r=s.lines[line],next=nextStory(),end=btn('finish()',next?'완독 후 '+(next.e===s.e?next.code:titles[next.e])+' →':'완독하기','primary')
 let previous=null,previousImage=null
 function para([w,t,img,cg,,choice],n){
  if(!visible(n))return ''
  const scene=stageOn(),decision=choice?.options
  const {person:i,key}=scene?{person:who(w,s,n)}:novelSpeaker(s,n)
  const pair=!scene&&s.pairs?.get(n)
  const voice=w+'|'+(pair?pair.join(','):i??key??(/^[?？…]+$/.test(w)?n:''))
  const insertCG=!scene&&cg&&previousImage!==img
  previousImage=cg?img:null
  const joined=!scene&&!insertCG&&!decision&&previous===voice
  previous=decision?null:voice
  const speaker=!w||joined?'':i==null?'<b>'+esc(w)+'</b>':link('person/'+i,esc(w),'gold')
  const body=decision?'<div class="decisions">'+decision.map(([,label],k)=>`<button aria-pressed="${choiceAt(n)===decision[k][0]}" onclick="pick(${n},${k})">${esc(label)}</button>`).join('')+'</div>':speaker+esc(t)
  const portrait=scene||joined||decision?'':pair?'<span class="linePortrait joint" aria-hidden="true">'+pair.map(face).join('')+'</span>':i!=null?`<a href="#person/${i}" aria-label="${esc(w)}">${key?spriteFace(key):face(i)}</a>`:key?'<span class="linePortrait">'+spriteFace(key)+'</span>':''
  const player=filmAt(s,n),after=s.videos?.some(v=>v[0]===n&&v[2]==='after')
  return (after?'':player)+(insertCG?pic(img,'cg'):'')+`<article ${scene?'data-scroll-region aria-live="polite"':''} id="l${n}" class="${decision?'decision':w?'spoken':'narr'}${joined?' joined':''}">${portrait}<div>${body}</div>${btn('note('+n+')',icon('bookmark'),mark(s,n) in st.marks?'gold':'','문장 저장')}</article>`+(after?player:'')
 }
 $('#page').innerHTML=stageOn()?`${sceneArtwork(r)}<div class="dialogue" data-scroll-region>${para(r,line)}${sceneFoot(end)}</div></div>`:`<div class="paper"><div class="chapterHero${E[s.e].kind==='record'?' personalHero':''}" style="--chapter:${covers[s.e]?'url('+covers[s.e]+'.webp)':'none'}"><small>${esc(titles[s.e])}</small><h1>${esc(s.title)}</h1><span>${esc(s.code)}　${esc(s.tag)}</span></div>${s.lines.map(para).join('')}${end}</div>`
 if(!stageOn())prepareChapters()
 else Player.frame()
 mountFilms()
}
function read(s,n){
 cur=s
 const requested=n??st.pos[s.id]
 line=Number.isInteger(requested)?Math.max(0,Math.min(s.lines.length-1,requested)):0
 if(!visible(line)){let [d,refs]=s.lines[line][5];st.choices[mark(cur,d)]=refs[0]}
 st.history=[s.id,...st.history.filter(x=>x!==s.id)]
 clearTimeout(timer)
 if(!stageOn())Player.leave()
 main.innerHTML=readBar(s)
 position(line);draw();stylePage()
 if(line&&!stageOn())turn(line)
 else {window.scrollTo(0,0);keepJump()}
}
let graphObserver
function alignNetwork(map){
 graphObserver?.disconnect()
 const svg=map.querySelector('.starWheel svg')
 if(!svg)return
 const faces=[...map.querySelectorAll('.starNode .face')]
 function update(){
  const box=svg.getBoundingClientRect()
  if(!box.width||!box.height)return
  const [[x,y],...points]=faces.map(face=>{
   const r=face.getBoundingClientRect()
   return [100*(r.left+r.width/2-box.left)/box.width,100*(r.top+r.height/2-box.top)/box.height]
  })
  svg.querySelectorAll('line').forEach(el=>{
   const [a,b]=points[el.dataset.from], [c,d]=points[el.dataset.to]
   for(const [k,m] of Object.entries({x1:a,y1:b,x2:c,y2:d}))el.setAttribute(k,m)
  })
  svg.querySelectorAll('path').forEach((el,i)=>{
   const [tx,ty]=points[i],cx=x+(tx-x)*.56
   el.setAttribute('d',`M${x} ${y} C${cx} ${y} ${cx} ${ty} ${tx} ${ty}`)
  })
 }
 graphObserver=new ResizeObserver(update)
 graphObserver.observe(svg)
 for(const face of faces)graphObserver.observe(face.parentElement)
 update()
}
