'use strict';
const byId=id=>document.getElementById(id);
const viewport=byId('viewport'), plane=byId('mapPlane'), pins=byId('pins'), list=byId('memoryList'), story=byId('storyDialog'), about=byId('aboutDialog');
const W=4608,H=3072;let scale=1,fitScale=1,tx=0,ty=0,category='all',query='',showPins=true,current=null,photoIndex=0,photos=[],filtered=memories;
let visited=new Set();try{visited=new Set(JSON.parse(localStorage.getItem('olin-mir-visited')||'[]'))}catch{}
const group=id=>groups.find(g=>g.id===id);
const scene=m=>'assets/scene-'+m.id+'.webp';
const photo=f=>'assets/photo-'+f;
function create(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el}
function dimensions(){return {w:viewport.clientWidth,h:viewport.clientHeight}}
function constrain(){const {w,h}=dimensions();const dw=W*scale,dh=H*scale;tx=dw<=w?(w-dw)/2:Math.min(0,Math.max(w-dw,tx));ty=dh<=h?(h-dh)/2:Math.min(0,Math.max(h-dh,ty))}
function renderMap(){constrain();plane.style.transform='translate('+tx+'px,'+ty+'px) scale('+scale+')';plane.style.setProperty('--pinScale',1/scale);byId('zoomText').textContent=Math.round(scale/fitScale*100)+'%';const {w,h}=dimensions();const mini=byId('miniView');mini.style.left=100*Math.max(0,-tx)/(W*scale)+'%';mini.style.top=100*Math.max(0,-ty)/(H*scale)+'%';mini.style.width=100*Math.min(1,w/(W*scale))+'%';mini.style.height=100*Math.min(1,h/(H*scale))+'%';}
function fit(initial=false){const {w,h}=dimensions();fitScale=Math.min(w/W,h/H);scale=initial===true&&window.matchMedia('(max-width:760px)').matches?Math.min(fitScale*4,Math.max(fitScale*2.6,h/H)):fitScale;tx=(w-W*scale)/2;ty=(h-H*scale)/2;renderMap()}
function zoom(f,cx,cy){const {w,h}=dimensions();cx??=w/2;cy??=h/2;const old=scale;scale=Math.min(fitScale*7,Math.max(fitScale,scale*f));tx=cx-(cx-tx)*scale/old;ty=cy-(cy-ty)*scale/old;renderMap()}
function locate(m){scale=Math.max(scale,fitScale*2.15);const {w,h}=dimensions();tx=w/2-m.x/100*W*scale;ty=h/2-m.y/100*H*scale;renderMap()}
function updateProgress(){const n=memories.filter(m=>visited.has(m.id)).length;byId('progressText').textContent=n+' из '+memories.length;byId('progressBar').style.width=n/memories.length*100+'%'}
function buildFilters(){const host=byId('categories');host.textContent='';for(const g of groups){const b=create('button','category'+(category===g.id?' active':''),g.icon+' '+g.name);b.type='button';b.setAttribute('aria-pressed',String(category===g.id));b.onclick=()=>{category=g.id;refresh()};host.append(b)}}
function match(m){const q=query.trim().toLocaleLowerCase('ru');return(category==='all'||category===m.category)&&(!q||[m.title,m.text,m.era,group(m.category).name].join(' ').toLocaleLowerCase('ru').includes(q))}
function buildPins(){pins.textContent='';for(const m of memories){const b=create('button','pin'+(visited.has(m.id)?' visited':'')+(current?.id===m.id?' selected':''),group(m.category).icon);b.type='button';b.dataset.id=m.id;b.dataset.group=m.category;b.style.setProperty('--x',m.x+'%');b.style.setProperty('--y',m.y+'%');b.setAttribute('aria-label',m.title);b.hidden=!showPins||!match(m);b.append(create('span','tip',m.title));b.addEventListener('pointerdown',e=>e.stopPropagation());b.onclick=()=>openStory(m,false);pins.append(b)}}
function buildList(){list.textContent='';filtered=memories.filter(match);byId('resultCount').textContent=filtered.length+' из '+memories.length+' историй';byId('resetFilter').hidden=category==='all'&&!query;if(!filtered.length){list.append(create('p','empty','Ничего не нашлось. Попробуй другое слово.'));return}for(const m of filtered){const b=create('button','memory-card'+(current?.id===m.id?' active':''));b.type='button';const img=create('img');img.src=scene(m);img.alt='';img.loading='lazy';const words=create('div','words');words.append(create('strong','',m.title),create('small','',m.era));b.append(img,words);if(visited.has(m.id))b.append(create('span','check','✓'));b.onclick=()=>openStory(m,true);list.append(b)}}
function refresh(){buildFilters();buildPins();buildList();updateProgress()}
function renderPhoto(){const p=photos[photoIndex];byId('storyImage').src=p.src;byId('storyImage').alt=p.type==='photo'?current.title+' — семейная фотография':current.title+' — фрагмент карты';byId('imageType').textContent=p.type==='photo'?'Семейная фотография':'Фрагмент иллюстрации';byId('prevImage').hidden=photos.length===1;byId('nextImage').hidden=photos.length===1;const dots=byId('photoDots'),strip=byId('photoStrip');dots.textContent='';strip.textContent='';photos.forEach((v,i)=>{const dot=create('button',i===photoIndex?'active':'');dot.type='button';dot.setAttribute('aria-label','Изображение '+(i+1));dot.onclick=()=>{photoIndex=i;renderPhoto()};dots.append(dot);const b=create('button',i===photoIndex?'active':'');b.type='button';b.setAttribute('aria-label',v.type==='photo'?'Открыть фотографию '+(i+1):'Открыть фрагмент иллюстрации');const im=create('img');im.src=v.src;im.alt='';b.append(im);b.onclick=()=>{photoIndex=i;renderPhoto()};strip.append(b)});if(photos.length===1){dots.textContent='';strip.textContent=''}}
function openStory(m,focus){if(drawerMode.matches)setList(false);current=m;visited.add(m.id);try{localStorage.setItem('olin-mir-visited',JSON.stringify([...visited]))}catch{}if(focus)locate(m);photos=[...m.photos.map(f=>({src:photo(f),type:'photo'})),{src:scene(m),type:'illustration'}];photoIndex=0;byId('storyCategory').textContent=group(m.category).icon+' '+group(m.category).name;byId('storyTitle').textContent=m.title;byId('storyEra').textContent=m.era;byId('storyText').textContent=m.text;byId('storyNumber').textContent=(memories.indexOf(m)+1)+' / '+memories.length;renderPhoto();refresh();if(!story.open)story.showModal();story.querySelector('.dialog-layout').scrollTop=0;story.querySelector('.story-body').scrollTop=0}
function moveStory(d){if(!current)return;const i=(memories.indexOf(current)+d+memories.length)%memories.length;openStory(memories[i],true)}
function movePhoto(d){photoIndex=(photoIndex+d+photos.length)%photos.length;renderPhoto()}
byId('query').addEventListener('input',e=>{query=e.target.value;refresh()});byId('resetFilter').onclick=()=>{category='all';query='';byId('query').value='';refresh()};
byId('togglePins').onclick=()=>{showPins=!showPins;byId('togglePins').setAttribute('aria-pressed',String(showPins));byId('pinLabel').textContent=showPins?'Метки':'Без меток';buildPins()};
byId('zoomIn').onclick=()=>zoom(1.35);byId('zoomOut').onclick=()=>zoom(1/1.35);byId('fit').onclick=()=>fit();
byId('random').onclick=()=>{const pool=filtered.filter(m=>!visited.has(m.id));const p=pool.length?pool:filtered.length?filtered:memories;openStory(p[Math.floor(Math.random()*p.length)],true)};
byId('closeStory').onclick=()=>story.close();byId('prevImage').onclick=()=>movePhoto(-1);byId('nextImage').onclick=()=>movePhoto(1);byId('prevStory').onclick=()=>moveStory(-1);byId('nextStory').onclick=()=>moveStory(1);
byId('about').onclick=()=>about.showModal();byId('closeAbout').onclick=()=>about.close();byId('startExplore').onclick=()=>{about.close();openStory(memories.find(m=>m.id==='birthday'),true)};
[story,about].forEach(dialog=>dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}}));

const drawerMode=window.matchMedia('(max-width: 900px), (max-width: 1200px) and (orientation: portrait), (any-pointer: coarse)');
const sidebar=byId('sidebar'), workspace=document.querySelector('.workspace'), listToggle=byId('listToggle'), mobileListToggle=byId('mobileListToggle'), listBackdrop=byId('listBackdrop');
let listOpen=!drawerMode.matches;
function setList(open,returnFocus=false){
  listOpen=open; sidebar.hidden=!open;sidebar.classList.toggle('show',open);
  workspace.classList.toggle('list-closed',!open);
  listBackdrop.hidden=!open||!drawerMode.matches;
  byId('listToggleLabel').textContent=open?'Скрыть список':'Все истории';
  listToggle.setAttribute('aria-expanded',String(open));
  mobileListToggle.setAttribute('aria-expanded',String(open));
  byId('mobileListLabel').textContent=open?'Скрыть список':'Все истории';
  syncMapSize();
  if(returnFocus)(drawerMode.matches?mobileListToggle:listToggle).focus();
}
listToggle.onclick=()=>setList(!listOpen);
mobileListToggle.onclick=()=>setList(!listOpen);
byId('closeList').onclick=()=>setList(false,true);
listBackdrop.onclick=()=>setList(false,true);
drawerMode.addEventListener('change',()=>setList(!drawerMode.matches));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&listOpen&&drawerMode.matches&&!story.open&&!about.open){e.preventDefault();setList(false,true)}});
viewport.addEventListener('wheel',e=>{e.preventDefault();const r=viewport.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top)},{passive:false});
viewport.addEventListener('dblclick',e=>{if(e.target.closest('button'))return;const r=viewport.getBoundingClientRect();zoom(1.7,e.clientX-r.left,e.clientY-r.top)});
let pointers=new Map();
viewport.addEventListener('pointerdown',e=>{if(e.target.closest('button')||e.target.closest('.minimap'))return;viewport.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});viewport.classList.add('dragging')});
viewport.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),other=[...pointers.entries()].find(([id])=>id!==e.pointerId)?.[1];const p={x:e.clientX,y:e.clientY};if(other){const d0=Math.hypot(old.x-other.x,old.y-other.y),d1=Math.hypot(p.x-other.x,p.y-other.y);const r=viewport.getBoundingClientRect();if(d0>0)zoom(d1/d0,(p.x+other.x)/2-r.left,(p.y+other.y)/2-r.top)}else{tx+=p.x-old.x;ty+=p.y-old.y;renderMap()}pointers.set(e.pointerId,p)});
function release(e){pointers.delete(e.pointerId);if(!pointers.size)viewport.classList.remove('dragging')}
viewport.addEventListener('pointerup',release);viewport.addEventListener('pointercancel',release);viewport.addEventListener('lostpointercapture',release);
viewport.addEventListener('keydown',e=>{if(e.target!==viewport)return;let handled=true;switch(e.key){case '+':case '=':zoom(1.3);break;case '-':zoom(1/1.3);break;case '0':fit();break;case 'ArrowLeft':tx+=65;renderMap();break;case 'ArrowRight':tx-=65;renderMap();break;case 'ArrowUp':ty+=65;renderMap();break;case 'ArrowDown':ty-=65;renderMap();break;default:handled=false}if(handled)e.preventDefault()});
byId('minimap').onclick=e=>{const r=e.currentTarget.getBoundingClientRect(),{w,h}=dimensions();if(scale<fitScale*1.5)scale=fitScale*2;tx=w/2-(e.clientX-r.left)/r.width*W*scale;ty=h/2-(e.clientY-r.top)/r.height*H*scale;renderMap()};

let lastSize=dimensions();
function syncMapSize(){
 const size=dimensions();if(!size.w||!size.h||(size.w===lastSize.w&&size.h===lastSize.h))return;
 const cx=(lastSize.w/2-tx)/scale,cy=(lastSize.h/2-ty)/scale,wasFit=Math.abs(scale/fitScale-1)<.01;
 fitScale=Math.min(size.w/W,size.h/H);scale=wasFit?fitScale:Math.max(fitScale,Math.min(fitScale*7,scale));
 tx=size.w/2-cx*scale;ty=size.h/2-cy*scale;lastSize=size;renderMap();
}
new ResizeObserver(syncMapSize).observe(viewport);
let swipeStart=null;const media=story.querySelector('.story-media');
media.addEventListener('touchstart',e=>{if(e.touches.length===1&&!e.target.closest('button'))swipeStart={x:e.touches[0].clientX,y:e.touches[0].clientY};else swipeStart=null},{passive:true});
media.addEventListener('touchend',e=>{if(!swipeStart)return;const t=e.changedTouches[0];const dx=t.clientX-swipeStart.x,dy=t.clientY-swipeStart.y;swipeStart=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)movePhoto(dx<0?1:-1)},{passive:true});
media.addEventListener('touchcancel',()=>{swipeStart=null});
story.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();movePhoto(-1)}if(e.key==='ArrowRight'){e.preventDefault();movePhoto(1)}});
setList(listOpen);refresh();fit(true);
