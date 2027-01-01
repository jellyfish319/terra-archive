// Encrypted personal objects only. The track index ships inside the sealed cue table.
const ArchiveStream=(()=>{
 const utf8=s=>new TextEncoder().encode(s)
 const root='https://jellyfish319.github.io/terra-audio/'
 let key
 async function open(){
  const raw=localStorage.getItem('terra-archive-v1')
  if(!/^[A-Za-z0-9_-]{43}$/.test(raw||''))throw Error('access')
  const bytes=Uint8Array.from(atob(raw.replaceAll('-','+').replaceAll('_','/')+'='),x=>x.charCodeAt(0))
  const base=await crypto.subtle.importKey('raw',bytes,'HKDF',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:utf8('terra-archive'),info:utf8('audio-v1')},base,{name:'AES-GCM',length:256},false,['decrypt'])
 }
 async function read(name,signal){
  const id=sceneCues.vault?.[name]
  if(!id||!/^[a-f0-9]{64}$/.test(id))throw Error('missing')
  if(!key)key=await open()
  const request=new AbortController()
  const stop=()=>request.abort()
  if(signal.aborted)stop()
  signal.addEventListener('abort',stop,{once:true})
  const timeout=setTimeout(stop,30000)
  try{
   const res=await fetch(root+id+'.bin',{signal:request.signal,redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'})
   if(!res.ok)throw Error('network')
   const b=new Uint8Array(await res.arrayBuffer())
   if(b.length<=28||b.length>32*1024*1024+28)throw Error('bad file')
   return await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData:utf8('audio-v1/'+name)},key,b.subarray(12))
  }finally{clearTimeout(timeout);signal.removeEventListener('abort',stop)}
 }
 return {read}
})()
