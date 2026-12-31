(()=>{
 window.giftVisited=false;
 try { if (sessionStorage.getItem('pair-pending-resume-v1')) { window.giftMusicChoice=false; return; } } catch (_) {}
 const html = document.documentElement;
 html.classList.add('pointer-mode');
 document.addEventListener('pointerdown', () => html.classList.add('pointer-mode'), true);
 document.addEventListener('keydown', event => {
   if (!event.altKey && !event.metaKey && !event.ctrlKey) html.classList.remove('pointer-mode');
 }, true);

 const make=(tag,cls,txt)=>{const e=document.createElement(tag);e.className=cls;if(txt)e.textContent=txt;return e};
 const overlay=make('div','welcome-screen'),card=make('div','welcome-card');
 overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','welcome-title');
 const badge=make('div','eyebrow','✦  Перед просмотром');
 const heading=make('h2','','Дорогой посетитель!');heading.id='welcome-title';
 const copy=make('p','','Вы заходите на страницу воспоминаний. Настройте громкость устройства на комфортный уровень. После подтверждения заиграет музыка.');
 copy.append(make('span','welcome-wish','Приятного просмотра!'));
 const zone=make('div','welcome-zone'),actions=make('div','welcome-actions');
 const yes=make('button','primary sonar-ring','Готова!'),slot=make('span','welcome-slot'),no=make('button','welcome-no','Нет');
 const quiet=make('button','welcome-quiet','Продолжить без музыки');

 let step = 0;
 let busy = false;
 let motion;
 let destination;
 let returning = false;
 const reduced = () => (window.siteMotion?.preference || matchMedia('(prefers-reduced-motion: reduce)')).matches;

 // Work in viewport coordinates. The slot stays in layout even during flight.
 function edgeDistance(x, y, rect) {
   const radius = Math.min(parseFloat(getComputedStyle(no).borderTopLeftRadius), rect.width / 2, rect.height / 2);
   const dx = Math.max(rect.left + radius - x, 0, x - rect.right + radius);
   const dy = Math.max(rect.top + radius - y, 0, y - rect.bottom + radius);
   return Math.max(0, Math.hypot(dx, dy) - radius);
 }

 function reset() {
   motion?.cancel();
   motion = null;
   destination = null;
   returning = false;
   no.style.transform = '';
 }

 function glide(rect, home, x, y, back) {
   const from = 'translate(' + (rect.left - home.left) + 'px,' + (rect.top - home.top) + 'px)';
   const to = 'translate(' + (x - home.left) + 'px,' + (y - home.top) + 'px)';
   const travel = Math.hypot(x - rect.left, y - rect.top);
   motion?.cancel();
   motion = null;
   destination = null;
   no.style.transform = back ? '' : to;
   returning = back;
   if (travel < .1 || reduced()) {
     returning = false;
     return;
   }
   destination = {x, y};
   const flight = no.animate([{transform: from}, {transform: to}], {
     duration: Math.min(380, 165 + travel * .72),
     easing: 'cubic-bezier(.14,.64,.25,1)'
   });
   motion = flight;
   flight.onfinish = () => {
     if (motion !== flight) return;
     motion = null;
     destination = null;
     returning = false;
   };
 }

 function returnHome() {
   if (busy || slot.hidden || returning || !no.style.transform) return;
   const home = slot.getBoundingClientRect();
   glide(no.getBoundingClientRect(), home, home.left, home.top, true);
 }

 function flee(x, y) {
   if (busy || slot.hidden || yes.matches(':hover')) return;
   const rect = no.getBoundingClientRect();
   // Allow for PointerEvent's subpixel rounding along a curved edge.
   if (edgeDistance(x, y, rect) > 10.0001) return;
   const {width, height} = rect;
   const centerX = rect.left + width / 2;
   const centerY = rect.top + height / 2;
   // Keep the current easing when the pointer is following behind the button.
   if (destination && !returning) {
     const dx = destination.x - rect.left, dy = destination.y - rect.top;
     if (Math.hypot(dx, dy) > 16 && dx * (centerX - x) + dy * (centerY - y) >= 0) return;
   }
   const home = slot.getBoundingClientRect();
   const obstacles = [badge, heading, copy, yes, quiet].map(el => el.getBoundingClientRect());
   const away = Math.atan2(centerY - y, centerX - x);
   const reach = Math.min(235, innerWidth * .24);
   let best;
   // A clear swept rectangle also guarantees a safe straight return from any point.
   for (let i = 0; i < 32; i++) {
     const angle = away + i * Math.PI / 16;
     const dx = Math.cos(angle);
     const dy = Math.sin(angle);
     for (let length = reach; length >= 6; length -= 5) {
       const left = rect.left + length * dx;
       const top = rect.top + length * dy;
       if (left < 6 || top < 6 || left + width > innerWidth - 6 || top + height > innerHeight - 6) continue;
       const minX = Math.min(left, rect.left, home.left);
       const minY = Math.min(top, rect.top, home.top);
       const maxX = Math.max(left, rect.left, home.left) + width;
       const maxY = Math.max(top, rect.top, home.top) + height;
       if (obstacles.some(r => minX < r.right + 3 && maxX > r.left - 3 &&
           minY < r.bottom + 3 && maxY > r.top - 3)) continue;
       const separation = Math.hypot(left + width / 2 - x, top + height / 2 - y);
       const score = separation + Math.cos(angle - away) * reach * .85;
       if (!best || score > best.score) best = {left, top, score};
       break;
     }
   }
   if (best) glide(rect, home, best.left, best.top, false);
 }

 function onMove(event) {
   if (event.pointerType === 'touch' || event.buttons || busy || slot.hidden) return;
   if (yes.matches(':hover')) returnHome();
   else flee(event.clientX, event.clientY);
 }
 function close(music){

  reset();
  observer.disconnect();
  document.removeEventListener('pointermove',onMove,true);
  window.removeEventListener('resize',reset);
  window.giftMusicChoice=music;
  document.querySelectorAll('[data-welcome-inert]').forEach(el=>{el.inert=false;el.removeAttribute('data-welcome-inert')});
  overlay.remove();document.body.classList.remove('welcome-open');
  document.getElementById('main-content')?.focus({preventScroll:true});
  window.dispatchEvent(new Event('gift-welcome-closed'));
 }
 // Keep the text at its final pixel size throughout the transition.
 async function fade(elements, from, to, duration) {
   if (reduced()) return;
   const animations = elements.map(el => el.animate(
     [{opacity:from},{opacity:to}], {duration, easing:'ease-in-out', fill:'forwards'}
   ));
   await Promise.all(animations.map(a => a.finished.catch(()=>{})));
   return animations;
 }
 async function changeStep(){
  if(busy)return;
  if(step===3){close(true);return}
  returnHome();
  busy=true;
  if (returning) await motion.finished.catch(()=>{});
  reset();
  if (!overlay.isConnected) return;
  const content = [heading, copy, actions];
  const outgoing = await fade(content, 1, 0, 105);
  if (!overlay.isConnected) return;
  if(step===0){heading.textContent='Вы уверены?';copy.textContent='Музыка начнёт играть после подтверждения.';yes.textContent='Да'}
  else if(step===1){heading.textContent='Точно?';copy.textContent='';yes.textContent='Цц, да, точно 🙄'}
  else{heading.textContent='Ты чего цыкаешь тут?';copy.textContent='Цыкает она. Ладно, смотри, делал с любовью ❤️';yes.textContent='Ну всё, не душни, давай начинать'}
  step++;
  slot.hidden=step>=3;
  syncButtons();
  outgoing?.forEach(a=>a.cancel());
  const incoming = await fade(content, 0, 1, 170);
  incoming?.forEach(a=>a.cancel());
  busy=false;
  if(overlay.isConnected)yes.focus({preventScroll:true});
 }
 document.addEventListener('pointermove',onMove,true);
 window.addEventListener('resize',reset);
 yes.addEventListener('pointerenter',returnHome);

 no.addEventListener('pointerdown',e=>{e.preventDefault();flee(e.clientX,e.clientY)});
 no.addEventListener('click',e=>{
  e.preventDefault();
  if (!e.detail) {
    const rect = no.getBoundingClientRect();
    flee(rect.left + rect.width / 2, rect.top + rect.height / 2);
  }
 });
 yes.onclick=changeStep;quiet.onclick=()=>close(false);
 overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close(false)}});
 function isolate(){
  for(const el of document.body.children){
   if(el===overlay||el.tagName==='SCRIPT'||el.inert)continue;
   el.inert=true;el.setAttribute('data-welcome-inert','');
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{if(overlay.isConnected)isolate()},{once:true});else isolate();
 function syncButtons(){reset();actions.style.setProperty('--yes-half',yes.offsetWidth/2+'px')}
 const observer=new ResizeObserver(syncButtons);observer.observe(yes);
 no.tabIndex=0;
 slot.append(no);actions.append(yes,slot);zone.append(actions,quiet);
 if (window.siteMotion?.system.matches) {
   const label=make('label','welcome-motion');
   const toggle=document.createElement('input');toggle.type='checkbox';
   toggle.addEventListener('change',()=>window.siteMotion.setFullMotion(toggle.checked));
   label.append(toggle,document.createTextNode(' На устройстве ограничена анимация. Показать все анимации подарка'));
   zone.append(label);
 }
 card.append(badge,heading,copy,zone);overlay.append(card);
 card.setAttribute('data-loading','');
 document.body.append(overlay);document.body.classList.add('welcome-open');syncButtons();yes.focus();
 // Wait for local font metrics before revealing the first frame.
 document.fonts.ready.then(async () => {
   if (!overlay.isConnected) return;
   syncButtons();
   card.removeAttribute('data-loading');
   const entrance = await fade([card], 0, 1, 190);
   entrance?.forEach(a=>a.cancel());
 });
})();
