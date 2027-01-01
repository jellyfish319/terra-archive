// Shared navigation and curated reading paths
function folioHeader(logo){
 const resume=byId.get(st.last)
 const quick=resume?link('read/'+resume.num,icon('play')+'이어 읽기 · '+esc(resume.code),'resume'):''
 const navHTML=navLinks()
 return `<aside class="sideIndex">${logo}<nav aria-label="주 메뉴" data-scroll-region>${navHTML}
 ${link('cinema',icon('play')+'<span>스토리 영상</span>',route==='cinema'?'on':'')}
 ${link('library/later',icon('notebook-pen')+'<span>읽을 목록</span>')}</nav>
 <div class="indexFoot">${link('library/all',icon('library')+'한국어 스토리 · '+S.length.toLocaleString('ko')+'편')}</div></aside>
 <div class="topIndex">${logo}
 <form class="siteSearch" role="search" onsubmit="event.preventDefault();query=this.elements.term.value.trim();go('find')">
 <input type="search" name="term" aria-label="통합 검색" placeholder="스토리, 인물, 대사 검색" value="${route==='find'?esc(query):''}">
 <button aria-label="검색">${icon('search')}</button></form>
 <div class="tools">${quick}<a href="#find" aria-label="통합 검색" class="mobileFind">${icon('search')}</a>
 ${btn('tone()','','changeTone','화면 테마')}${btn('settings()',icon('settings-2'),'','환경 설정')}
 ${btn('openIndex()',shellIcon('M3 5h18M3 12h18M3 19h18'),'openIndex','전체 메뉴')}</div></div>
 <nav class="dock" aria-label="빠른 이동">${navHTML}${link('find',icon('search')+'<span>검색</span>',route==='find'?'on':'')}</nav>`
}
function openIndex(){
 const resume=byId.get(st.last)
 openBox('<h2>전체 메뉴</h2><div class="mobileMenu">'+navLinks()+link('cinema',icon('play')+'스토리 영상')+link('library/later',icon('notebook-pen')+'읽을 목록')+link('find',icon('search')+'검색')+(resume?link('read/'+resume.num,icon('play')+'이어 읽기 · '+esc(resume.code)):'')+'</div>')
 dlg.querySelector('.mobileMenu').addEventListener('click',e=>{if(e.target.closest('a'))dlg.close()})
}
// Line, highlighted operator, episode, paper colour
const features22=[
 ['near',1,0,'#f0e8dd'],['sea',41,8,'#dfe8f2'],['si',93,44,'#e6e5ea'],
 ['su',170,39,'#d9ecee'],['main',16,91,'#eee3e5']
]
let featuredIndex=0
function featureCopy(idx){
 const [lineId,actor,k]=features22[idx], [code,title,region]=linesOfStory[lineId]
 const target=list(k).find(s=>s.id===st.last&&!st.done[s.id])||list(k).find(s=>!st.done[s.id])||list(k)[0]
 return `<img class="featureArt" src="${art(actor,2)}.webp" alt="${esc(names[actor])}" fetchpriority="high">
 <div class="featureText">${link('library/'+lineId,esc(region)+'　/　'+esc(title),'storyRegion')}
 <h1>${link('event/'+k,E[k].kind==='main'?esc(titles[k]):eTitle(k))}</h1>
 ${link('person/'+actor,esc(names[actor])+icon('chevron-right'),'personLink')}
 <div class="meta22">${labels[E[k].kind]}${E[k].kind==='main'?'　·　EP. '+esc(E[k].key.slice(5)):''}　·　${list(k).length}편</div>
 <div class="entryActions">${link('read/'+target.num,icon('play')+(st.done[target.id]?'다시 읽기':target.id in st.pos?'이어 읽기':'읽기 시작'),'start22')}${link('event/'+k,'목차 보기')}</div></div>`
}
function moveFeature(event){
 const step={ArrowLeft:-1,ArrowRight:1}[event.key]
 if(!step)return
 event.preventDefault()
 const buttons=[...event.currentTarget.querySelectorAll('button')]
 const index=(buttons.indexOf(event.target)+step+buttons.length)%buttons.length
 featurePick(index)
 buttons[index].focus({preventScroll:true})
}
function featurePick(idx){
 if(idx===featuredIndex)return
 featuredIndex=idx
 const el=$('.spotlight')
 el.style.setProperty('--tint',features22[idx][3])
 el.querySelector('.spotContent').innerHTML=featureCopy(idx)
 el.querySelectorAll('.featureThumbs button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===idx)))
}
function directoryCard(i){
 const person=DB.cast[i],camp=dossier[DB.people[i]]?.[0]
 const sub=camp&&camps[camp]||group(i)
 return link('person/'+i,`<div class="portraitCrop">${person.npc?face(i):'<span class="actorArt" style="background-image:url('+art(i)+'.webp)"></span>'}</div><div><b>${esc(names[i])}</b><small>${esc(sub)}</small></div>`,'portraitTile')
}
function frontPage(){
 const i=featuredIndex
 const resume=byId.get(st.last)
 const panels=[8,2,44,49,39,48,10,40,52]
 const castIds=[16,4,41,6,167,45,181,170,1,43,93,0]
 const scroll=(id,dir)=>btn("scrollShelf('"+id+"',"+dir+")",icon(dir>0?'chevron-right':'arrow-left'),'',dir>0?'다음 항목':'이전 항목')
 const title=(text,path,id)=>`<div class="shelfTitle"><h2>${text}</h2><i></i>${link(path,'전체 보기')}${id?scroll(id,-1)+scroll(id,1):''}</div>`
 return `<div class="front">
 <section class="spotlight" style="--tint:${features22[i][3]}" aria-label="추천 스토리">
 <div class="spotContent" aria-live="polite" aria-atomic="true">${featureCopy(i)}</div>
 <div class="featureThumbs" onkeydown="moveFeature(event)" role="group" aria-label="추천 스토리 선택">${features22.map(([,v,k],j)=>`<button aria-pressed="${j===i}" onclick="featurePick(${j})" aria-label="${eTitle(k)}">${face(v)}<span>${esc(names[v].split(' ')[0])}</span></button>`).join('')}</div></section>
 ${resume?link('read/'+resume.num,icon('play')+'이어 읽기　'+esc(resume.code)+' · '+esc(resume.title),'resumeMobile'):''}
 <section class="spotRow" aria-label="사이드 스토리">
 <div id="events22" class="scroll22" data-scroll-region>${panels.map(k=>link('event/'+k,pic(covers[k],'lazy')+'<b>'+eTitle(k)+'</b><small>'+list(k).length+'편</small>')).join('')}</div>
 <div class="spotPager">${scroll('events22',-1)}${scroll('events22',1)}</div></section>
 ${title('오퍼레이터','person','ops22')}<div id="ops22" class="scroll22" data-scroll-region>${castIds.map(directoryCard).join('')}</div>
 ${title('서사별 스토리','library/all')}<div class="lineIndex">${Object.entries(linesOfStory).map(([k,[c,t,r]])=>link('library/'+k,pic('storyline_'+c)+'<div><small>'+esc(r)+'</small><b>'+esc(t)+'</b></div>'+icon('chevron-right'))).join('')}</div></div>`
}
function scrollShelf(id,dir){
 const el=document.getElementById(id)
 const step=el.children[1].offsetLeft-el.children[0].offsetLeft
 const left=dir>0&&el.scrollLeft+el.clientWidth>=el.scrollWidth-2?0:dir<0&&el.scrollLeft<2?el.scrollWidth:el.scrollLeft+dir*step*Math.max(1,Math.floor((el.clientWidth+12)/step))
 el.scrollTo({left,behavior:TerminalUI.enabled()?'smooth':'instant'})
}
const roster={mode:0,q:'',camp:'',page:0}
function directory(){
 const groups=['오퍼레이터','NPC','임시 모집','즐겨찾기']
 const factions=[...new Set(cast.map(i=>dossier[DB.people[i]]?.[0]).filter(k=>camps[k]))].sort((a,b)=>camps[a].localeCompare(camps[b],'ko'))
 queueMicrotask(()=>{if($('#rosterResults'))showRoster(roster.page)})
 return `<div class="roster">${head('OPERATORS','인물 도감')}
 <div class="switches">${groups.map((t,i)=>btn('roster.mode='+i+';showRoster(0,true)',t)).join('')}</div>
 <div class="refine"><input id="rosterQ" type="search" aria-label="인물 검색" value="${esc(roster.q)}" placeholder="이름 또는 이명 검색" oninput="showRoster()">
 <select id="camp22" aria-label="진영 선택" onchange="showRoster()"><option value="">모든 진영</option>${factions.map(k=>`<option value="${k}" ${roster.camp===k?'selected':''}>${esc(camps[k])}</option>`).join('')}</select></div>
 <div id="rosterResults"></div></div>`
}
function showRoster(page=0,reset=false){
 const select=$('#camp22')
 if(reset)select.value=''
 select.hidden=roster.mode===1
 roster.q=$('#rosterQ').value
 roster.camp=select.value
 document.querySelectorAll('.roster .switches button').forEach((e,i)=>{e.classList.toggle('on',i===roster.mode);e.setAttribute('aria-pressed',String(i===roster.mode))})
 const q=roster.q.trim().toLowerCase()
 const ids=cast.filter(i=>(roster.mode===3?st.fav.includes(i):group(i)===['오퍼레이터','NPC','임시 모집'][roster.mode])&&(!roster.camp||dossier[DB.people[i]]?.[0]===roster.camp)&&[names[i],DB.cast[i].en,...alias[i]].some(n=>String(n||'').toLowerCase().includes(q))).sort((a,b)=>names[a].localeCompare(names[b],'ko'))
 const pages=Math.ceil(ids.length/36)
 roster.page=Math.max(0,Math.min(page,pages-1))
 $('#rosterResults').innerHTML='<p aria-live="polite">'+(ids.length?ids.length+'명':roster.mode===3&&!st.fav.length?'즐겨찾기에 추가한 인물이 없습니다.':'일치하는 인물이 없습니다.')+'</p><div class="tileGrid">'+ids.slice(roster.page*36,roster.page*36+36).map(directoryCard).join('')+'</div>'+paginate(roster.page,pages,'rosterPage')
}
function rosterPage(page){showRoster(page);window.scrollTo(0,0)}
function readingContents(s){
 const group=list(s.e)
 return `<aside class="readingContents" aria-label="스토리 목차">
 ${link('event/'+s.e,icon('arrow-left')+eTitle(s.e),'bookTitle')}
 <div class="chapters22" data-scroll-region>${group.map(t=>`<a href="#read/${t.num}" ${s.num===t.num?'aria-current="page"':''}><span>${esc(t.code)}　${esc(t.tag)}</span><b>${esc(t.title)}</b>${st.done[t.id]?icon('check'):''}</a>`).join('')}</div>
 ${link('',icon('library')+'홈으로','bookHome')}</aside>`
}
function prepareChapters(){
 const paper=$('#page .paper')
 if(!paper)return
 paper.insertAdjacentHTML('beforebegin',readingContents(cur))
 const scroll=$('.chapters22'),active=scroll.querySelector('[aria-current]')
 if(active)scroll.scrollTop=active.offsetTop-scroll.clientHeight*.4
}
