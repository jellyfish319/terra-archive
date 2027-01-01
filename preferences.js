// Reading style is shared by the paper, the scene dialogue and their live preview.
// The original four theme numbers remain valid in saved libraries.
const readingDefaults={theme:4,typeface:'sans',size:19,leading:1.8,weight:400}
const readingThemes=['night','sepia','white','slate','auto']
const readingFonts={sans:'TerraSans, sans-serif',serif:'TerraSerif, Batang, serif',system:'system-ui, sans-serif'}
function readingPrefs(s){
 const allowed=(items,value,fallback)=>items.includes(value)?value:fallback
 return {
  theme:allowed([0,1,2,3,4],s.theme,4),
  typeface:allowed(Object.keys(readingFonts),s.typeface,'sans'),
  size:Math.round(Math.max(15,Math.min(33,Number(s.size)||19))),
  leading:allowed([1.5,1.8,2.1],s.leading,1.8),
  weight:allowed([400,700],s.weight,400)
 }
}
function applyType(el,pref){
 const p=readingPrefs(pref)
 el.dataset.paper=readingThemes[p.theme]
 el.style.setProperty('--reading',p.size/16+'rem')
 el.style.setProperty('--prose',readingFonts[p.typeface])
 el.style.setProperty('--leading',p.leading)
 el.style.setProperty('--weight',p.weight)
}
function stylePage(){
 applyType($('#page'),st)
 applyType($('.readbar'),st)
}
// Also used by the Windows reader review harness.
function theme(id){st.theme=id;save();stylePage()}
function readBar(s){
 const scene=stageOn()
 const modes=(s.rich??E[s.e].rich)?btn('changeMode()',icon(scene?'book-open':'images')+'<span>'+(scene?'소설':'장면')+' 모드</span>','swapView',scene?'소설 모드':'장면 모드'):''
 return `<div class="readbar">
 <a class="readExit" href="#event/${s.e}" aria-label="${esc(titles[s.e])} 목록">${icon('arrow-left')}<strong>${esc(s.code)}</strong></a>
 <span class="readTitle">${esc(s.title)}</span><b id="pct"></b>
 <div class="readActions">${modes}${btn('contextInfo()',icon('library'),'','장면 정보와 목차')}${btn('settings()',icon('settings-2'),'','환경 설정')}</div></div><div id="page"></div>`
}
function sceneFoot(end){
 const hasNext=nextLine(line+1,1)<cur.lines.length
 return `<footer>
 <span class="sceneIndex">${line+1}<span> / </span>${cur.lines.length}</span>
 <button onclick="turn(line-1)" aria-label="이전 대사" title="이전 대사" ${nextLine(line-1,-1)<0?'disabled':''}>${icon('arrow-left')}</button>
 ${hasNext?btn('turn(line+1)','다음'+icon('arrow-right'),'primary','다음 대사'):end}
 </footer>`
}
function prefsSample(){
 const active=route==='read'&&cur
 const story=active?cur:S[0]
 const r=active?cur.lines[line]:story.lines.find(row=>row[0]&&row[1]&&row[2]&&row[4]?.[0])
 const [w,t,bg]=r||[]
 const text=r?.[5]?.options?.map(x=>x[1]).join('\n')||t||story.title
 const background=bg||covers[story.e]
 return `<div id="typeSample" data-scroll-region tabindex="0" aria-label="읽기 미리보기">
 ${background?`<div class="sampleArt" style="background-image:url(${background}.webp)">${r?.[4]?figures(r):''}</div>`:''}
 <div class="sampleLine${w?'':' noSpeaker'}">${w?'<b>'+esc(w)+'</b>':''}${esc(text)}</div></div>`
}
function optionSet(name,items,label,cls=''){
 return `<div class="optionSet ${cls}" role="group" aria-label="${label}">${items.map(([k,t])=>
 `<button type="button" data-pref="${name}" data-value="${k}">${t}</button>`).join('')}</div>`
}
function settings(){
 let draft={...readingPrefs(st),skin:document.documentElement.dataset.skin}
 const scene=route==='read'&&stageOn()
 const motion=st.quiet?'off':st.forceMotion?'on':'system'
 const palette=[[4,'기본'],[2,'백색'],[1,'세피아'],[3,'회색'],[0,'야간']]
 const sampleTabs=optionSet('sample',[[0,'소설'],[1,'장면']],'미리보기 모드')
 draft.sample=scene?1:0
 openBox(`<div id="preferences">
 <div class="prefHead"><h2>환경 설정</h2><div class="optionSet" role="group" aria-label="설정 항목"><button aria-pressed="true" data-section="reading">읽기</button><button aria-pressed="false" data-section="general">일반</button></div></div>
 <div class="prefContent" id="readPrefs">
 <div class="prefPreview"><div class="prefRow"><strong>미리보기</strong>${sampleTabs}</div>${prefsSample()}</div>
 <div class="prefControls" data-scroll-region>
 <div><div class="prefRow"><strong>읽기 테마</strong><span id="themeDesc"></span></div>
 ${optionSet('theme',palette.map(([id,t])=>[id,`<i data-paper="${readingThemes[id]}">가</i>${t}`]),'읽기 테마','paperSet')}</div>
 <div><strong>글꼴</strong>${optionSet('typeface',[['sans','본고딕'],['serif','나눔명조'],['system','시스템']],'글꼴','fontSet')}</div>
 <div><div class="prefRow"><label for="textSize">글자 크기</label><output for="textSize"></output></div>
 <div class="sizeControl"><button aria-label="글자 작게" data-step="-1">−</button><input type="range" min="15" max="33" step="1" id="textSize"><button aria-label="글자 크게" data-step="1">＋</button></div></div>
 <div class="prefRow"><strong>굵기</strong>${optionSet('weight',[[400,'보통'],[700,'굵게']],'굵기')}</div>
 <div class="prefRow"><strong>줄 간격</strong>${optionSet('leading',[[1.5,'좁게'],[1.8,'보통'],[2.1,'넓게']],'줄 간격')}</div>
 </div></div>
 <div id="generalPrefs" hidden data-scroll-region>
 <div class="prefRow"><strong>보관소 테마</strong>${optionSet('skin',[['day',dayIcon+'밝게'],['night',nightIcon+'어둡게']],'보관소 테마')}</div>
 <div class="effectOptions"><label class="motionSwitch">화면 전환 효과<select id="motionSetting">
 ${[['system','기기 설정 따르기'],['on','항상 켜기'],['off','끄기']].map(([k,t])=>`<option value="${k}" ${k===motion?'selected':''}>${t}</option>`).join('')}</select></label>
 <button id="previewMotion" onclick="previewMotion()" ${TerminalUI.enabled()?'':'disabled'}>미리 보기</button></div>
 <div id="effectSample" aria-hidden="true"></div>
 <h3>기록 관리</h3><div class="backupRow">${btn('backup()','기록 내보내기')}<label>기록 복원<input type="file" accept=".json" onchange="restore(this)"></label></div>
 <h3>리소스 정보</h3>${updatePanel()}<p>한국 PC 설치본 · 대사 ${S.length}편, 삽화 및 배경<br>ArknightsAssets / kr · 장면 목록, 인사 파일, 모듈<br>비공식 개인용 자료실 · © Hypergryph / Yostar</p></div>
 <div class="prefFoot"><button id="resetReading">기본값 복원</button><button onclick="dlg.close()">취소</button><button id="applyReading">적용</button></div></div>`)
 const ui=$('#preferences'),sample=$('#typeSample'),size=$('#textSize')
 const motionSelect=$('#motionSetting')
 motionSelect.onchange=()=>TerminalUI.configure({quiet:motionSelect.value==='off',forceMotion:motionSelect.value==='on'})
 dlg.addEventListener('close',()=>TerminalUI.configure(st),{once:true})
 dlg.scrollTop=0
 function refresh(){
  applyType(sample,draft)
  if(Number(sample.dataset.sample)!==draft.sample)sample.scrollTop=0
  sample.dataset.sample=draft.sample
  ui.dataset.tone=draft.skin
  size.value=draft.size
  ui.querySelector('output').value=draft.size+' px'
  $('#themeDesc').textContent=draft.theme===4?'보관소 테마와 동일':''
  for(const el of ui.querySelectorAll('[data-pref]'))el.setAttribute('aria-pressed',String(draft[el.dataset.pref])===el.dataset.value)
  for(const el of ui.querySelectorAll('[data-step]'))el.disabled=+el.dataset.step<0?draft.size<=15:draft.size>=33
 }
 size.oninput=()=>{draft.size=size.valueAsNumber;refresh()}
 ui.onclick=e=>{
  const button=e.target.closest('button')
  if(!button)return
  const {pref,value,step,section}=button.dataset
  if(section){
   $('#readPrefs').hidden=section!=='reading'
   $('#generalPrefs').hidden=section!=='general'
   $('#resetReading').hidden=section!=='reading'
   for(const el of ui.querySelectorAll('[data-section]'))el.setAttribute('aria-pressed',el===button)
  }else if(pref)draft[pref]=typeof draft[pref]==='number'?Number(value):value
  else if(step)draft.size+=Number(step)
  else if(button.id==='resetReading')Object.assign(draft,readingDefaults)
  else if(button.id==='applyReading'){
   Object.assign(st,readingPrefs(draft))
   document.documentElement.dataset.skin=localStorage.terraSkin=draft.skin
   transitions(motionSelect.value!=='off',motionSelect.value==='on')
   dlg.close()
   if(route==='read'&&$('#page')){
    const active=document.getElementById('l'+line)
    const rect=active?.getBoundingClientRect()
    stylePage()
    if(!stageOn()&&rect&&scrollY>0)window.scrollBy(0,active.getBoundingClientRect().top-rect.top)
   }
   return
  }else return
  refresh()
 }
 refresh()
}