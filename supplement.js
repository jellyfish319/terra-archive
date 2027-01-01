const hasArt=i=>list(i).some(s=>s.frames.length||s.lines.some(r=>r[4][0]||r[4][1]))
function plainArchive(e){
 return link('event/'+e.i,'<small>'+labels[e.kind]+'</small><b>'+eTitle(e.i)+'</b><span>'+count(e.i)+' / '+list(e.i).length+'편 '+icon('arrow-right')+'</span>','plainArchive')
}
function moreArchives(i){
 const related=E.filter(e=>e.parent===i||e.i===E[i].parent)
 const links=related.map(e=>link('event/'+e.i,labels[e.kind]+'　'+eTitle(e.i)+' ↗','back'))
 for(const e of [E[i],...related.filter(e=>e.parent===i)]){
  for(const s of list(e.i))for(const [n] of s.videos||[])links.push(link('read/'+s.num+'/'+n,icon('play')+' '+(s.tag==='진입 영상'?s.tag:s.code+' '+s.tag+' 영상'),'filmLink'))
 }
 return links.length?'<div class="archiveJumps">'+links.join('')+'</div>':''
}
function episodeIndex(i){
 const all=list(i)
 const html=all.map(s=>row(s,null,s.summary)).join('')
 if(!['is','ra','extra','guide'].includes(E[i].kind))return head('EPISODES','에피소드')+html
 const tags=[...new Set(all.map(s=>s.tag))]
 return head(all.length+' FILES','수록 기록')+`<section class="entryIndex"><input type="search" aria-label="기록 검색" placeholder="제목, 대사 검색" oninput="filterEntries(this)"><div class="switches">${['전체',...tags].map((t,n)=>btn('filterEntries(this,'+n+')',esc(t)+' '+(n?all.filter(s=>s.tag===t).length:all.length),n?'':'on')).join('')}</div><div class="entryRows">${html}</div></section>`
}
function filterEntries(el,n){
 const root=el.closest('.entryIndex'),all=list(a),buttons=[...root.querySelectorAll('button')]
 n??=buttons.findIndex(b=>b.classList.contains('on'))
 buttons.forEach((b,i)=>{b.classList.toggle('on',i===n);b.setAttribute('aria-pressed',n===i)})
 const tag=[...new Set(all.map(s=>s.tag))][n-1],q=root.querySelector('input').value.trim().toLowerCase()
 const items=all.filter(s=>(!tag||s.tag===tag)&&(!q||[s.code,s.title,s.summary].some(x=>x.toLowerCase().includes(q))||s.lines.some(r=>(r[0]+' '+r[1]).toLowerCase().includes(q))))
 root.querySelector('.entryRows').innerHTML=items.map(s=>row(s,null,s.summary)).join('')||'<p>일치하는 기록이 없습니다.</p>'
}
const films=S.flatMap(s=>(s.videos||[]).map(([n,key])=>({s,n,key})))
const filmSources={
 'video/02.mp4':['L8H7PLNG5yM&t=35974s','한국어 녹화 · 9:59:34 ↗'],
 'video/01.mp4':['NgoqIP5bd4k','작전 녹화 ↗']
}
const sofdec={keys:[],linked:false,busy:false,key:'',note:''}
function receiveSofdec(data){
 Object.assign(sofdec,data,{busy:false})
 paintSofdec();filterFilms()
}
function useSofdec(event,button,action){
 if(!event.isTrusted||!nativeHost||sofdec.busy)return
 const box=button.closest('.clipBox'),key=box?.dataset.key||''
 if(action==='open')box.querySelector('video').pause()
 nativeHost.postMessage({sofdec:action,key})
 Object.assign(sofdec,{busy:true,key,note:action==='open'?'뷰어 실행 중…':''})
 paintSofdec()
}
function paintSofdec(){
 if(!nativeHost)return
 const count=films.filter(f=>sofdec.keys.includes(f.key)).length
 for(const item of document.querySelectorAll('[data-check]')){
  item.classList.toggle('usmFound',sofdec.keys.includes(item.dataset.check))
 }
 for(const head of document.querySelectorAll('.clipHead small')){
  const key=head.closest('.clipBox').dataset.key
  head.textContent=sofdec.keys.includes(key)?'USM':key.split('/').pop()
 }
 for(const bar of document.querySelectorAll('.usmBar')){
  const key=bar.closest('.clipBox')?.dataset.key||''
  const has=sofdec.keys.includes(key),linked=sofdec.linked
  const label=key?'설치본 · '+key.split('/').pop().replace(/\.mp4$/,'.usm'):`설치본 USM · ${count} / ${films.length}장면`
  const button=(action,title,primary=false)=>`<button type="button" class="${primary?'primary':''}" onclick="useSofdec(event,this,'${action}')" ${sofdec.busy?'disabled':''}>${title}</button>`
  bar.hidden=!!key&&!has
  if(bar.hidden)continue
  const note=sofdec.key===key && sofdec.note || (linked?'':'CRI 공식 도구 · Sofdec2Viewer.exe 필요')
  bar.innerHTML=`<strong>${esc(label)}</strong>${has&&linked?button('open',icon('play')+' 뷰어로 열기',true):''}${button('choose',linked?'뷰어 변경':'Sofdec 뷰어 연결',!linked)}${has?button('show','원본 위치'):''}${note?'<small aria-live="polite">'+esc(note)+'</small>':''}`
 }
}
function cinema(){
 const items=films.slice().sort((a,b)=>byRelease(E[a.s.e],E[b.s.e]))
 queueMicrotask(mountFilms)
 return link('gallery',icon('arrow-left')+' 갤러리','back')+head(items.length+' SCENES','스토리 영상')+
 `<div class="usmBar" hidden></div><div class="filmTools"><button type="button" onclick="this.nextElementSibling.click()">여러 파일 연결</button><input hidden type="file" multiple accept=".mp4,.webm" onchange="batchFilms(this)"><span role="status">파일명 또는 스테이지 코드 · MP4 / WebM</span></div>
 <div class="filmFilter"><input type="search" aria-label="영상 검색" placeholder="제목, 스테이지, 파일명" oninput="filterFilms()"><select aria-label="영상 연결 상태" onchange="filterFilms()"><option value="all">전체 영상</option><option value="local">로컬 연결됨</option><option value="missing">로컬 미연결</option>${nativeHost?'<option value="usm">설치본 USM</option>':''}</select><output></output></div><p hidden class="filmEmpty">일치하는 영상이 없습니다.</p><div class="filmList">${items.map(({s,n,key})=>link('read/'+s.num+'/'+n,
 (thumb(s.e)?preview(s.e):icon('play'))+'<div><small>'+esc(s.tag==='진입 영상'?s.tag:s.code+'　'+s.tag)+'</small><b>'+esc(s.title)+'</b></div><span data-check="'+key+'">'+esc(key.split('/').pop())+'</span>'+icon('chevron-right'))).join('')}</div>`
}
function filmAt(s,n){
 return (s.videos||[]).filter(([i])=>i===n).map(([,key])=>{
  const src=filmSources[key]
  const url='https://www.youtube.com/'+(src?'watch?v='+src[0]:'results?search_query='+encodeURIComponent('명일방주 '+E[s.e].title+' '+(s.tag==='진입 영상'?'이벤트 인트로':s.code+' 스토리 영상')))
  return `<section class="clipBox" data-key="${key}"><div class="clipHead">${icon('play')} <b>${esc(s.code)}　${esc(s.tag)}</b><small>${esc(key.split('/').pop())}</small></div>${stageOn()&&!s.lines[n][1]?'<h2>'+esc(s.title)+'</h2>':''}<div class="usmBar" hidden></div><video controls playsinline preload="metadata" hidden></video><div class="clipActions"><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${src?src[1]:'영상 검색 ↗'}</a><button type="button" onclick="this.nextElementSibling.click()">로컬 영상 연결</button><input hidden type="file" accept=".mp4,.webm" onchange="chooseFilm(this)">${navigator.mediaDevices?.getDisplayMedia&&window.MediaRecorder?'<button onclick="recordWindow(this)">게임 창 녹화</button>':''}<button hidden onclick="forgetFilm(this)">연결 해제</button></div><span role="status">연결된 파일 없음 · MP4 / WebM</span></section>`
 }).join('')
}
let mediaStore
async function filmDB(mode,key,file){
 mediaStore??=new Promise((res,rej)=>{
  const req=indexedDB.open('terra-films',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('clips')
  req.onsuccess=()=>res(req.result)
  req.onerror=()=>{mediaStore=null;rej(req.error)}
 })
 const db=await mediaStore
 return new Promise((res,rej)=>{
  const tx=db.transaction('clips',mode==='get'||mode==='count'||mode==='getAllKeys'?'readonly':'readwrite')
  const store=tx.objectStore('clips'),req=mode==='put'?store.put(file,key):mode==='getAllKeys'?store.getAllKeys():store[mode](key)
  tx.oncomplete=()=>res(req.result)
  tx.onabort=()=>rej(tx.error)
 })
}
const movieUrls=new Set()
function releaseFilms(){
 for(const url of movieUrls)URL.revokeObjectURL(url)
 movieUrls.clear()
}
function previewFilm(box,file){
 const video=box.querySelector('video'),state=box.querySelector('[role=status]')
 if(video.src){URL.revokeObjectURL(video.src);movieUrls.delete(video.src)}
 video.hidden=box.querySelector('.clipActions button:last-child').hidden=!file
 if(!file){video.onerror=null;video.removeAttribute('src');video.load();state.textContent='연결된 파일 없음 · MP4 / WebM';return}
 state.textContent=file.name
 video.onerror=()=>{state.textContent='재생할 수 없는 영상입니다. 다른 MP4 또는 WebM을 선택하세요.';video.hidden=true}
 video.src=URL.createObjectURL(file);movieUrls.add(video.src)
}
// Decode the first frame before replacing a working local link. Files stay on this device.
async function playable(file){
 if(!file?.size||!/\.(mp4|webm)$/i.test(file.name))return false
 const v=document.createElement('video'),src=URL.createObjectURL(file)
 v.muted=true;v.playsInline=true;v.preload='auto'
 try{
  return await new Promise(resolve=>{
   const timer=setTimeout(()=>done(false),12000)
   function done(ok){clearTimeout(timer);resolve(ok)}
   v.onloadeddata=()=>done(v.videoWidth>0&&v.videoHeight>0)
   v.onerror=()=>done(false)
   v.src=src
  })
 }finally{
  v.onloadeddata=v.onerror=null;v.removeAttribute('src');v.load();URL.revokeObjectURL(src)
 }
}
function filterFilms(){
 const bar=$('.filmFilter')
 if(!bar)return
 const q=bar.querySelector('input').value.trim().toLowerCase(),mode=bar.querySelector('select').value
 const rows=[...document.querySelectorAll('.filmList a')]
 let found=0
 for(const item of rows){
  const file=item.querySelector('[data-check]'),local=file.dataset.local==='yes'
  const match=mode==='all'||mode==='local'&&local||mode==='missing'&&!local||mode==='usm'&&sofdec.keys.includes(file.dataset.check)
  item.hidden=!match||!(item.textContent+' '+file.dataset.check).toLowerCase().includes(q)
  if(!item.hidden)found++
 }
 const linked=new Set(rows.map(item=>item.querySelector('[data-local=yes]')?.dataset.check).filter(Boolean))
 bar.querySelector('output').textContent=found+'장면  ·  로컬 파일 '+linked.size+' / '+new Set(films.map(f=>f.key)).size
 $('.filmEmpty').hidden=found>0
}
async function mountFilms(){
 paintSofdec()
 releaseFilms()
 const keys=[...document.querySelectorAll('[data-check]')]
 if(keys.length){
  try{
   const stored=new Set(await filmDB('getAllKeys'))
   for(const el of keys){
    const local=stored.has(el.dataset.check)
    el.dataset.local=local?'yes':'no'
    el.textContent=local?'로컬 연결됨':el.dataset.check.split('/').pop()
   }
  }catch{for(const el of keys)el.textContent='저장소 오류'}
  filterFilms()
 }
 for(const box of document.querySelectorAll('.clipBox')){
  try{
   const file=await filmDB('get',box.dataset.key)
   if(file&&box.isConnected&&!box.dataset.busy)previewFilm(box,file)
  }catch{box.querySelector('[role=status]').textContent='저장소를 열 수 없습니다.'}
 }
}
async function chooseFilm(input){
 const file=input.files[0],box=input.closest('.clipBox')
 if(!file||box.dataset.busy)return
 const msg=box.querySelector('[role=status]')
 const buttons=box.querySelectorAll('.clipActions button')
 input.value='';box.dataset.busy=1;msg.textContent='영상 확인 중…'
 buttons.forEach(b=>b.disabled=true)
 try{
  if(!await playable(file)){msg.textContent='첫 화면을 읽을 수 없습니다. 다른 MP4 또는 WebM을 선택하세요.';return}
  if(!box.isConnected)return
  previewFilm(box,file)
  try{await filmDB('put',box.dataset.key,file)}
  catch{msg.textContent='저장 공간 부족 또는 접근 제한 · 이번에만 재생'}
 }finally{
  delete box.dataset.busy
  buttons.forEach(b=>b.disabled=false)
 }
}
async function forgetFilm(button){
 const box=button.closest('.clipBox')
 try{await filmDB('delete',box.dataset.key);previewFilm(box,null)}
 catch{box.querySelector('[role=status]').textContent='연결을 해제하지 못했습니다.'}
}
async function batchFilms(input){
 const state=input.closest('.filmTools').querySelector('span'),files=[...input.files]
 if(!files.length)return
 let saved=0,skipped=0,bad=0
 input.previousElementSibling.disabled=true
 try{
  for(const f of files){
   const base=f.name.toLowerCase().replace(/\.(mp4|webm)$/,'')
   const matches=new Set(films.filter(({key,s})=>key.split('/').pop()===base+'.mp4'||s.code.toLowerCase()===base).map(f=>f.key))
   if(matches.size!==1){skipped++;continue}
   const [key]=matches
   if(await filmDB('count',key)){skipped++;continue}
   state.textContent=f.name+' 확인 중…'
   if(!await playable(f)){bad++;continue}
   await filmDB('put',key,f);saved++
  }
  state.textContent=saved+'개 연결 · 중복 또는 이름 불일치 '+skipped+'개 · 재생 불가 '+bad+'개'
 }catch{state.textContent=saved+'개 연결 후 중단 · 저장소를 확인하세요.'}
 finally{input.previousElementSibling.disabled=false;input.value='';mountFilms()}
}
let stopRecording
async function recordWindow(button){
 if(stopRecording){stopRecording();return}
 const box=button.closest('.clipBox'),state=box.querySelector('[role=status]')
 const key=box.dataset.key
 if(!box.querySelector('video').hidden){state.textContent='기존 영상 연결을 먼저 해제해 주세요.';return}
 const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
 if(!mime){state.textContent='이 환경에서는 WebM 녹화를 지원하지 않습니다.';return}
 let stream
 button.disabled=true
 const release=()=>stream?.getTracks().forEach(t=>t.stop())
 try{
  stream=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:'window',frameRate:30},audio:false,monitorTypeSurfaces:'exclude',selfBrowserSurface:'exclude'})
  const track=stream.getVideoTracks()[0]
  if(track.getSettings().displaySurface!=='window'||!box.isConnected){
   release();state.textContent='게임 창 하나를 선택해 주세요.';return
  }
  const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:5500000})
  const chunks=[]
  let failed=false
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
  const finish=()=>{if(rec.state!=='inactive')rec.stop();release()}
  const observer=new MutationObserver(()=>{if(!box.isConnected)finish()})
  rec.onerror=()=>{failed=true;finish()}
  rec.onstop=async()=>{
   stopRecording=null;observer.disconnect();release();clearTimeout(timer)
   button.textContent='게임 창 녹화';button.classList.remove('recording')
   box.querySelector('input').previousElementSibling.disabled=false
   if(failed||!chunks.some(c=>c.size>32)){state.textContent='영상 녹화에 실패했습니다.';return}
   const file=new File(chunks,key.split('/').pop().replace(/\.mp4$/,'.webm'),{type:'video/webm'})
   if(box.isConnected)previewFilm(box,file)
   try{await filmDB('put',key,file)}
   catch{state.textContent='저장 공간 부족 · 이번에만 재생'}
  }
  rec.start(500)
  stopRecording=finish
  const timer=setTimeout(finish,600000)
  observer.observe(main,{subtree:true,childList:true})
  track.onended=finish
  box.dataset.busy=1
  button.textContent='녹화 종료';button.classList.add('recording')
  box.querySelector('input').previousElementSibling.disabled=true
  state.textContent='창 녹화 중 · 무음 · 최대 10분 · 이 기기에 저장'
 }catch{
  release();state.textContent='녹화를 시작하지 못했습니다. 창 선택 또는 화면 공유 권한을 확인해 주세요.'
 }finally{button.disabled=false}
}
