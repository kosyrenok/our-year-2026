const player=new Audio();player.preload='metadata';
const shuffleTracks=list=>{const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const special=FULL_TRACKS.find(t=>/сплин.*мо[её] сердце/i.test(t.title));
const christmas=shuffleTracks(FULL_TRACKS.filter(t=>t.group==='new-year'))[0];
const opening=[special,christmas].filter(Boolean);
let library=[...FULL_TRACKS],tracks=[...opening,...shuffleTracks(library.filter(t=>!opening.includes(t)))],trackIndex=0,playing=false;
const musicbar=el('div','musicbar playerbar'),title=el('div','track-title'),marquee=el('span','','Музыка');
title.append(marquee);
const prev=el('button','transport','←'),toggle=el('button','transport','▶'),next=el('button','transport','→');
prev.setAttribute('aria-label','Предыдущий трек');toggle.setAttribute('aria-label','Воспроизвести');next.setAttribute('aria-label','Следующий трек');
const seek=el('input','seek'),time=el('span','track-time','0:00 / 0:00');
seek.type='range';seek.min=0;seek.max=1000;seek.value=0;seek.setAttribute('aria-label','Перемотка');
const add=el('button','add-tracks','Треки');add.setAttribute('aria-haspopup','dialog');
const status=el('div','player-status','На паузе');status.setAttribute('aria-live','polite');
musicbar.append(title,prev,toggle,next,seek,time,add,status);document.body.append(musicbar);
const clock=s=>Number.isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'0:00';
function scrollTitle(){const delta=marquee.scrollWidth-title.clientWidth;marquee.classList.toggle('scrolling',delta>0);marquee.style.setProperty('--scroll',-Math.max(0,delta)+'px')}
window.addEventListener('resize',scrollTitle);
function loadAudio(){if(!tracks.length)return false;const t=tracks[trackIndex];player.src=t.url;marquee.textContent=t.title;requestAnimationFrame(scrollTitle);seek.value=0;time.textContent='0:00 / 0:00';return true}
async function playAudio(){if(!tracks.length)return;if(!player.src&&!loadAudio())return;
 try{await player.play()}catch{status.textContent='Нажми ▶ для запуска звука.'}}
function move(dir){if(!tracks.length)return;const wasPlaying=!player.paused;
 if(dir>0&&trackIndex===tracks.length-1){const last=tracks[trackIndex];tracks=shuffleTracks(library);if(tracks.length>1&&tracks[0]===last)[tracks[0],tracks[1]]=[tracks[1],tracks[0]];trackIndex=0}
 else trackIndex=(trackIndex+dir+tracks.length)%tracks.length;
 loadAudio();if(wasPlaying||dir>0)playAudio()}
prev.onclick=()=>move(-1);next.onclick=()=>move(1);
toggle.onclick=()=>{if(player.paused)playAudio();else player.pause()};
player.addEventListener('play',()=>{playing=true;toggle.textContent='Ⅱ';toggle.setAttribute('aria-label','Пауза');status.textContent='Воспроизводится'});
player.addEventListener('pause',()=>{playing=false;toggle.textContent='▶';toggle.setAttribute('aria-label','Воспроизвести');status.textContent='На паузе'});
player.addEventListener('loadedmetadata',()=>{time.textContent=clock(player.currentTime)+' / '+clock(player.duration)});
player.addEventListener('timeupdate',()=>{seek.value=Number.isFinite(player.duration)&&player.duration?player.currentTime/player.duration*1000:0;time.textContent=clock(player.currentTime)+' / '+clock(player.duration)});
seek.oninput=()=>{if(Number.isFinite(player.duration))player.currentTime=Number(seek.value)/1000*player.duration};
player.addEventListener('ended',()=>move(1));

player.addEventListener('error',()=>{
  status.textContent='Не удалось воспроизвести файл. Выбери следующий трек.';
  status.classList.add('player-error');
});
player.addEventListener('loadedmetadata',()=>status.classList.remove('player-error'));
const picker=el('dialog','track-picker'),pickerTitle=el('h3','','Подборка песен'),list=el('div','track-list'),queueInfo=el('p','sub');
const tabs=el('div','picker-tabs'),availableTab=el('button','','Все песни'),selectedTab=el('button','','Текущий плэйлист'),ordered=el('div','track-list');
let activeTab='all';
tabs.append(availableTab,selectedTab);
const pickerActions=el('div','picker-actions'),apply=el('button','primary','Сохранить плэйлист'),cancel=el('button','','Закрыть');
picker.append(pickerTitle,el('p','sub','Выбери песни и настрой их порядок.'),tabs,list,ordered,queueInfo,pickerActions);
pickerActions.append(apply,cancel);document.body.append(picker);
const confirmBox=el('dialog','track-picker confirm-picker'),confirmTitle=el('h3'),confirmText=el('p'),confirmActions=el('div','picker-actions');
const confirmYes=el('button','primary','Да'),confirmNo=el('button','','Отмена');
confirmActions.append(confirmYes,confirmNo);confirmBox.append(confirmTitle,confirmText,confirmActions);document.body.append(confirmBox);
let selected=[],saved=[],orderDraft=[],orderDirty=false,dirty=false,confirmAction=null;
function confirmChoice(heading,message,yesLabel,action){
 confirmTitle.textContent=heading;confirmText.textContent=message;confirmYes.textContent=yesLabel;confirmAction=action;confirmBox.showModal();
}
confirmYes.onclick=()=>{const action=confirmAction;confirmAction=null;confirmBox.close();action?.()};
confirmNo.onclick=()=>{confirmAction=null;confirmBox.close()};
function showTab(tab){
 activeTab=tab;list.hidden=tab!=='all';ordered.hidden=tab!=='selected';
 availableTab.setAttribute('aria-pressed',String(tab==='all'));selectedTab.setAttribute('aria-pressed',String(tab==='selected'));
}
availableTab.onclick=()=>{showTab('all');renderList()};
selectedTab.onclick=()=>{showTab('selected');renderList()};
function renderOrder(){
 ordered.replaceChildren();
 if(!orderDraft.length)ordered.append(el('p','sub','Сначала выбери песни и сохрани плэйлист.'));
 orderDraft.forEach((t,i)=>{
  const row=el('div','queue-row'),name=el('span','',String(i+1)+'. '+t.title);
  const up=el('button','','↑'),down=el('button','','↓'),remove=el('button','','×');
  up.setAttribute('aria-label','Выше: '+t.title);down.setAttribute('aria-label','Ниже: '+t.title);remove.setAttribute('aria-label','Убрать: '+t.title);
  up.disabled=i===0;down.disabled=i===orderDraft.length-1;
  const refresh=()=>{orderDirty=true;renderList()};
  up.onclick=()=>{[orderDraft[i-1],orderDraft[i]]=[orderDraft[i],orderDraft[i-1]];refresh()};
  down.onclick=()=>{[orderDraft[i],orderDraft[i+1]]=[orderDraft[i+1],orderDraft[i]];refresh()};
  remove.onclick=()=>{orderDraft.splice(i,1);refresh()};
  const grip=el('span','drag-grip','⠿');grip.setAttribute('aria-hidden','true');
  row._track=t;row.append(grip,name,up,down,remove);ordered.append(row);
  let drag=null;
  row.addEventListener('pointerdown',e=>{
   if(e.target.closest('button')||e.button!==0)return;
   const startY=e.clientY,id=e.pointerId;
   row.setPointerCapture(id);
   const timer=setTimeout(()=>{
    drag={id};row.classList.add('dragging');
   },180);
   row._pendingDrag={timer,id,startY};
  });
  row.addEventListener('pointermove',e=>{
   const pending=row._pendingDrag;if(!pending)return;
   if(!drag){if(Math.abs(e.clientY-pending.startY)>8){clearTimeout(pending.timer);row._pendingDrag=null}return}
   e.preventDefault();
   const siblings=[...ordered.querySelectorAll('.queue-row')].filter(r=>r!==row);
   const before=siblings.find(r=>e.clientY<r.getBoundingClientRect().top+r.offsetHeight/2);
   if(before)ordered.insertBefore(row,before);else ordered.append(row);
   row.setPointerCapture(e.pointerId);
   const bounds=ordered.getBoundingClientRect();
   if(e.clientY<bounds.top+25)ordered.scrollTop-=12;
   if(e.clientY>bounds.bottom-25)ordered.scrollTop+=12;
  });
  const finish=()=>{
   if(row._pendingDrag)clearTimeout(row._pendingDrag.timer);
   row._pendingDrag=null;
   if(!drag)return;
   drag=null;row.classList.remove('dragging');
   orderDraft=[...ordered.querySelectorAll('.queue-row')].map(r=>r._track);orderDirty=true;renderList();
  };
  row.addEventListener('pointerup',finish);row.addEventListener('pointercancel',finish);
 });
}
function renderList(){
 list.replaceChildren();
 for(const t of library){
  const row=el('button','track-option');const n=selected.indexOf(t);
  row.textContent=(n>=0?(n+1)+'. ':'')+t.title+(t===tracks[trackIndex]?' · сейчас играет':'');
  row.disabled=t===tracks[trackIndex];row.setAttribute('aria-pressed',String(activeTab==='all'&&dirty&&n>=0));
  row.onclick=()=>{if(n>=0)selected.splice(n,1);else selected.push(t);dirty=true;renderList()};list.append(row);
 }
 queueInfo.textContent=activeTab==='all'?'Выбрано песен · '+selected.length:'В плэйлисте · '+orderDraft.length;
 apply.disabled=activeTab==='all'?!dirty||!selected.length:!orderDirty;renderOrder();
}
add.onclick=()=>{selected=[];orderDraft=[...saved];dirty=false;orderDirty=false;showTab('all');renderList();picker.showModal()};
function requestClose(){
 if(dirty||orderDirty){confirmChoice('Выйти из подборки?','Вы точно хотите выйти? Изменения плэйлиста не сохранятся.','Выйти',()=>picker.close())}
 else picker.close();
}
cancel.onclick=requestClose;
picker.addEventListener('cancel',e=>{e.preventDefault();requestClose()});
picker.addEventListener('click',e=>{if(e.target!==picker)return;const r=picker.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)requestClose()});
function savePlaylist(){
 const chosen=activeTab==='all'?selected:orderDraft;
 const current=tracks[trackIndex],rest=shuffleTracks(library.filter(t=>t!==current&&!chosen.includes(t)));
 saved=[...chosen];orderDraft=[...saved];selected=[];tracks=[...tracks.slice(0,trackIndex+1),...saved.filter(t=>t!==current),...rest];dirty=false;orderDirty=false;showTab('selected');renderList();status.textContent='Плэйлист сохранён в очереди';
}
apply.onclick=()=>{
 if(saved.length)confirmChoice('Перезаписать плэйлист?','Текущий плэйлист будет перезаписан, вы уверены в своем выборе?','Да',savePlaylist);
 else savePlaylist();
};
if(tracks.length)loadAudio();
function beginMusic(){if(tracks.length&&!playing)playAudio()}
if(window.giftMusicChoice===true)beginMusic();
else window.addEventListener('gift-welcome-closed',()=>{if(window.giftMusicChoice)beginMusic()},{once:true});