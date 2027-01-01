const cardArt=['maria_nearl','pinus_sylvestris','near_light','an_obscure_wanderer']
const names=DB.cast.map(p=>p.name),real=DB.cast.map(p=>p.sub),alias=DB.cast.map(p=>p.aliases)
const profileId=i=>DB.cast[i]?.redirect??i
const cast=names.map((_,i)=>i).filter(i=>profileId(i)===i)
const variants=DB.variants, origins=new Map(variants.flatMap(arr=>arr.map(i=>[i,arr[0]])))
const identity=i=>origins.get(profileId(i))??profileId(i)
// Search keys are separate from the reader's speaker map. Homonyms never resolve dialogue globally.
const searchFold=text=>String(text??'').normalize('NFKC').toLowerCase().replace(/[\s‘’“”'·.-]/g,'')
const personKeys=DB.cast.map(p=>[p.name,p.en,...p.aliases,...(p.scoped||[]),...(p.identifiers||[]).map(r=>r[1])].map(searchFold).filter(Boolean))
const graphKeys=new Map()
personKeys.forEach((keys,i)=>{
 const id=identity(i)
 if(!graphKeys.has(id))graphKeys.set(id,new Set())
 keys.forEach(k=>graphKeys.get(id).add(k))
})
function graphTerms(id){return typeof id==='string'?[searchFold(id)]:Array.from(graphKeys.get(identity(id))||[])}
function matchesPerson(id,term,combined=true){
 const query=searchFold(term)
 return !query||(combined?graphTerms(id):personKeys[id]).some(k=>k.includes(query))
}
function group(i){return DB.cast[i].npc?'NPC':!dossier[DB.people[i]]?.[1]?'임시 모집':'오퍼레이터'}
function artbook(i){
 let item=DB.cast[i]
 if(item.npc){
 let seen=new Map()
 for(let s of S)for(let [n,r] of s.lines.entries())for(let k of (r[4]||[]).slice(0,2))if(k&&!seen.has(k)&&(s.stageRoles?.[artBase(k)]?stageOwner(s,n,k)===identity(i):item.artKeys.includes(artBase(k))))seen.set(k,link('read/'+idx(s)+'/'+n,pic('poses/'+k)+s.code+' ↗'))
 return head('SCENES','장면별 모습')+'<div class="looks">'+[...seen.values()].join('')+'</div>'
 }
 let looks=[[art(i),'정예화 이전'],...(item.elite?[[art(i,2),'2차 정예화']]:[]),...item.skins.map(([k,t])=>[k,'스킨 · '+t])]
 return head('ILLUSTRATIONS','일러스트')+'<div class="looks">'+looks.map(artTile).join('')+'</div>'
}
function zoomArt(k){openBox(pic(k,'full')+pinButton(k))}
function figures(r){
 let [x,y,f]=r[4]
 return [x,y].map((k,i)=>!k||k==='char_empty'?'':`<img class="actor ${y?(i?'right':'left'):''} ${f===-1||f>0&&f!==i+1?'dim':''}" src="poses/${k}.webp" alt="">`).join('')
}
const indexCache=new Map()
function hits(s,i){
 i=identity(i)
 if(indexCache.has(i))return indexCache.get(i)[s.num]
 const aliases=alias[i].filter(Boolean)
 const data=S.map(story=>{
  const {direct=[],shown=[]}=story.byActor.get(i)||{}
  const local=story.localNames
  const scoped=local?[...aliases.filter(n=>!Object.hasOwn(local,n)),...Object.keys(local).filter(n=>local[n]===i)]:aliases
  const mentions=[]
  story.lines.forEach((r,n)=>{
   if(who(r[0],story,n)===i)return
   if(names[i]==='미오'&&E[story.e].key==='act44side')return
   if(names[i]==='미오 (극동)'&&E[story.e].key==='act44side'&&r[1].includes('미오')){mentions.push(n);return}
   if(({story_mberry_1_1:'구조대 대장',story_glider_1_1:'리디아',story_dagda_1_1:'핀'})[story.id]===names[i])return
   const t=r[1]
   if(scoped.some(x=>t.includes(x)&&(x!=='니어'||!/[가-힣]니어|니어 가문|마리아 니어|무에나 니어/.test(t))&&(x.length>1||t.split(/[^가-힣a-zA-Z0-9]+/).includes(x))))mentions.push(n)
  })
  return {direct,mentions,shown}
 })
 if(indexCache.size>=12)indexCache.delete(indexCache.keys().next().value)
 indexCache.set(i,data);return data[s.num]
}
function appearance(s,i,include=false){
 let {direct,mentions=[],shown}=include?hits(s,i):s.byActor.get(identity(i))
 if(!direct.length&&!mentions.length&&!shown.length)return ''
 let links=[[direct,'대사'],[shown,'화면 등장'],[mentions,'언급 후보']].filter(([v])=>v.length)
 return `<div class="appearance"><b>${s.code}　${s.title} · ${s.tag}</b><div>${links.map(([v,t])=>link('read/'+idx(s)+'/'+v[0],t+' ↗')).join('')}</div></div>`
}
function connections(v){
 const rows=new Map()
 for(const proof of proofsByPerson.get(v)||[]){
  const {j,label,k,line:n}=proof
  if(!rows.has(j))rows.set(j,{j,label,k,n,proofs:[]})
  rows.get(j).proofs.push(proof)
 }
 return [...rows.values()]
}
const nodeLayouts=[
 [],[[72,50]],[[17,50],[83,50]],[[24,26],[24,74],[81,50]],
 [[25,23],[25,77],[75,23],[75,77]],
 [[21,15],[21,78],[13,47],[78,25],[78,69]],
 [[23,15],[23,78],[13,47],[77,15],[87,47],[77,78]]
]
function peerTable(rows){
 return '<div class="starMap tableMap"><div class="peerTable" data-scroll-region role="group" aria-label="인물 목록">'+rows.map(({j,label,proofs},i)=>
  `<button class="peerItem" aria-pressed="false" onclick="inspectPeer(${i})">${face(j)}<b>${esc(names[j]??j)}</b><span>${esc(label)}</span></button>`
 ).join('')+'</div><div class="starInfo" aria-live="polite"></div></div>'
}
function orbit(v,rows,kind){
 if(!rows.length)return '<p>일치하는 인물이 없습니다.</p>'
 const coords=nodeLayouts[rows.length]
 const edges=coords.map(([x,y],i)=>`<path pathLength="1" style="--order:${i}" d="M50 50 L${x} ${y}"/>`).join('')
 const mesh=rows.flatMap(({j},i)=>rows.map((r,h)=>{
  if(h<=i||!kind||typeof j!=='number'||typeof r.j!=='number')return ''
  const proof=proofsByPerson.get(j)?.find(p=>p.j===r.j&&p.kind===kind)
  return proof?`<line data-from="${i}" data-to="${h}"><title>${esc(names[j]+' · '+names[r.j]+' / '+proof.label)}</title></line>`:''
 })).join('')
 const nodes=rows.map(({j,label},i)=>{
  const [x,y]=coords[i]
  return `<button class="starNode" ${Math.abs(y-50)<5?"data-mid":""} title="${esc(nationName(affiliation(j)))}" style="${portraitStyle(j)};--order:${i};--x:${x}%;top:${y}%" aria-pressed="false" onclick="inspectPeer(${i})">${face(j)}<b>${esc(names[j]??j)}</b><em>${esc(label)}</em></button>`
 }).join('')
 return `<div class="starMap"><div class="starField"><div class="starWheel" data-count="${rows.length}">
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${mesh}${edges}</svg>
 <a href="#person/${v}" class="starNode starCenter" style="${portraitStyle(v)}" title="${esc(nationName(affiliation(v)))}">${face(v)}<b>${esc(names[v])}</b></a>${nodes}</div>${mesh?'<div class="meshLegend">인물 간 추가 연결</div>':''}</div><div class="starInfo" aria-live="polite"></div></div>`
}
function peerInfo(v,{j,label,k,n,proofs}){
 const s=S[k], [speaker,text]=s?.lines[n]||['','']
 if(proofs?.[0]?.document||typeof j==='string'){
  const guest=typeof j==='string'
  const name=guest?esc(j):link('person/'+j,esc(names[j])+' ↗')+nextNetwork(v,j)
  const jump=s?link('read/'+k+'/'+n,'<span>'+esc(s.code)+'　'+esc(s.title)+'</span><strong>장면 보기 ↗</strong>','sceneProof'):proofJump(proofs[0])
  const image=guest?(guestSprites.has(j)?'poses/'+guestSprites.get(j):''):art(j)
  const artPanel=image?'<div class="starArt" style="--person:url('+image+'.webp)"></div>':''
  return `${artPanel}<div class="starBio"><small>${esc(names[v])}　 /　 ${esc(label)}</small>
   <div class="starName">${name}</div>${proofCard(proofs)}${jump}</div>`
 }
 if(proofs?.[0]?.kind==='team'){
  const r=proofs[0]
  return `<div class="starArt" style="--person:url(${art(j)}.webp)"></div><div class="starBio">
   <small>${esc(names[v])}　/　공통 소속</small>
   <div class="starName">${link('person/'+j,esc(names[j])+' ↗')}${nextNetwork(v,j)}</div>
   ${r.book?'<p>'+esc(r.note)+'</p>'+link('person/'+DB.people.indexOf(r.book)+'/1/'+(DB.books[r.book].findIndex(x=>x[0]===r.section)+1),'프로필 ↗','back'):''}
   ${link('world/'+r.group,'<span>'+esc(r.label)+'</span><strong>진영 보기 ↗</strong>','sceneProof')}</div>`
 }
 const short=text.length>108?text.slice(0,106)+'…':text
 return `<div class="starArt" style="--person:url(${art(j)}.webp)"></div><div class="starBio">
 <small>${esc(names[v])}　 /　 ${esc(label)}</small>
 <div class="starName">${link('person/'+j,esc(names[j])+' ↗')}${nextNetwork(v,j)}</div>
 ${proofs?proofCard(proofs):`<div class="starQuote"><small>${esc(speaker||titles[s.e])}</small><p>${esc(short)}</p></div>`}
 ${link('read/'+k+'/'+n,'<span>'+esc(s.code)+'　'+esc(s.title)+'</span><strong>장면 보기 ↗</strong>','sceneProof')}</div>`
}
function graphPage(v){return networkTitle(v)+relations(v)}
function nearTimeline(){
 const phases=[['회상','기사의 길',23],['예선','가문의 휘장과 마리아의 출전',1],['팀전','기사 두 명과 맞선 마리아',16],['귀환','경기장에 돌아온 빛의 기사',17],['대회 전후 · 회상 포함','피누스 실베스트리스의 시선',19],['본선','토너먼트 개막을 앞둔 영지',26],['대결','빛의 기사와 양초의 기사',34],['결승','빛의 기사와 피의 기사',48],['대회 직후','새로운 여정을 준비하는 가족',49],['영지 밖','길을 떠난 무에나',53],['즈보넥','국경 도시에서 이어지는 사건',55],['후일담','두 곳에서의 작별',59]]
 return head('KAZIMIERZ　 /　 CHRONOLOGY','사건 연표')+'<div class="chronicle">'+phases.map(([tag,t,k],i)=>{
 let s=S[k]
 return `<section class="milestone ${i===0||i===4?'parallel':''}"><b>${tag}</b>${link('read/'+k, pic(covers[s.e])+'<div><small>'+titles[s.e]+'　/　'+s.code+'</small><h3>'+(t)+'</h3><em>'+s.title+' · '+s.tag+'</em></div>'+icon('chevron-right'))}</section>`
 }).join('')+'</div>'
}
