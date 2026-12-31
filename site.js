(() => {
 const rest = document.querySelector('#rest');
 const hint = document.querySelector('#locked-hint');
 let timeout;
 history.scrollRestoration = 'manual';
 function guard(){
   if(rest.inert && location.hash)history.replaceState(null,'',location.pathname+location.search);
   if(rest.inert)window.scrollTo(0,0);
 }
 guard();
 window.addEventListener('hashchange',guard);
 window.addEventListener('scroll',guard);
 function warn(event){
   if(!rest.inert || document.querySelector('.gift-box:disabled') || document.querySelector('.welcome-screen,dialog[open]'))return;
   if(event.target.closest('.track-picker, input, textarea, select'))return;
   if(event.type==='keydown' && !['ArrowDown','PageDown','End',' '].includes(event.key))return;
   if(event.key===' ' && event.target.closest('button'))return;
   if(event.type==='wheel' && event.deltaY<=0)return;
   if(event.target.closest('[role=dialog]'))return;
   event.preventDefault();
   hint.textContent='Сначала открой подарок под ёлкой';
   clearTimeout(timeout);
   timeout=setTimeout(()=>hint.textContent='',2200);
 }
 document.querySelector('#gift').addEventListener('click',()=>hint.textContent='');
 window.addEventListener('wheel',warn,{passive:false});
 window.addEventListener('keydown',warn);
 window.unlockScroll=()=>{
   if(!rest.inert)return;
   rest.inert=false;
   hint.textContent='';
   document.documentElement.classList.remove('locked');
   window.dispatchEvent(new Event('gift-sections-unlocked'));
 };
 document.documentElement.classList.add('locked');
 const observer=new IntersectionObserver(entries=>{
   for(const entry of entries)if(entry.isIntersecting){
     entry.target.classList.add('shown');
     observer.unobserve(entry.target);
   }
 });
 window.addEventListener('gift-stats-ready',()=>{
   document.querySelectorAll('.comparison').forEach(card=>observer.observe(card));
 },{once:true});
 const snow=document.createElement('div');
 snow.className='snow';
 snow.setAttribute('aria-hidden','true');
 for(let i=0;i<38;i++){
   const flake=document.createElement('i');
   flake.style.cssText='left:'+Math.random()*100+'%;animation-duration:'+(12+Math.random()*20)+'s;animation-delay:-'+Math.random()*30+'s;opacity:'+(.2+Math.random()*.5);
   snow.append(flake);
 }
 document.body.append(snow);
})();
