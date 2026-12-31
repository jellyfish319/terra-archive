// Shared by the local app and the personal web reader. Runs before the archive scripts.
const TerminalUI = (()=>{
 const root=document.documentElement
 root.dataset.skin='day'
 try{if(localStorage.terraSkin==='night')root.dataset.skin='night'}catch{}
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const enabled=()=>!root.classList.contains('quiet')&&(!reduce.matches||root.classList.contains('forceMotion'))
 function configure(pref){
  root.classList.toggle('quiet',!!pref.quiet)
  root.classList.toggle('forceMotion',!!pref.forceMotion&&!pref.quiet)
  const preview=document.getElementById('previewMotion')
  if(preview)preview.disabled=!enabled()
 }
 try{configure(JSON.parse(localStorage.terra||'{}'))}catch{}
 reduce.addEventListener('change',()=>{
  const preview=document.getElementById('previewMotion')
  if(preview)preview.disabled=!enabled()
 })
 async function cover(el){
  const img=el?.querySelector('.coverImage')
  if(!img)return
  try{await img.decode()}catch{
   if(!img.naturalWidth){el.remove();return}
  }
  if(el.isConnected)el.classList.add('ready')
 }
 function boot(){
  const status=document.getElementById('status')
  if(!status)return
  status.classList.add('bootStatus')
  status.insertAdjacentHTML('beforebegin','<div class="bootRail" aria-hidden="true"><i></i><i></i><i></i><i></i></div>')
  document.addEventListener('load',state,true)
 }
 function state(e){
  if(e.target.tagName!=='SCRIPT')return
  const file=e.target.getAttribute('src')?.split('?')[0]
  const step={'data.js':[1,'인물 색인 불러오는 중…'],'reader.js':[2,'서사 목록 불러오는 중…'],'storylines.js':[3,'인물 관계 연결 중…'],'features.js':[4,'기록 정리 중…']}[file]
  const rail=document.querySelector('.bootRail')
  if(!step||!rail)return
  rail.children[step[0]-1].classList.add('done')
  document.getElementById('status').textContent=step[1]
 }
 function cancelBoot(){
  document.removeEventListener('load',state,true)
  document.querySelector('.bootRail')?.remove()
  document.querySelector('.bootStatus')?.classList.remove('bootStatus')
  document.querySelector('main.archiveBoot')?.classList.remove('archiveBoot')
 }
 // Keep one decoded image behind the incoming art even on repeated taps.
 async function illustration(el,previous){
  const frame=el.querySelector('.heroMedia')
  if(!frame)return
  const next=frame.firstElementChild
  if(previous&&enabled()&&previous.src!==next.src){
   previous.className='held'
   frame.prepend(previous)
  }
  try{await next.decode()}catch{
   if(!next.naturalWidth){
    frame.replaceChildren()
    frame.classList.add('missing')
    return
   }
  }
  if(!frame.isConnected)return
  next.classList.add('ready')
  const held=frame.querySelector('.held')
  if(held){
   const remove=()=>{if(held.parentElement===frame)held.remove()}
   const animation=next.getAnimations().find(a=>a.animationName==='revealArt')
   if(animation)animation.finished.then(remove,remove)
   else remove()
  }
 }
 // A brief registration mark survives buttons that get replaced during navigation.
 document.addEventListener('click',e=>{
  const item=e.target.closest?.('button,a[href],summary')
  if(!item||!enabled()||item.closest('dialog,.paper,.stage,.starWheel')||item.matches(':disabled'))return
  const r=item.getBoundingClientRect()
  if(!r.width||!r.height||r.height>180)return
  const mark=document.createElement('i')
  mark.setAttribute('aria-hidden','true')
  mark.className='pressMark'
  const x=e.detail?e.clientX:r.left+r.width/2
  const y=e.detail?e.clientY:r.top+r.height/2
  mark.style.left=x+'px';mark.style.top=y+'px'
  document.querySelector('.pressMark')?.remove()
  document.body.append(mark)
  const remove=()=>mark.remove()
  mark.addEventListener('animationend',remove,{once:true})
  mark.addEventListener('animationcancel',remove,{once:true})
  setTimeout(remove,450)
 },true)
 return {boot,cancelBoot,illustration,cover,configure,enabled}
})()
