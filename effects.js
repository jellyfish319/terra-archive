// A command carries the following dialogue index, offset, clip or operation,
// channel, volume, loop flag, fade time and optional decision predicate.
const SceneFX=(()=>{
 let context,bus,limiter,scene=-1,cursor=-1,notice='',lifetime=new AbortController()
 const live=new Set(),cache=new Map(),timers=new Set()
 const enabled=()=>st.sfxEnabled!==false
 const volume=()=>Math.max(0,Math.min(1,Number(st.sfxVolume??.5)))
 const file=location.protocol==='file:'
 function paint(){
  const toggle=$('#fxToggle')
  if(!toggle)return
  toggle.textContent=enabled()?'끄기':'켜기'
  toggle.setAttribute('aria-pressed',String(enabled()))
  $('#fxState').textContent=notice
 }
 function setLevel(){
  if(bus)bus.gain.value=volume()
  if(file)for(const s of live)if(s.el)s.el.volume=Math.min(1,volume()*s.level)
 }
 function attach(ctx){
  if(context===ctx)return
  context=ctx;bus=ctx.createGain()
  limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-6;limiter.ratio.value=12;limiter.knee.value=4
  bus.connect(limiter);limiter.connect(ctx.destination);setLevel()
 }
 function fetchClip(name){
  const hit=cache.get(name)
  if(hit){cache.delete(name);cache.set(name,hit);return hit}
  const {signal}=lifetime
  const request=(async()=>{
   const url=(name.startsWith('m_')?'bgm/':'sfx/')+encodeURIComponent(name)+'.mp3'
   let bytes
   if(sceneCues.vault)bytes=await ArchiveStream.read(name,signal)
   else{
    const res=await fetch(url,{signal})
    if(!res.ok)throw Error('effect')
    bytes=await res.arrayBuffer()
   }
   if(!signal.aborted)return context.decodeAudioData(bytes)
  })()
  cache.set(name,request)
  // Bound decoded samples, including long weather and machinery loops.
  request.then(buffer=>{
   if(!buffer||signal.aborted)return
   request.size=buffer.length*buffer.numberOfChannels*4
   let bytes=0
   for(const [k,v] of [...cache].reverse()){
    bytes+=v.size||0
    if(bytes>24*1024*1024)cache.delete(k)
   }
  },()=>{if(cache.get(name)===request)cache.delete(name)})
  return request
 }
 function drop(s){
  if(!live.delete(s))return
  if(s.node){s.node.onended=null;s.node.stop();s.node.disconnect();s.gain.disconnect()}
  if(s.el){s.el.onended=null;s.el.pause();s.el.removeAttribute('src')}
  clearInterval(s.ramp)
 }
 function level(s,to,seconds=0){
  s.level=to
  if(s.gain){
   const g=s.gain.gain,t=context.currentTime
   if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t)
   else{const prev=g.value;g.cancelScheduledValues(t);g.setValueAtTime(prev,t)}
   if(seconds)g.linearRampToValueAtTime(to,t+seconds)
   else g.setValueAtTime(to,t)
  }else if(s.el){
   clearInterval(s.ramp)
   const initial=s.el.volume,begin=performance.now(),target=Math.min(1,volume()*to)
   if(!seconds)s.el.volume=target
   else s.ramp=setInterval(()=>{
    const f=Math.min(1,(performance.now()-begin)/(1000*seconds))
    s.el.volume=initial+(target-initial)*f
    if(f===1){clearInterval(s.ramp);if(s.stopping)drop(s)}
   },25)
  }
 }
 function stop(s,fade){
  if(!fade)return drop(s)
  s.stopping=true
  if(!s.el&&!s.node){s.fadeOut=fade;return}
  level(s,0,fade)
  if(s.node)s.node.stop(context.currentTime+fade)
 }
 function execute(row,restored=false){
  const [,delay,name,ch,v,loop,fade]=row
  if(name==='-'||name==='='){
   for(const s of live)if(!s.stopping&&(!ch||ch===s.channel)){
    if(name==='-')stop(s,fade)
    else level(s,v,fade)
   }
   return
  }
  if(ch)for(const s of live)if(!s.stopping&&s.channel===ch)drop(s)
  const s={row,channel:ch,loop,level:v,at:cursor}
  live.add(s)
  const error=()=>{
   if(!live.has(s))return
   drop(s);notice='효과음을 불러오지 못했어요. 다음 장면에서 다시 시도합니다.';paint()
  }
  if(file){
   s.el=new Audio((name.startsWith('m_')?'bgm/':'sfx/')+encodeURIComponent(name)+'.mp3')
   s.el.loop=!!loop;s.el.onended=()=>drop(s)
   s.el.volume=0;level(s,v,restored?0:fade);s.el.play().catch(error)
   return
  }
  fetchClip(name).then(buffer=>{
   if(!buffer||!live.has(s))return
   const node=context.createBufferSource()
   s.node=node;node.buffer=buffer;node.loop=!!loop
   s.gain=context.createGain();s.gain.gain.value=0
   node.connect(s.gain);s.gain.connect(bus)
   level(s,s.level,restored||s.stopping?0:fade)
   node.onended=()=>drop(s);node.start()
   if(s.fadeOut)stop(s,s.fadeOut)
   if(notice){notice='';paint()}
  }).catch(error)
 }
 function clearPending(){
  for(const id of timers)clearTimeout(id)
  timers.clear()
 }
 function reset(){
  cursor=scene=-1;clearPending()
  for(const s of live)drop(s)
  lifetime.abort();lifetime=new AbortController();cache.clear();notice=''
 }
 function allowed(row){
  const gate=row[7]
  return !gate||gate[1].includes(choiceAt(gate[0]))
 }
 function sync(){
  if(!enabled()||document.hidden||(!file&&context?.state!=='running'))return
  if(scene===cur.num&&cursor===line)return
  const rows=sceneCues.sfx?.[cur.num]||[]
  const jump=scene!==cur.num||cursor<0||nextLine(cursor+1,1)!==line
  if(jump)reset()
  clearPending()
  scene=cur.num;cursor=line
  const loops=new Map(),batch=[]
  for(const row of rows){
   const [n,,op,ch,v,loop]=row
   if(!allowed(row))continue
   if(n===line){batch.push(row);continue}
   if(n>line){
    if(n===cur.lines.length&&line===n-1)batch.push(row)
    continue
   }
   // Seek by folding persistent channels. Past one-shots never replay.
   if(op==='-'||op==='='){
    for(const [key,item] of loops)if(!ch||key===ch){
     if(op==='-')loops.delete(key)
     else item.volume=v
    }
   }else if(loop)loops.set(ch||op,{row,volume:v})
   else if(ch)loops.delete(ch)
  }
  for(const s of live){
   if(s.stopping){if(!s.node&&!s.el)drop(s);continue}
   if(!s.loop){
    if(!s.node&&!s.el)drop(s)
    else if(cursor-s.at>1)stop(s,.08)
    continue
   }
   const key=s.channel||s.row[2],wanted=loops.get(key)
   if(wanted?.row===s.row){
    if(s.level!==wanted.volume)level(s,wanted.volume,.1)
    loops.delete(key)
   }else if(!batch.some(r=>r[2]==='-'&&(!r[3]||r[3]===s.channel)))stop(s,.1)
  }
  for(const {row,volume:v} of loops.values()){
   if(batch.some(r=>r[2]==='-'&&!r[1]&&!r[6]&&(!r[3]||r[3]===row[3])))continue
   execute(row,true)
   for(const s of live)if(s.row===row)level(s,v)
  }
  for(const row of batch){
   const wait=row[1]+(row[0]===line?0:Math.max(2,cur.lines[line][1].length*.075))
   if(!wait){execute(row);continue}
   if(!file&&row[2].length>1)fetchClip(row[2]).catch(()=>{})
   const id=setTimeout(()=>{timers.delete(id);execute(row)},wait*1000)
   timers.add(id)
  }
 }
 function bind(unlock){
  $('#fxToggle').onclick=()=>{
   st.sfxEnabled=!enabled();save()
   if(!enabled())reset()
   else {unlock();sync()}
   paint()
  }
  const slider=$('#fxGain')
  slider.value=Math.round(volume()*100)
  slider.oninput=()=>{
   st.sfxVolume=+slider.value/100
   slider.nextElementSibling.value=slider.value+'%';setLevel()
  }
  slider.oninput();slider.onchange=save;paint()
 }
 return {attach,enabled,bind,sync,reset}
})()
