// These guests have a verified scene sprite, but no separate dossier.
const guestSprites=new Map(Object.entries({
 "가루크 요시츠네": "avg_4215_buddyd_1~1-5",
 "거상의 딸": "avg_npc_142",
 "구조대 대장 (임시 구조대)": "avg_npc_1559_1",
 "구조대 대장 (춘건)": "avg_npc_798_1",
 "그림": "avg_npc_054",
 "나디": "avg_npc_1043_1",
 "나지르": "avg_npc_012",
 "덕씨 삼촌": "avg_npc_005",
 "데블린": "avg_npc_492_1",
 "라나": "avg_npc_004",
 "라라": "avg_npc_045",
 "러버": "avg_npc_973_1",
 "리디아 (아토풀루 가문)": "avg_npc_2067_1",
 "리디아 (허니베리의 소꿉친구)": "avg_npc_004",
 "문씨 이모": "avg_npc_1641_1",
 "미나": "char_016_medic",
 "미오 (극동)": "avg_npc_1901_1~13",
 "비터 루트": "avg_npc_012",
 "살마": "avg_npc_499_1",
 "아이루 마사무네": "avg_4215_buddyc_1~1-6",
 "야나": "avg_npc_2321_1~11-2",
 "에이키치": "avg_npc_757_1",
 "오키요": "avg_npc_759_1",
 "율리오": "avg_npc_523_1",
 "지아나": "avg_npc_045",
 "카니팔라트의 어머니": "avg_npc_963_1",
 "카딤": "avg_npc_090",
 "케빈": "avg_npc_080",
 "코로세럼의 프로젝트 매니저": "avg_npc_177",
 "콘트레일의 어머니": "avg_npc_524_1",
 "크라이데의 할아버지": "avg_npc_495_1",
 "텔라라": "avg_npc_163",
 "흑요석 광부": "avg_npc_998_1"
}))
const costumeKey=pose=>pose.replace(/~\d+/,'')
const spriteFace=key=>'<span class="face opFace" aria-hidden="true" style="background-image:url(castface/'+key+'.webp)"></span>'

// Resolve the portrait only. Preserve the script label, search index and relationship evidence.
const novelSpeaker=(()=>{
 const owners=new Map(),events=new Map()
 function register(map,key,i){
  map.set(key,map.has(key)&&map.get(key)!==i?null:i)
 }
 for(const i of cast)for(const key of DB.cast[i].artKeys)register(owners,key,identity(i))
 function focus([a,b,f]){
  if(a==='char_empty')a=''
  if(b==='char_empty')b=''
  if(f===1)return a
  if(f===2)return b
  return f===0&&!(a&&b)?a||b:''
 }
 function costume(r){
  const pose=focus(r[4])
  return pose&&pose!=='char_empty'?costumeKey(pose):''
 }
 // A broadcast can leave the listener lit. Also exclude the restored script
 // whose missing actor (아근) leaves a previous speaker in the scene.
 const audioOnly=new Set(['방송','스피커 소리','통신기 소리','휴대폰에서 들리는 소리','더블린 통신기'])
 const anonymous=/^[?？…]+$|^(그|그녀|누군가|누군지 모를 사람)$|(?:남자|여자|남성|여성|여인|청년|소녀|소년|아이|노인|사내|인물|사람|목소리|낯선 자|정체불명의 자)$/
 function localRole(s,w){
  return w==='미오'&&E[s.e].key==='act44side'||w==='구조대 대장'&&s.id==='story_mberry_1_1'||
    w==='리디아'&&s.id==='story_glider_1_1'||w==='핀'&&s.id==='story_dagda_1_1'
 }
 function confirmed(e){
  if(events.has(e))return events.get(e)
  const matches=new Map(),byChapter=new Map()
  // Look in both directions, requiring a named line and a unique matching art owner.
  // Never bind a display name such as ??? globally or merge different costume layers.
  for(const s of list(e)){
   const local=new Map()
   byChapter.set(s,local)
   s.lines.forEach((r,n)=>{
    if(!r[0]||r[5]?.options||Array.isArray(r[5])||localRole(s,r[0]))return
    const i=who(r[0],s,n)
    if(i==null)return
    const key=costume(r)
    if(key){register(local,key,identity(i));register(matches,key,identity(i))}
   })
  }
  const lookup=(s,key)=>byChapter.get(s)?.has(key)?byChapter.get(s).get(key):matches.get(key)
  events.set(e,lookup)
  return lookup
 }
 return (s,n)=>{
  const r=s.lines[n],w=r[0]
  if(!w||r[5]?.options||audioOnly.has(w)||w==='아근'&&E[s.e].key==='act13mini')return {}
  const local=localRole(s,w),person=who(w,s,n)
  if(person!=null&&!local)return {person}
  const key=costume(r)
  if(!key)return {}
  // Distinct named roles may reuse the same art. Keep their sprite without a profile link.
  if(anonymous.test(w)&&!local&&!Object.hasOwn(s.speaking||{},n)&&key!=='avg_npc_1901_1'){
   const owner=owners.get(artBase(key))
   if(owner!=null&&confirmed(s.e)(s,key)===owner)return {person:owner}
  }
  return {key}
 }
})()
