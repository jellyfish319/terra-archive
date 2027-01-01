// Desktop reads its own library. Mobile reuses the device's encrypted music cache.
const Soundtrack=(()=>{
 const audio=new Audio()
 const desktop=()=>location.hostname==='terra.example'||location.protocol==='file:'
 let enabled=location.hostname==='terra.example'&&st.bgmEnabled!==false,playing='',gain=1,status=''
 let ctx,level,source,device,opening,saveError='',generation=0,started=false
 const volume=()=>Math.min(1,Math.max(0,Number(st.bgmVolume??.5)))
 function setVolume(){
  audio.volume=Math.min(1,Math.max(0,gain*volume()))
  if(level)level.gain.value=audio.volume
 }
 function paint(){
  $('.stageMusic')?.setAttribute('aria-pressed',String(enabled))
  const toggle=$('#musicToggle')
  if(!toggle)return
  toggle.textContent=enabled?'끄기':'켜기'
  toggle.setAttribute('aria-pressed',String(enabled))
  $('#musicState').textContent=status
  const cache=$('#cacheMusic')
  if(!cache)return
  const done=device&&device.count===device.total
  cache.disabled=!device||done
  cache.textContent=done?'저장 완료':device?.busy?'저장 중지':started?'이어서 저장':'전체 저장'
  $('#cacheStatus').textContent=saveError||(done?'이 기기에 저장됨':started&&device?'저장 '+(device.count?Math.max(1,Math.floor(100*device.count/device.total)):0)+'%':'약 754MB')
 }
 const issue=e=>e.name==='QuotaExceededError'?'기기 저장 공간을 확인하세요.':e.message==='access'?'개인 접속 키로 다시 열어 주세요.':'PC에서 음악 동기화를 실행한 뒤 다시 시도하세요.'
 async function library(){
  if(!opening)opening=ArchiveRadio.library()
  try{device=await opening;return device}finally{opening=null;paint()}
 }
 function reset(){
  generation++;playing=''
  audio.onended=audio.onerror=null;audio.pause()
  audio.removeAttribute('src');audio.load()
  if(source){source.onended=null;source.stop();source.disconnect();source=null}
 }
 function sync(){
  const table=sceneCues.audio[cur.num]
  let cue
  if(table)for(const n in table){
   if(+n>line)break
   if(visible(+n))cue=table[n]
  }
  if(!enabled||!cue?.length){
   if(playing)reset()
   status=enabled?'현재 구간은 무음입니다.':''
   paint();return
  }
  const [start,intro,loop,v]=cue,id=cur.num+'/'+start
  gain=v;setVolume()
  if(id===playing){paint();return}
  reset();playing=id
  const ticket=generation
  status='불러오는 중…';paint()
  async function play(track,repeat){
   try{
    if(desktop()){
     audio.src='bgm/'+encodeURIComponent(track)+'.mp3';audio.loop=repeat
     audio.onended=()=>{if(ticket===generation&&loop)play(loop,true)}
     await audio.play()
    }else{
     const db=device||await library()
     const buffer=await ctx.decodeAudioData(await db.read(track))
     if(ticket!==generation)return
     source=ctx.createBufferSource();source.buffer=buffer;source.loop=repeat
     source.connect(level)
     source.onended=()=>{if(ticket===generation&&!repeat&&loop)play(loop,true)}
     source.start()
     if(!repeat&&loop)db.read(loop).then(paint,()=>{})
    }
    if(ticket===generation){status='재생 중';paint()}
   }catch(e){
    if(ticket!==generation||e.name==='AbortError')return
    if(desktop()&&!repeat&&loop&&e.name!=='NotAllowedError')return play(loop,true)
    enabled=false;reset()
    status=e.name==='NotAllowedError'?'재생하려면 켜기를 누르세요.':desktop()?'음원을 재생할 수 없습니다.':issue(e)
    paint()
   }
  }
  play(intro||loop,!intro)
 }
 function menu(){
  openBox(`<section class="audioPanel"><h2>배경 음악</h2><div><button id="musicToggle" class="primary"></button><input type="range" id="musicGain" min="0" max="100" value="${Math.round(volume()*100)}" aria-label="음량"><output></output></div>
  <p role="status" id="musicState"></p>
  ${desktop()?'':'<div class="cacheLine"><button id="cacheMusic"></button><span id="cacheStatus"></span></div>'}</section>`)
  $('#musicToggle').onclick=()=>{
   if(!desktop()&&!enabled){
    if(!ctx){ctx=new AudioContext();level=ctx.createGain();level.connect(ctx.destination)}
    ctx.resume().catch(()=>{})
   }
   enabled=!enabled;st.bgmEnabled=enabled;save();sync()
  }
  const slider=$('#musicGain')
  slider.oninput=()=>{
   st.bgmVolume=+slider.value/100;setVolume()
   slider.nextElementSibling.value=slider.value+'%'
  }
  slider.onchange=save
  slider.oninput()
  if(!desktop()){
   if(!device)library().catch(e=>{saveError=issue(e);paint()})
   $('#cacheMusic').onclick=async()=>{
    saveError='';started=true
    if(!device.busy)navigator.storage?.persist?.().catch(()=>{})
    try{const job=device.sync(paint);paint();await job}
    catch(e){saveError=issue(e)}
    paint()
   }
  }
  paint()
 }
 return {menu,sync,reset}
})()

function showLog(){
 Player.stop()
 const items=cur.lines.slice(0,line+1).map(([who,text,,,,choice],n)=>{
  if(!visible(n))return ''
  if(choice?.options)text=choice.options.find(([k])=>choiceAt(n)===k)?.[1]||text
  if(!text)return ''
  return `<button onclick="dlg.close();turn(${n})" ${n===line?'aria-current="step"':''}><b>${esc(who)}</b><span>${esc(text)}</span></button>`
 }).join('')
 openBox(`<section class="storyLog"><h2>대화 기록 <small>${esc(cur.code)}</small></h2><div data-scroll-region>${items}</div></section>`)
 const list=$('.storyLog>div')
 list.scrollTop=list.scrollHeight
}

const Player=(()=>{
 let auto=false,timeout
 const glyph=path=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${path}</svg>`
 const eye=glyph('<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>')
 const note=glyph('<path d="M9 17V5L20 3V15M9 9L20 7"/><ellipse cx="6" cy="17" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/>')
 function bar(s){
  return `<div class="readbar gameBar">
   <div><a href="#event/${s.e}" aria-label="목차로 돌아가기">${icon('arrow-left')}<strong>${esc(s.code)}</strong></a>
   ${btn('showLog()',icon('history')+'<span>LOG</span>','logKey','대화 기록')}
   ${btn('Player.hide()',eye,'hideKey','대사창 숨기기')}
   ${btn('Soundtrack.menu()',note,'stageMusic','배경 음악')}</div>
   <b id="pct" hidden></b>
   <div>${btn('Player.toggle()','AUTO <span>OFF</span>','autoKey','자동 진행')}
   ${btn('Player.skip()','SKIP '+icon('chevron-right'),'skipKey','마지막 대사로 이동')}
   ${btn('Player.full()',icon('expand'),'fullKey','전체 화면')}
   ${btn('changeMode()',icon('book-open')+'<span>소설 모드</span>','swapView','소설 모드')}
   ${btn('Player.options()',icon('settings-2'),'moreKey','읽기 메뉴')}</div></div><div id="page"></div>`
 }
 const active=()=>route==='read'&&!!$('.gameBar')
 function options(){
  openBox('<section class="gameMenu"><h2>'+esc(cur.code)+'　'+esc(cur.title)+'</h2>'+
   btn('dlg.close();changeMode()',icon('book-open')+'소설 모드')+
   btn('dlg.close();Player.toggle()',auto?'자동 진행 끄기':'자동 진행')+
   btn('contextInfo()',icon('library')+'장면 정보와 목차')+
   btn('Soundtrack.menu()',note+'배경 음악')+
   btn('settings()',icon('settings-2')+'환경 설정')+
   btn('Player.skip()','마지막 대사로 이동'+icon('chevron-right'))+'</section>')
 }
 function skip(){
  stop()
  openBox('<section class="gameMenu"><h2>마지막 대사로 이동할까요?</h2>'+btn('dlg.close();turn(nextLine(cur.lines.length-1,-1))','이동','primary')+'</section>')
 }
 function stop(){
  auto=false;clearTimeout(timeout)
  const b=$('.autoKey')
  if(b){b.setAttribute('aria-pressed','false');b.querySelector('span').textContent='OFF'}
 }
 function toggle(){
  if(auto)return stop()
  auto=true;$('.autoKey').setAttribute('aria-pressed','true')
  $('.autoKey span').textContent='ON';schedule()
 }
 const blocked=()=>cur.lines[line][5]?.options||$('.stage .clipBox')||nextLine(line+1,1)>=cur.lines.length
 function schedule(){
  clearTimeout(timeout)
  if(!auto)return
  if(blocked()||dlg.open||document.hidden)return stop()
  timeout=setTimeout(()=>{
   if(!active()||dlg.open||document.hidden||blocked())return stop()
   turn(line+1)
  },Math.max(2600,1300+cur.lines[line][1].length*87))
 }
 function hide(){
  stop()
  document.body.classList.toggle('hideGame')
 }
 function advance(){
  if(document.body.classList.contains('hideGame'))return hide()
  if(!blocked())turn(line+1)
 }
 let panClock
 function panorama(stage){
  const info=sceneCues.pans[cur.num]
  const at=info&&Object.keys(info).reverse().find(n=>+n<=line)
  const img=stage.querySelector('.sceneFrame')
  if(!at||!img||cur.lines[line][2]!==info[at][1]){panClock=null;return}
  const [from,to,vertical,duration]=info[at],id=cur.num+'/'+at
  if(panClock?.id!==id)panClock={id,start:performance.now()}
  const elapsed=performance.now()-panClock.start
  if(elapsed>=duration*1000||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const pane=document.createElement('div')
  pane.className='panWindow'
  const strip=document.createElement('div')
  strip.className=vertical?'panVertical':'panAcross'
  img.replaceWith(pane);pane.append(strip)
  strip.innerHTML=pic(from,'panStart')
  strip.append(img)
  strip.animate([{transform:'none'},{transform:vertical?'translateY(-100%)':'translateX(-100%)'}],{duration:duration*1000,delay:-elapsed,fill:'both',easing:'ease-in-out'})
 }
 function frame(){
  const stage=$('.stage')
  panorama(stage)
  stage.onclick=e=>{
   if(e.target.closest('button,a,input,video,.clipBox,.decisions')||dlg.open||getSelection()?.toString())return
   advance()
  }
  Soundtrack.sync();schedule();paintFull()
 }
 function key(e){
  if(e.key==='Escape'&&document.body.classList.contains('hideGame')){hide();return true}
  if(e.key==='Escape'&&document.fullscreenElement){full();return true}
  if(e.key.toLowerCase()==='f'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){full();return true}
  if(e.key==='ArrowRight'||(e.code==='Space'&&!e.target.closest('button,a'))){
   e.preventDefault();advance();return true
  }
  return false
 }
 function paintFull(){
  $('.fullKey')?.setAttribute('aria-pressed',String(!!document.fullscreenElement))
 }
 async function full(){
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
  }catch{openBox('<p>이 브라우저에서는 전체 화면을 사용할 수 없습니다.</p>')}
 }
 document.addEventListener('fullscreenchange',paintFull)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 new MutationObserver(()=>{if(dlg.open)stop()}).observe(dlg,{attributes:true,attributeFilter:['open']})
 function leave(){
  stop();panClock=null;Soundtrack.reset()
  document.body.classList.remove('hideGame')
  if(active()&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 }
 return {bar,frame,toggle,stop,hide,skip,key,full,leave,options}
})()