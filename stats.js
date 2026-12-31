const $=id=>document.getElementById(id), names=['Ванька','Самосвёкла'];
const num=n=>n==null?'—':n.toLocaleString('ru-RU',{maximumFractionDigits:2});
const date=s=>s?new Date(s+'T12:00:00Z').toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}):'—';
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function revealContent(node){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 node.getAnimations().forEach(a=>a.cancel());
 node.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:280,easing:'ease-out'});
}
function panel(parent,title){let p=el('div','panel');p.append(el('h3','',title));parent.append(p);return p}
function compare(parent,title,a,b,unit=''){
 const p=el('div','panel comparison');p.append(el('h3','',title));const sum=a+b;
 const line=el('div','barline');let l=el('div','him'),r=el('div','her');l.style.width=(sum?a/sum*100:0)+'%';r.style.width=(sum?b/sum*100:0)+'%';line.append(l,r);p.append(line);
 const shares=unit.includes('мин')&&title==='Медиана ответа'||title==='Средняя длина';
 const leg=el('div','legend');leg.append(el('span','',names[0]+' '+num(a)+unit+(sum&&!shares?' · '+num(a/sum*100)+'%':'')),el('span','',names[1]+' '+num(b)+unit+(sum&&!shares?' · '+num(b/sum*100)+'%':'')));p.append(leg);
 const win=title==='Медиана ответа'?(a<b?0:1):(a>b?0:1);
 if(a!==b){
   leg.children[win].classList.add('winner');
   line.children[win].classList.add('winner');
 }
 const result=el('div','sub result',a===b?'Ничья':'Победитель · '+names[win]);
 if(a!==b)result.classList.add(win===0?'winner-him':'winner-her');
 p.append(result);
 parent.append(p);
}
Chart.defaults.color='#506672';Chart.defaults.font.family='Ubuntu';Chart.defaults.borderColor='#dce7eb';
let charts={};
function chart(id,labels,values,colors){
 if(charts[id])charts[id].destroy();
 const area=id!=='week',ctx=$(id).getContext('2d'),gradient=ctx.createLinearGradient(0,0,0,260);
 gradient.addColorStop(0,id==='hours'?'#80b8f5aa':'#40d5b899');gradient.addColorStop(1,'#b7eee930');
 charts[id]=new Chart($(id),{type:area?'line':'bar',data:{labels,datasets:[{data:values,backgroundColor:area?gradient:'#4F806B',borderColor:id==='hours'?'#477c98':'#4F806B',borderWidth:2,fill:area,tension:.38,pointRadius:id==='hours'?2:4,pointHitRadius:id==='monthly'?4:id==='hours'?3:1,pointHoverRadius:6,borderRadius:6,maxBarThickness:40}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,ticks:{precision:0}},x:{grid:{display:false},ticks:{maxRotation:0,autoSkip:true}}}}});
}
const monthNames=['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
const wd=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
function render(){
 const period='all',s=D.stats[period],p=s.people;
 $('kpis').replaceChildren();
 const love=p[0].love+p[1].love,tender=p[0].tender+p[1].tender;
 const metrics=[
 [num(s.total),'Сообщений',num(s.chars)+' символов · ≈ '+num(Math.round(s.chars/1800))+' книжных страниц'],
 [num(s.days),'Дней на связи','Максимальная серия · '+num(s.longest)+' дн.'],
 [num(s.peak[1]),'Рекорд дня',date(s.peak[0])],
 [num(love),'Слов любви и нежности',num(tender)+' ласковых обращений и ритуалов']
 ];
 for(const [n,label,sub] of metrics){let p=el('div','panel');p.append(el('div','metric',n),el('div','label',label),el('div','sub',sub));$('kpis').append(p)}
 const ms=D.months.map(m=>D.stats.all.months[m]||0);
 const fullMonth=m=>new Date(m+'-15T12:00:00Z').toLocaleDateString('ru-RU',{month:'long',timeZone:'UTC'});
 chart('monthly',D.months.map(fullMonth),ms);
 const high=D.months[ms.indexOf(Math.max(...ms))],low=D.months[ms.indexOf(Math.min(...ms))];
 $('peaks').textContent='Пик · '+fullMonth(high)+' ('+num(Math.max(...ms))+')  /  минимум · '+fullMonth(low)+' ('+num(Math.min(...ms))+')';
 const hours=Array.from({length:24},(_,h)=>s.heat.reduce((a,row)=>a+row[h],0));
 chart('hours',hours.map((_,h)=>String(h).padStart(2,'0')),hours);
 chart('week',wd,s.heat.map(r=>r.reduce((a,b)=>a+b,0)),'#df9cb6');
 $('heat').replaceChildren();$('heat').style.cssText='display:grid;grid-template-columns:25px repeat(24,minmax(0,1fr));gap:2px;margin-top:12px';
 const max=Math.max(...s.heat.flat());
 for(let d=0;d<7;d++){
  let label=el('span','sub',wd[d]);$('heat').append(label);
  for(let h=0;h<24;h++){let n=s.heat[d][h],b=el('button');b.style.cssText='padding:0;height:22px;border:0;border-radius:3px;background:rgba(79,128,107,'+(0.08+0.92*n/(max||1))+')';b.title=wd[d]+' '+h+':00 · '+n;b.setAttribute('aria-label',b.title);b.onclick=()=>{$('heatinfo').textContent=b.title+' сообщений'};$('heat').append(b)}
 }
 $('heatinfo').textContent='Самый активный час · '+String(hours.indexOf(Math.max(...hours))).padStart(2,'0')+':00';
 $('battle').replaceChildren();
 const pairs=[
 ['Сообщения',p[0].messages,p[1].messages,''],
 ['Средняя длина сообщения',p[0].chars/(p[0].messages||1),p[1].chars/(p[1].messages||1),' симв.'],
 ['Начали диалог после паузы',p[0].starts,p[1].starts,''],
 ['Первое утреннее сообщение',p[0].mornings,p[1].mornings,''],
 ['Медиана ответа',p[0].median,p[1].median,' мин'],
 ['Слова любви',p[0].love,p[1].love,''],
 ['Ласковые слова и ритуалы',p[0].tender,p[1].tender,''],
 ['Пересланные сообщения',p[0].forward,p[1].forward,''],
 ['Ночной дозор · 00–05',p[0].night,p[1].night,''],
 ['Голосовые сообщения',p[0].voice,p[1].voice,'']
 ];
 for(const [t,a,b,u] of pairs)compare($('battle'),t,a||0,b||0,u);
}
// Keep chart creation out of the last frame of the envelope flight.
window.addEventListener('gift-sections-unlocked', () => {
 const observer = new IntersectionObserver(entries => {
   if (!entries.some(entry => entry.isIntersecting)) return;
   observer.disconnect();
   render();
   window.dispatchEvent(new Event('gift-stats-ready'));
 }, {rootMargin:'400px 0px'});
 observer.observe($('rhythm'));
 observer.observe($('battle-section'));
}, {once:true});
