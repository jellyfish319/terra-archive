const root=self.registration.scope, sessions=new Map(), inflight=new Map()
self.oninstall=()=>self.skipWaiting()
self.onactivate=e=>e.waitUntil(self.clients.claim())
async function unpack(key,name){
 const r=await fetch(root+'pack/'+name+(name==='index.bin'?'?format=2':''),{cache:(name==='index.bin'||name.endsWith('.js.bin'))?'no-cache':'default'})
 if(!r.ok)throw Error('archive '+r.status)
 const b=new Uint8Array(await r.arrayBuffer())
 return crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:new TextEncoder().encode(name)},key,b.slice(12))
}
async function setup(id,value){
 const key=await crypto.subtle.importKey('raw',value,'AES-GCM',false,['decrypt'])
 const index=JSON.parse(new TextDecoder().decode(await unpack(key,'index.bin')))
 const alive=new Set((await self.clients.matchAll()).map(c=>c.id))
 for(const client of sessions.keys())if(!alive.has(client))sessions.delete(client)
 sessions.set(id,{key,index})
}
self.onmessage=e=>e.data==='scene-format'?e.ports[0].postMessage(3):e.waitUntil(setup(e.source.id,e.data).then(()=>e.ports[0].postMessage(true),()=>e.ports[0].postMessage(false)))
async function serve(e,path){
 const id=e.clientId
 if(!sessions.has(id)){
  const c=await self.clients.get(id)
  if(!c)return new Response(null,{status:403})
  if(!inflight.has(id))inflight.set(id,new Promise((resolve,reject)=>{
   const q=new MessageChannel()
   q.port1.onmessage=m=>setup(id,m.data).then(resolve,reject)
   c.postMessage('resume',[q.port2])
  }).finally(()=>inflight.delete(id)))
  await inflight.get(id)
 }
 const s=sessions.get(id),item=s.index[path]
 if(!item)return new Response(null,{status:404})
 const [num,start,length]=item,name=num+'.bin',tag=id+':'+name
 if(!inflight.has(tag))inflight.set(tag,unpack(s.key,name).finally(()=>inflight.delete(tag)))
 const data=await inflight.get(tag)
 let type=path.endsWith('.js')?'application/javascript; charset=utf-8':'image/webp'
 let body=new Uint8Array(data,start,length)
 if(typeof num==='string'||item[3]==='gzip'){
  body=new Blob([body]).stream().pipeThrough(new DecompressionStream('gzip'))
 }else if(item[3]==='avif'){
  type='image/avif'
 }else if(item[3]==='layers'){
  // One self-contained image keeps expression and body in lockstep, also in the gallery.
  const [offset,size,w,h,x,y,pw,ph]=item.slice(4)
  const base=new Uint8Array(data,offset,size)
  type='image/svg+xml'
  body=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><image width="${w}" height="${h}" href="data:image/webp;base64,${encode(base)}"/><image x="${x}" y="${y}" width="${pw}" height="${ph}" href="data:image/webp;base64,${encode(body)}"/></svg>`
 }
 return new Response(body,{headers:{'Content-Type':type,'Cache-Control':'private, no-store'}})
}
function encode(bytes){
 if(bytes.toBase64)return bytes.toBase64()
 let binary=''
 for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384))
 return btoa(binary)
}
self.onfetch=e=>{
 if(!e.request.url.startsWith(root)||!e.clientId)return
 const path=decodeURIComponent(e.request.url.slice(root.length).split('?')[0]).toLowerCase()
 if(path.endsWith('.webp')||path.startsWith('motions/')||['data.js','cues.js','evidence.js','storylines.js','insignia.js','motions.js'].includes(path))e.respondWith(serve(e,path))
}
