const proofsByPerson=new Map()
const personId=id=>identity(DB.people.indexOf(id))
const proofKinds={curated:'주요 관계',scene:'사건별 관계',team:'공통 소속',interaction:'직접 대화'}
// File evidence is independent of chapter and line numbering.
for(const kind of Object.keys(proofKinds))for(const r of evidence.links){
 if(r.kind!==kind)continue
 const x=personId(r.a),y=r.guest||personId(r.b)
 if(x<0||y<0||x===y)continue
 for(const [i,j] of r.guest?[[x,y]]:[[x,y],[y,x]]){
  const label=r.rank===1&&i===y?'가족 같은 제자':r.label
  for(const ref of [r,...(r.more||[])]){
   const story=byId.get(ref.story)
   const k=ref.document?null:story?.num
   if(ref.document?!ref.quote:!story?.lines[ref.line])continue
   if(!proofsByPerson.has(i))proofsByPerson.set(i,[])
   proofsByPerson.get(i).push({...r,...ref,document:!!ref.document,j,k,label})
  }
 }
}
function fileProof(r){
 const idx=DB.people.indexOf(r.book),form=DB.forms.indexOf(r.book)
 const page=DB.books[r.book]?.findIndex(x=>x[0]===r.section)??-1
 const name=form>=0?'아미야 · '+['캐스터','가드','메딕'][form]:names[idx]
 const href=page<0||idx<0&&form<0?'':'person/'+(form>=0?16:idx)+'/1/'+(page+1)+(form>=0?'/'+form:'')
 return {title:esc(name)+'　·　'+esc(r.section),href}
}
function proofJump(proof){
 const file=fileProof(proof)
 if(file.href)return link(file.href,'<span>'+file.title+'</span><strong>파일 보기 ↗</strong>','sceneProof')
 return btn('viewProofs()',file.title+' ↗','sceneProof')
}
function sourceUrl(url){
 if(!/^https:\/\//.test(url))return ''
 return `<div class="source">출처 주소<code>${esc(url)}</code></div>`
}
function proofCard(proofs){
 const r=proofs[0]
 return `<div class="proofText"><small>${proofKinds[r.kind]}</small> ${esc(r.note)}
 ${btn('viewProofs()', '근거 '+proofs.length+'건 ↗','proofOpen')}</div>`
}
function showProofs(proofs){
 const first=proofs[0],file=fileProof(first)
 const book=!first.document&&file.href?link(file.href,file.title+' ↗','back'):''
 const entries=proofs.map(r=>{
  if(r.document){
   const {title,href}=fileProof(r)
   return `<section class="proofEntry"><small>${title}</small><p>${esc(r.quote)}</p>${href?link(href,'인사 파일 ↗','back'):''}</section>`
  }
  const s=S[r.k],[who,text]=s.lines[r.line]
  return `<section class="proofEntry"><small>${esc(eTitle(s.e))}　/　${esc(s.code)} · ${esc(s.tag)}</small>
  <h3>${esc(who||'내레이션')}</h3><p>${esc(text)}</p>${link('read/'+r.k+'/'+r.line,esc(s.title)+' · 장면 보기 ↗','back')}</section>`
 }).join('')
 const sources=proofs.flatMap(p=>p.references||[]).filter((x,i,all)=>all.findIndex(y=>y[1]===x[1])===i).map(([title,url])=>`<p>${esc(title)}</p>${sourceUrl(url)}`).join('')
 openBox(head('EVIDENCE',esc(first.label))+'<p>'+esc(first.note)+'</p>'+book+entries+sourceUrl(first.url)+(sources?'<details><summary>참고 자료</summary>'+sources+'</details>':''))
}
const dated=evidence.timeline.map(r=>({...r,e:eventIndex.get(r.key),k:byId.get(r.story)?.num})).filter(r=>r.e!=null&&r.k!=null)
function dateRow(r){
 const episode=S[r.k]
 return `<article class="era"><div><time>${esc(r.when)}</time><small>${esc(r.branch)}　·　${r.certainty}</small></div>
 <section>${link('event/'+r.e,preview(r.e)+'<span>'+eTitle(r.e)+'</span>','eraCover')}
 <div><h3>${esc(r.title)}</h3><p>${esc(r.note)}</p>
 ${link('read/'+r.k+'/'+r.line,esc(episode.code)+'　'+esc(episode.title)+' ↗','inlineJump')}
 ${r.personal&&r.personal.anchor!==r.line?link('read/'+r.k+'/'+r.personal.anchor,r.personal.spoken?'인물 대사 ↗':'등장 장면 ↗','inlineJump personalJump'):''}
 <details><summary>시점 근거</summary><p>${esc(r.basis)}</p><small>${esc(r.source)}</small>${sourceUrl(r.url)}
 ${(r.related||[]).filter(k=>eventIndex.has(k)).map(k=>link('time/world/'+eventIndex.get(k),eTitle(eventIndex.get(k))+' ↗','back')).join('')}</details></div></section></article>`
}
function personalDates(i){
 const matches=dated.filter(r=>S[r.k].byActor.has(i))
 return matches.length?'<details class="dates"><summary>등장 에피소드의 사건 · '+matches.length+'</summary>'+matches.map(dateRow).join('')+'</details>':''
}
function terraTime(id){
 const opts=(values)=>[...new Set(values)].map(x=>`<option>${esc(x)}</option>`).join('')
 window.filterDates=()=>{
  const g=$('#dateGroup').value,branch=$('#branch').value,level=$('#certainty').value,q=$('#dateQ').value.trim().toLowerCase()
  const rows=dated.filter(r=>(!g||(g.startsWith('@')?r.e===+g.slice(1):routes[g].includes(r.e)))&&(!branch||r.branch===branch)&&(!level||r.certainty===level)&&[titles[r.e],r.title,r.note,r.when].join(' ').toLowerCase().includes(q))
  window.dateFlip=(p,jump=true)=>{
   $('#dates').innerHTML=head(rows.length+' EVENTS','테라 연표')+(rows.slice(20*p,20*p+20).map(dateRow).join('')||'<p>검색 결과가 없습니다.</p>')+paginate(p,Math.ceil(rows.length/20),'dateFlip')
   if(jump)window.scrollTo(0,0)
  }
  dateFlip(0,false)
 }
 queueMicrotask(()=>{if($('#dates'))filterDates()})
 return `<div class="switches timeTabs">${link('time/'+timeGroup,'서사별')}${link('time/world','세계관 사건','on')}${link('time/release','한국 서버 공개순')}</div>
 <div class="refine"><select id="dateGroup" aria-label="서사" onchange="filterDates()"><option value="">모든 서사</option>
 ${Object.entries(linesOfStory).map(([k,[,t]])=>`<option value="${k}">${t}</option>`).join('')}
 <optgroup label="스토리">${E.filter(e=>e.kind!=='record').sort(byRelease).map(e=>`<option ${id===e.i?'selected':''} value="@${e.i}">${eTitle(e.i)}</option>`).join('')}</optgroup></select>
 <select id="branch" aria-label="시간 구분" onchange="filterDates()"><option value="">전체 시점</option>${opts(dated.map(r=>r.branch))}</select>
 <select id="certainty" aria-label="시점 근거" onchange="filterDates()"><option value="">모든 근거</option>${opts(dated.map(r=>r.certainty))}</select>
 <input type="search" id="dateQ" placeholder="사건, 연도, 스토리 검색" aria-label="사건 검색" oninput="filterDates()"></div>
 <div id="dates"></div><button class="returnTop" onclick="returnTop()" hidden>↑ 맨 위로</button>`
}
const factionsList=Object.entries(DB.teamTable).map(([key,[name,en,level]])=>({key,name,en,level,ids:cast.filter(i=>DB.cast[i].camps?.includes(key))}))
function factions(key){
 const cur=factionsList.find(t=>t.key===key)
 if(!cur){
  window.filterCamp=()=>{
   const q=$('#campQ').value.trim().toLowerCase()
   document.querySelectorAll('.campBlock').forEach(el=>{
    for(const a of el.querySelectorAll('a'))a.hidden=!a.dataset.terms.includes(q)
    el.hidden=!el.querySelector('a:not([hidden])')
   })
  }
  return head(factionsList.length+' FACTIONS','진영 도감')+'<input type="search" placeholder="진영, 오퍼레이터 검색" aria-label="진영 검색" id="campQ" oninput="filterCamp()">'+
  ['국가 · 주요 세력','조직','팀'].map((title,n)=>`<div class="campBlock"><h3>${title}</h3><div class="crests">${factionsList.filter(g=>g.level===n).map(g=>`<a href="#world/${g.key}" data-terms="${esc([g.name,g.en,...g.ids.flatMap(i=>alias[i])].join(' ').toLowerCase())}">${pic('logo_'+g.key,'lazy')}<div><small>${esc(g.en)}</small><b>${esc(g.name)}</b></div><em>${g.ids.length}</em></a>`).join('')}</div></div>`).join('')
 }
 const members=new Set(cur.ids.map(identity)),groups=new Set(cur.ids.flatMap(i=>DB.cast[i].camps))
 const titles=E.filter(e=>e.kind!=='record').map(e=>[e.i,list(e.i).filter(s=>[...s.speakers].some(i=>members.has(i)))]).filter(([,ss])=>ss.length).sort((x,y)=>y[1].length-x[1].length)
 return link('world','← 진영 도감','back')+`<div class="campTitle">${pic('logo_'+key)}<div><small>${esc(cur.en)}</small><h1>${cur.name}</h1></div></div>
 <div class="switches">${[...groups].filter(k=>k!==key).map(k=>link('world/'+k,esc(DB.teamTable[k][0]))).join('')}</div>`+
 head(cur.ids.length+' OPERATORS','소속 오퍼레이터')+'<div class="members">'+cur.ids.map(i=>link('person/'+i,face(i)+esc(names[i]))).join('')+'</div>'+
 head(titles.length+' STORIES','소속 인물 등장 스토리')+titles.map(([i,ss])=>`<details class="chapterLine"><summary>${preview(i)}${eTitle(i)} · ${ss.length}편</summary>${link('event/'+i,'스토리 보기 ↗','back')}${ss.map(s=>{
  const actors=[...s.speakers].filter(j=>members.has(j))
  return row(s,s.byActor.get(actors[0]).direct[0],actors.map(j=>names[j]).join(' · '))
 }).join('')}</details>`).join('')
}
let albumType='',albumQ='',albumPage=0
const albumData=new Map()
function album(i){
 if(albumData.has(i))return albumData.get(i)
 const sets=[new Map(),new Map(),new Map()]
 for(const s of list(i)){
  function add(t,key,n){
   if(!sets[t].has(key))sets[t].set(key,[key,s,n])
  }
  for(const [key,n,cg] of s.frames)add(cg?0:1,key,n)
  s.lines.forEach((r,n)=>{for(const k of r[4].slice(0,2))if(k&&k!=='char_empty')add(2,'poses/'+k,n)})
 }
 const rows=sets.map(m=>[...m.values()])
 albumData.set(i,rows)
 return rows
}
function gallery(id){
 if(E[id]){
  const sets=album(id),labels=['삽화','배경','인물 · 표정']
  window.viewScene=(t,n)=>{
   const [key,s,line]=sets[t][n]
   openBox(pic(key,'full')+link('read/'+s.num+'/'+line,esc(s.code)+'　'+esc(s.title)+' ↗','primary'))
  }
  window.showSet=(t,page=0)=>{
   window.sceneFlip=p=>{showSet(t,p);$('#sceneKinds').scrollIntoView()}
   document.querySelectorAll('#sceneKinds button').forEach((el,i)=>{el.disabled=!sets[i].length;el.classList.toggle('on',i===t)})
   const rows=sets[t]||[],start=page*24
   $('#scenes').innerHTML='<div class="gallery '+(t===2?'poseList':'')+'">'+rows.slice(start,start+24).map(([k,s,n],j)=>btn('viewScene('+t+','+(start+j)+')',pic(k,'lazy')+esc(s.code)+'　'+esc(t===2?names[artOwners.get(artBase(k.slice(6)))]||s.title:s.title))).join('')+'</div>'+paginate(page,Math.ceil(rows.length/24),'sceneFlip')
  }
  queueMicrotask(()=>{if($('#scenes'))showSet(sets.findIndex(rows=>rows.length))})
  return link('gallery',icon('arrow-left')+' 전체 앨범','back')+head('SCENES',eTitle(id))+link('event/'+id,'스토리 보기 ↗','back')+
  '<div class="switches" id="sceneKinds">'+sets.map((arr,i)=>btn('showSet('+i+')',labels[i]+' '+arr.length)).join('')+'</div><div id="scenes"></div>'
 }
 window.albumFlip=p=>{showAlbums(p);$('#albumSelect').scrollIntoView()}
 window.showAlbums=(p=0)=>{
  albumType=$('#albumSelect').value;albumPage=p;albumQ=$('#albumQ').value
  const q=albumQ.toLowerCase().trim()
  const items=E.filter(e=>hasArt(e.i)&&(!albumType||albumType===e.kind)&&(e.title+' '+(names[e.owner]||'')+' '+list(e.i).map(s=>s.code+' '+s.title).join(' ')).toLowerCase().includes(q)).sort((x,y)=>Number(x.kind==='record')-Number(y.kind==='record')||byRelease(x,y))
  $('#albumGrid').innerHTML=head(items.length+' ALBUMS','스토리별 앨범')+'<div class="albums">'+items.slice(12*p,12*p+12).map(e=>{
   const [cg,bg]=album(e.i),cover=cg[0]?.[0]||bg.find(([k])=>!k.includes('black'))?.[0]||covers[e.i]||album(e.i)[2][0]?.[0]||bg[0]?.[0]
   return link('gallery/'+e.i,pic(cover,'lazy')+'<span class="frameCount" aria-label="이미지 '+(cg.length+bg.length+album(e.i)[2].length)+'장">'+icon('images')+(cg.length+bg.length+album(e.i)[2].length)+'</span><b>'+eTitle(e.i)+'</b><small>'+esc(names[e.owner]||labels[e.kind])+'</small>')
  }).join('')+'</div>'+paginate(p,Math.ceil(items.length/12),'albumFlip')
 }
 queueMicrotask(()=>{if($('#albumSelect'))showAlbums(albumPage)})
 return head('ILLUSTRATIONS','장면 갤러리')+link('cinema',icon('play')+' 스토리 영상','filmLink')+`<div class="refine"><select aria-label="앨범 종류" id="albumSelect" onchange="showAlbums()"><option value="">전체</option>${['main','event','mini','record','is','ra','extra','guide'].filter(k=>E.some(e=>e.kind===k&&hasArt(e.i))).map(k=>`<option value="${k}" ${albumType===k?'selected':''}>${labels[k]}</option>`).join('')}</select><input id="albumQ" aria-label="앨범 검색" type="search" value="${esc(albumQ)}" oninput="showAlbums()" placeholder="이벤트, 스테이지, 레코드 검색"></div><div id="albumGrid"></div>`
}

let searchTimer
function debounceSearch(){clearTimeout(searchTimer);searchTimer=setTimeout(()=>{if($('#q'))search()},160)}
const searchModes=['인물 · 진영','에피소드','관계 · 사건','인사 파일','본문']
let searchMode=0
function search(){
 query=$('#q').value
 const q=query.trim().toLowerCase(),results=$('#results')
 if(!q){results.innerHTML='<p>인물, 이야기 제목, 장면 코드 또는 대사를 입력하세요.</p>';return}
 const sets=searchModes.map(()=>[])
 const has=t=>String(t).toLowerCase().includes(q)
 for(const f of factionsList)if(has(f.name+' '+f.en))sets[0].push(()=>link('world/'+f.key,pic('logo_'+f.key,'camp')+f.name,'back'))
 for(const i of cast){
  const p=DB.cast[i]
  if(has([names[i],...alias[i],...(p.scoped||[]),DB.people[i],p.en].join(' ')))sets[0].push(()=>link('person/'+i,face(i)+esc(names[i]),'back'))
 }
 for(const r of dated)if(has([r.when,r.title,r.note].join(' ')))sets[2].push(()=>link('time/world/'+r.e,esc(r.when)+'　'+esc(r.title),'row'))
 for(const r of evidence.links){
  const x=personId(r.a),y=r.guest||personId(r.b),name=r.guest||names[y]
  if(has([names[x],name,r.label,r.note].join(' '))){
   const id=r.guest?'g'+encodeURIComponent(y):y
   sets[2].push(()=>link('rel/'+x+'/'+Object.keys(proofKinds).indexOf(r.kind)+'/'+id,'<b>'+esc(names[x]+' · '+name)+'</b><span>'+esc(r.label)+'</span>'+icon('chevron-right'),'row'))
  }

 }
 for(const p of [...DB.people,...DB.forms.slice(1)])DB.books[p].forEach(([name,t],k)=>{
  const n=(name+t).toLowerCase().indexOf(q),form=DB.forms.indexOf(p),j=form<0?DB.people.indexOf(p):16
  if(n>=0)sets[3].push(()=>link('person/'+j+'/1/'+(k+1)+(form<0?'':'/'+form),'<b>'+names[j]+'</b><div>'+(form<0?'':['캐스터','가드','메딕'][form]+' · ')+esc(name)+'<p>'+esc((name+t).slice(Math.max(0,n-18),n+52))+'</p></div>','row'))
 })
 for(const s of S){
  if(has([s.code,s.title,titles[s.e],s.summary].join(' ')))sets[1].push(()=>row(s))
  s.lines.forEach(([w,t],n)=>{if(has(w+' '+t))sets[4].push(()=>row(s,n,w+'　'+t))})
 }
 if(!sets.some(r=>r.length)){results.innerHTML='<p>검색 결과가 없습니다.</p>';return}
 results.innerHTML='<div class="switches searchModes">'+sets.map((rows,i)=>btn('searchTab('+i+')',searchModes[i]+' '+rows.length)).join('')+'</div><div id="found"></div>'
 window.searchTab=i=>{searchMode=i;document.querySelectorAll('.searchModes button').forEach((el,k)=>{el.disabled=!sets[k].length;el.classList.toggle('on',i===k)});searchPage(0)}
 window.searchPage=p=>{
  const rows=sets[searchMode]
  $('#found').innerHTML=rows.slice(p*32,p*32+32).map(f=>f()).join('')+paginate(p,Math.ceil(rows.length/32),'searchPage')
  if(window.scrollY)$('#q').scrollIntoView()
 }
 searchTab(sets.findIndex(r=>r.length))
}
let updateStatus='설치본 확인 중',updating=false
const nativeHost=window.chrome?.webview
function updatePanel(){
 return `<p>${E.length}개 묶음　·　인물 ${names.length}명　·　사건 ${dated.length}건</p>${nativeHost?'<p id="updateStatus" role="status">'+esc(updateStatus)+'</p>'+'<p>자료 갱신　<kbd>Ctrl + U</kbd></p>':'<p>Windows 앱에서 자료를 갱신할 수 있습니다.</p>'}<hr>`
}
if(nativeHost){
 nativeHost.addEventListener('message',({data})=>{
  if(data.sofdec){receiveSofdec(data);return}
  updateStatus=data.message;updating=data.busy
  if($('#updateStatus')){$('#updateStatus').textContent=updateStatus}
  if(data.ready)location.reload()
 })
 nativeHost.postMessage('check')
 nativeHost.postMessage({sofdec:'status'})
}
render()
