// PeerServer provides signaling. Only a peer proving the owner's key on this DTLS channel can sync.
const ArchiveRadio=(()=>{
 const bytes=s=>new TextEncoder().encode(s)
 const hash=x=>crypto.subtle.digest('SHA-256',x)
 const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 const encode=b=>btoa(String.fromCharCode(...new Uint8Array(b)))
 const names=()=>new Set(Object.values(sceneCues.audio).flatMap(t=>Object.values(t).flatMap(c=>c.slice(1,3))).filter(Boolean))
 const options={config:{iceServers:[{urls:'stun:stun.l.google.com:19302'}]}}
 async function room(seed){
  const base=encode(seed)
  const host='terra-'+Array.from(new Uint8Array(await hash(bytes('room:'+base))).slice(0,16),x=>x.toString(16).padStart(2,'0')).join('')
  const key=await crypto.subtle.importKey('raw',seed,{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
  function proof(conn,challenge,role){
   const pc=conn.peerConnection
   const prints=[pc.localDescription,pc.remoteDescription].map(s=>s.sdp.match(/^a=fingerprint:sha-256 (.+)$/mi)[1].trim()).sort()
   return bytes(JSON.stringify([challenge,role,...prints]))
  }
  return {host,sign:async(...args)=>encode(await crypto.subtle.sign('HMAC',key,proof(...args))),
   check:(sig,...args)=>crypto.subtle.verify('HMAC',key,decode(sig),proof(...args))}
 }
 async function host(seed){
  if(location.hostname!=='terra.example')return
  const r=await room(decode(seed)),allowed=names()
  let backoff=3000
  function start(){
   const server=new Peer(r.host,options)
   server.on('open',()=>{window.syncReady=true;backoff=3000})
   server.on('error',()=>{})
   server.on('disconnected',()=>{
    window.syncReady=false
    setTimeout(()=>{server.destroy();start()},backoff);backoff=Math.min(60000,backoff*2)
   })
   server.on('connection',conn=>{
    const challenge=crypto.randomUUID()
    let verified=false,busy=false,timer=setTimeout(()=>conn.close(),16000)
    conn.on('close',()=>clearTimeout(timer))
    conn.on('error',()=>conn.close())
    conn.on('open',()=>conn.send(challenge))
    conn.on('data',async data=>{
     if(busy||typeof data!=='string'||data.length>128)return conn.close()
     busy=true
     try{
      if(!verified){
       if(!await r.check(data,conn,challenge,'reader'))return conn.close()
       verified=true
       conn.send(await r.sign(conn,challenge,'host'))
       return
      }
      if(!allowed.has(data))return conn.close()
      clearTimeout(timer)
      timer=setTimeout(()=>conn.close(),90000)
      const res=await fetch('bgm/'+encodeURIComponent(data)+'.mp3')
      if(!res.ok)throw Error()
      const buffer=await res.arrayBuffer()
      for(let i=0;i<buffer.byteLength;i+=16384){
       while(conn.open&&conn.dataChannel.bufferedAmount>524288)await new Promise(done=>setTimeout(done,10))
       if(!conn.open)return
       conn.send(buffer.slice(i,i+16384))
      }
      conn.send(String(buffer.byteLength))
     }catch{conn.close()}finally{busy=false}
    })
   })
  }
  start()
 }
 function connect(r){
  const client=new Peer(crypto.randomUUID(),options)
  let closed=false,request,timer,conn,verified=false,challenge
  function close(){
   if(closed)return
   closed=true;clearTimeout(timer);client.destroy();request?.reject(Error('offline'))
  }
  function timeout(ms){clearTimeout(timer);timer=setTimeout(close,ms)}
  client.on('error',close)
  client.on('open',()=>{
   conn=client.connect(r.host,{serialization:'raw',reliable:true})
   conn.on('close',close);conn.on('error',close)
   conn.on('data',async data=>{
    try{
     if(!request)return close()
     if(!challenge){
      if(typeof data!=='string'||data.length!==36)return close()
      challenge=data;conn.send(await r.sign(conn,challenge,'reader'));return
     }
     if(!verified){
      if(!await r.check(data,conn,challenge,'host'))return close()
      verified=true;conn.send(request.name);return
     }
     timeout(45000)
     if(typeof data!=='string'){
      request.size+=data.byteLength
      if(!(data instanceof ArrayBuffer)||request.size>32*1024*1024)return close()
      request.parts.push(data);return
     }
     if(+data!==request.size||!request.size)return close()
     request.resolve(new Blob(request.parts).arrayBuffer());request=null
    }catch{close()}
   })
  })
  return {get closed(){return closed},close,read(name){
   if(closed||request)throw Error()
   timeout(verified?45000:16000)
   return new Promise((resolve,reject)=>{
    request={name,resolve,reject,parts:[],size:0}
    if(verified)conn.send(name)
   })
  }}
 }
 async function library(){
  const raw=localStorage.getItem('terra-archive-v1')
  if(!raw)throw Error('access')
  const r=await room(await hash(bytes('terra-radio-v1:'+raw)))
  const key=await crypto.subtle.importKey('raw',await hash(bytes('terra-device-v1:'+raw)),'AES-GCM',false,['encrypt','decrypt'])
  const db=await new Promise((ok,no)=>{
   const q=indexedDB.open('terra-audio-v1-'+r.host.slice(-24),1)
   q.onupgradeneeded=()=>q.result.createObjectStore('bgm')
   q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)
  })
  function store(method,...args){
   return new Promise((ok,no)=>{
    const t=db.transaction('bgm',method==='put'?'readwrite':'readonly')
    const q=t.objectStore('bgm')[method](...args)
    t.oncomplete=()=>ok(q.result);t.onabort=()=>no(t.error)
   })
  }
  const tracks=[...names()],have=new Set(await store('getAllKeys'))
  let peer,downloading=false,epoch=0,queue=Promise.resolve()
  const fields=(name,iv)=>({name:'AES-GCM',iv,additionalData:bytes(name)})
  async function get(name){
   if(have.has(name)){
    try{
     const {iv,data}=await store('get',name)
     return await crypto.subtle.decrypt(fields(name,iv),key,data)
    }catch{have.delete(name)}
   }
   if(!peer||peer.closed)peer=connect(r)
   const buffer=await peer.read(name)
   const iv=crypto.getRandomValues(new Uint8Array(12)),data=await crypto.subtle.encrypt(fields(name,iv),key,buffer)
   await store('put',{iv,data},name)
   have.add(name)
   return buffer
  }
  function read(name){
   const result=queue.then(()=>get(name))
   queue=result.then(()=>{},()=>{})
   return result
  }
  return {read,get total(){return tracks.length},get count(){return tracks.reduce((n,x)=>n+have.has(x),0)},
   get busy(){return downloading},async sync(update){
    if(downloading){downloading=false;epoch++;return}
    const id=++epoch;downloading=true
    try{
     for(const name of tracks){
      if(id!==epoch)break
      if(!have.has(name)){await read(name);update()}
     }
    }finally{if(id===epoch)downloading=false;update()}
   }
  }
 }
 return {host,library}
})()
