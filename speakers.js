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
for(const [label,key] of Object.entries(evidence.roleArt||{}))guestSprites.set(label,key)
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
 // Off-screen narration or a broadcast can leave a listener lit.
 const audioOnly=/^(?:방송|스피커 소리|통신기 소리|휴대폰에서 들리는 소리|더블린 통신기|선택|선택지|PRTS|통신음|TV 소리|라디오|방송 소리|수화기 너머 목소리|일기)$/
 const ambiguous=/^[?？…]+$|^(?:그|그녀|누군가|누군지 모를 사람|사람들|일동|모두|남자|여자|소년|소녀|아이|청년|노인|아버지|어머니|병사|관중)$/
 const anonymous=/^[?？…]+$|^(그|그녀|누군가|누군지 모를 사람)$|(?:남자|여자|남성|여성|여인|청년|소녀|소년|아이|노인|사내|인물|사람|낯선 자|정체불명의 자)$/
 const roleSprites=new Map([
  ['story_mberry_1_1', ['구조대 대장','avg_npc_798_1']],
  ['story_glider_1_1', ['리디아','avg_npc_004']],
  ['story_dagda_1_1', ['핀','']]
 ])
 function confirmed(e){
  if(events.has(e))return events.get(e)
  const matches=new Map(),byChapter=new Map(),labels=new Map(),across=new Map()
  for(const s of list(e)){
   const local=new Map(),roles=new Map()
   byChapter.set(s,local)
   s.lines.forEach((r,n)=>{
    const w=r[0]
    if(!w||r[5]||audioOnly.test(w))return
    const key=costume(r)
    if(!key)return
    const i=who(w,s,n)
    if(i!=null){
     register(local,key,identity(i))
     register(matches,key,identity(i))
    }
    if(ambiguous.test(w)||/소리|목소리|소음|방송|통신기|일동|들$/.test(w))return
    if(!roles.has(w))roles.set(w,new Map())
    const counts=roles.get(w)
    counts.set(key,(counts.get(key)||0)+1)
    if(!across.has(w))across.set(w,new Map())
    const union=across.get(w)
    union.set(key,(union.get(key)||0)+1)
   })
   labels.set(s,roles)
  }
  const data={matches,byChapter,labels,across}
  events.set(e,data)
  return data
 }
 // Repeated solo cues. Do not carry a title over to another event.
 const recurring=new Map([
  ['act49side',['진룡','avg_npc_2132_1']],
  ['story_whispr_set_1',['라라','avg_npc_045']],
  ['main_17',['차분한 청년','avg_npc_2225_1']],
  ['main_16',['나댜','avg_npc_1964_1']],
  ['act39side',['세스크','avg_npc_1591_1']],
  ['story_haini_set_1',['파푸스','avg_npc_1396_1']]
 ])
 function recover(s,r,w){
  const data=confirmed(s.e),roles=data.labels.get(s)?.get(w)
  const scoped=recurring.get(E[s.e].key)
  if(scoped?.[0]===w){
   const matches=data.across.get(w)
   if(matches?.size===1&&matches.get(scoped[1])>=3)return scoped[1]
  }
  if(r[5])return ''
  if(!roles){
   // Require the exact rare name, repeated in the same event AND the matching actor on screen.
   const pool=data.across.get(w)
   if(pool?.size!==1||!/^([가-힣]{2,9})$/.test(w)||/병사|멤버|대원|기사|주민|시민|직원|관객|원$|자$|들$|여성|남성|소녀|소년/.test(w))return ''
   const [[key,count]]=pool
   return count>=3&&r[4].slice(0,2).some(k=>k&&costumeKey(k)===key)?key:''
  }
  const present=new Set(r[4].slice(0,2).filter(k=>k&&k!=='char_empty').map(costumeKey))
  if(r[4].includes('char_empty')&&roles.size===1){
   const [[key,count]]=roles
   if(count>=2)return key
  }
  if(present.size){
   const matching=[...present].filter(k=>roles.has(k))
   if(matching.length===1)return matching[0]
   if(roles.size===1&&r[4][2]===-1&&/^(?:아픈 아이|괴상한 환자|영리한 상인|피곤한 농부|긴장한 패밀리 멤버|기획사 사장|은행장|수상한 기계)$/.test(w)){
    const [[key,count]]=roles
    if(count>=3&&data.across.get(w)?.size===1)return key
   }
   return ''
  }
  if(roles.size!==1||/병사|멤버|오퍼레이터|용병|전사|대원|관객|기자|주민|시민|직원|경비병/.test(w))return ''
  const [[key,count]]=roles
  return count>=2?key:''
 }
 return (s,n)=>{
  const r=s.lines[n],w=r[0]
  if(!w||r[5]?.options)return {}
  // Keep anonymous sound cues unlinked. A source-verified caller may speak over the radio.
  if(audioOnly.test(w)&&!(w==='통신기 소리'&&s.speaking?.[n]!=null))return {}
  // In 오랜만 the siblings speak from off screen before Rockrock identifies both.
  if(s.id==='level_act13mini_st01'&&w==='???'){
   const reveal=[['락락 누나, 잠깐만요!','아근'],['(오빠, 여긴 너무 신기해','소백'],['(하하, 그러게. 나도 이렇게','아근']].find(([prefix])=>r[1].startsWith(prefix))
   if(reveal)return {person:speakerIds.get(reveal[1])}
  }
  const role=roleSprites.get(s.id)
  if(role&&role[0]===w)return role[1]?{key:role[1]}:{}
  const person=who(w,s,n)
  if(s.voiceArt&&Object.hasOwn(s.voiceArt,n))return {person,key:s.voiceArt[n]}
  if(person!=null)return {person}
  const focused=costume(r)
  const key=focused||recover(s,r,w)
  if(!key)return {}
  const owner=s.stageRoles?.[artBase(key)]?stageOwner(s,n,key):owners.get(artBase(key))
  if(owner!=null&&/소리$|통신기$/.test(w)&&!DB.cast[owner].npc)return {}
  if(focused&&anonymous.test(w)&&!Object.hasOwn(s.speaking||{},n)&&key!=='avg_npc_1901_1'&&owner!=null){
   const {byChapter,matches}=confirmed(s.e),local=byChapter.get(s)
   if((local?.has(key)?local.get(key):matches.get(key))===owner)return {person:owner}
  }
  return {key}
 }
})()
