const player=new Audio();player.preload='metadata';
const shuffleTracks=list=>{const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const special=FULL_TRACKS.find(t=>/сплин.*мо[её] сердце/i.test(t.title));
const christmas=shuffleTracks(FULL_TRACKS.filter(t=>t.group==='new-year'))[0];
const opening=[special,christmas].filter(Boolean);
let library=[...FULL_TRACKS],tracks=[...opening,...shuffleTracks(library.filter(t=>!opening.includes(t)))],trackIndex=0,playing=false;
let shuffleEnabled=false,repeatMode='all',shuffleBag=[],shuffleHistory=[],shuffleCursor=-1;
const musicbar=el('div','musicbar playerbar'),title=el('div','track-title'),marquee=el('span','','Музыка');
title.append(marquee);
const prev=el('button','transport','←'),toggle=el('button','transport','▶'),next=el('button','transport','→');
prev.setAttribute('aria-label','Предыдущий трек');toggle.setAttribute('aria-label','Воспроизвести');next.setAttribute('aria-label','Следующий трек');
const seek=el('input','seek'),time=el('span','track-time','0:00 / 0:00');
seek.type='range';seek.min=0;seek.max=1000;seek.value=0;seek.setAttribute('aria-label','Перемотка');
const add=el('button','add-tracks','Треки');add.setAttribute('aria-haspopup','dialog');
const shuffleButton=el('button','playback-mode shuffle-mode','⤨'),repeatButton=el('button','playback-mode repeat-mode','↻');
const status=el('div','player-status','На паузе');status.setAttribute('aria-live','polite');
musicbar.append(title,prev,toggle,next,shuffleButton,repeatButton,seek,time,add,status);document.body.append(musicbar);
const clock=s=>Number.isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'0:00';
function scrollTitle(){const delta=marquee.scrollWidth-title.clientWidth;marquee.classList.toggle('scrolling',delta>0);marquee.style.setProperty('--scroll',-Math.max(0,delta)+'px')}
window.addEventListener('resize',scrollTitle);
function loadAudio(){if(!tracks.length)return false;const t=tracks[trackIndex];player.src=t.url;marquee.textContent=t.title;requestAnimationFrame(scrollTitle);seek.value=0;time.textContent='0:00 / 0:00';return true}
async function playAudio(){if(!tracks.length)return;if(!player.src&&!loadAudio())return;
 document.querySelector('#challenge video')?.pause();
 try{await player.play()}catch{status.textContent='Нажми ▶ для запуска звука.'}}
function resetShuffle(){shuffleBag=[];shuffleHistory=[trackIndex];shuffleCursor=0}
function move(dir,automatic=false){if(!tracks.length)return;const wasPlaying=!player.paused;
 if(automatic&&repeatMode==='one'){player.currentTime=0;playAudio();return}
 if(shuffleEnabled&&tracks.length>1){
  if(shuffleCursor<0)resetShuffle();
  if(dir<0&&shuffleCursor>0)trackIndex=shuffleHistory[--shuffleCursor];
  else if(dir<0)return;
  else if(shuffleCursor<shuffleHistory.length-1)trackIndex=shuffleHistory[++shuffleCursor];
  else {
   if(!shuffleBag.length){
    if(automatic&&repeatMode==='off'&&shuffleHistory.length>=tracks.length)return;
    shuffleBag=shuffleTracks(tracks.map((_,i)=>i).filter(i=>i!==trackIndex));
   }
   trackIndex=shuffleBag.pop();shuffleHistory.push(trackIndex);shuffleCursor++;
  }
 } else {
  if(automatic&&dir>0&&trackIndex===tracks.length-1&&repeatMode==='off')return;
  trackIndex=(trackIndex+dir+tracks.length)%tracks.length;
 }
 loadAudio();if(wasPlaying||dir>0)playAudio()}
prev.onclick=()=>move(-1);next.onclick=()=>move(1);
toggle.onclick=()=>{if(player.paused)playAudio();else player.pause()};
player.addEventListener('play',()=>{playing=true;toggle.textContent='Ⅱ';toggle.setAttribute('aria-label','Пауза');status.textContent='Воспроизводится'});
player.addEventListener('pause',()=>{playing=false;toggle.textContent='▶';toggle.setAttribute('aria-label','Воспроизвести');status.textContent='На паузе'});
player.addEventListener('loadedmetadata',()=>{time.textContent=clock(player.currentTime)+' / '+clock(player.duration)});
player.addEventListener('timeupdate',()=>{seek.value=Number.isFinite(player.duration)&&player.duration?player.currentTime/player.duration*1000:0;time.textContent=clock(player.currentTime)+' / '+clock(player.duration)});
seek.oninput=()=>{if(Number.isFinite(player.duration))player.currentTime=Number(seek.value)/1000*player.duration};
player.addEventListener('ended',()=>move(1,true));

player.addEventListener('error',()=>{
  status.textContent='Не удалось воспроизвести файл. Выбери следующий трек.';
  status.classList.add('player-error');
});
player.addEventListener('loadedmetadata',()=>status.classList.remove('player-error'));
const picker=el('dialog','track-picker'),pickerTitle=el('h3','','Подборка песен'),list=el('div','track-list'),queueInfo=el('p','sub');
const pickerTransport=el('div','picker-transport'),pickerNow=el('span','picker-now');
const pickerPrev=el('button','transport','←'),pickerToggle=el('button','transport','▶'),pickerNext=el('button','transport','→');
const pickerShuffle=el('button','playback-mode shuffle-mode','⤨'),pickerRepeat=el('button','playback-mode repeat-mode','↻');
pickerPrev.setAttribute('aria-label','Предыдущий трек');
pickerNext.setAttribute('aria-label','Следующий трек');
pickerPrev.onclick=()=>prev.click();pickerNext.onclick=()=>next.click();pickerToggle.onclick=()=>toggle.click();
function syncPickerPlayer(){
 pickerNow.textContent=tracks[trackIndex]?.title || 'Музыка';
 pickerToggle.textContent=player.paused?'▶':'Ⅱ';
 pickerToggle.setAttribute('aria-label',player.paused?'Воспроизвести':'Пауза');
 if(picker.open)renderList();
}
player.addEventListener('play',syncPickerPlayer);
player.addEventListener('pause',syncPickerPlayer);
player.addEventListener('loadstart',syncPickerPlayer);
pickerTransport.append(pickerNow,pickerPrev,pickerToggle,pickerNext,pickerShuffle,pickerRepeat);
function syncModes(){
 for(const button of [shuffleButton,pickerShuffle]){button.setAttribute('aria-pressed',String(shuffleEnabled));button.setAttribute('aria-label',shuffleEnabled?'Случайный порядок включён':'Случайный порядок выключен');button.title=button.getAttribute('aria-label')}
 const labels={off:'Повтор выключен',all:'Повтор плейлиста',one:'Повтор одной песни'};
 for(const button of [repeatButton,pickerRepeat]){button.textContent=repeatMode==='one'?'↻¹':'↻';button.dataset.mode=repeatMode;button.setAttribute('aria-pressed',String(repeatMode!=='off'));button.setAttribute('aria-label',labels[repeatMode]);button.title=labels[repeatMode]}
}
function changeShuffle(){shuffleEnabled=!shuffleEnabled;resetShuffle();syncModes()}
function changeRepeat(){repeatMode=repeatMode==='off'?'all':repeatMode==='all'?'one':'off';syncModes()}
shuffleButton.onclick=pickerShuffle.onclick=changeShuffle;
repeatButton.onclick=pickerRepeat.onclick=changeRepeat;
syncModes();
const tabs=el('div','picker-tabs'),availableTab=el('button','','Все песни'),selectedTab=el('button','','Текущий плэйлист'),ordered=el('div','track-list');
let activeTab='all';
tabs.append(availableTab,selectedTab);
const pickerActions=el('div','picker-actions'),apply=el('button','primary','Сохранить плэйлист'),cancel=el('button','','Закрыть');
picker.append(pickerTitle,el('p','sub','Выбери песни и настрой их порядок.'),pickerTransport,tabs,list,ordered,queueInfo,pickerActions);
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
function playTrack(t){
 const existing=tracks.indexOf(t);
 if(existing<0){tracks.splice(trackIndex+1,0,t);trackIndex++}else trackIndex=existing;
 resetShuffle();loadAudio();playAudio();
}
function rowControls(t){
 const wrap=el('div','row-transport');
 const play=el('button','row-control'),icon=el('span','row-control-icon',t===tracks[trackIndex]&&!player.paused?'Ⅱ':'▶');
 play.type='button';icon.setAttribute('aria-hidden','true');play.append(icon);
 play.setAttribute('aria-label',(t===tracks[trackIndex]&&!player.paused?'Пауза: ':'Воспроизвести: ')+t.title);
 play.onclick=()=>{if(t===tracks[trackIndex])toggle.click();else playTrack(t)};
 wrap.append(play);return wrap;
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
  row._track=t;row.append(grip,name,up,down,remove,rowControls(t));ordered.append(row);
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
  const row=el('div','track-entry'),choose=el('button','track-option');const n=selected.indexOf(t);
  choose.textContent=(n>=0?(n+1)+'. ':'')+t.title+(t===tracks[trackIndex]?' · текущая':'');
  choose.setAttribute('aria-pressed',String(n>=0));
  row.classList.toggle('is-selected',n>=0);
  choose.onclick=()=>{if(n>=0)selected.splice(n,1);else selected.push(t);dirty=true;renderList()};
  row.addEventListener('click',event=>{if(!event.target.closest('button'))choose.click()});
  row.append(choose,rowControls(t));list.append(row);
 }
 queueInfo.textContent=activeTab==='all'?'Выбрано песен · '+selected.length:'В плэйлисте · '+orderDraft.length;
 apply.disabled=activeTab==='all'?!dirty||!selected.length:!orderDirty;renderOrder();
}
add.onclick=()=>{selected=[];orderDraft=[...saved];dirty=false;orderDirty=false;showTab('all');renderList();syncPickerPlayer();picker.showModal()};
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
 resetShuffle();
}
apply.onclick=()=>{
 if(saved.length)confirmChoice('Перезаписать плэйлист?','Текущий плэйлист будет перезаписан, вы уверены в своем выборе?','Да',savePlaylist);
 else savePlaylist();
};
if(tracks.length)loadAudio();
function beginMusic(){if(tracks.length&&!playing)playAudio()}
if(window.giftMusicChoice===true)beginMusic();
else window.addEventListener('gift-welcome-closed',()=>{if(window.giftMusicChoice)beginMusic()},{once:true});
