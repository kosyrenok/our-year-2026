(() => {
  'use strict';
  const root = document.getElementById('reward');
  if (!root) return;
  root.innerHTML = `
    <div class="rw-intro"><div class="rw-kicker">✦ Финальная награда · 2027</div><h2 id="reward-title">Инструкция по применению и Соглашение на 2027 год</h2><p>Немного важных правил для нас двоих — с любовью и новогодним настроением.</p></div>
    <h3>Инструкция по применению Ваньки <span style="color:#f2d291">(версия 2027.0)</span></h3>
    <div class="rw-cards">
      <article class="rw-card"><span class="rw-number">01</span><h4>Индикатор запуска кружка в Telegram</h4><p>Если в начале видео система протирает нос большим и указательным пальцем левой руки — всё штатно, камера готова к работе.</p></article>
      <article class="rw-card"><span class="rw-number">02</span><h4>Системный баг на союзе «И-и-и...»</h4><p>Экстренный выход из неловкости всегда под рукой.</p><button class="rw-protocol" type="button">EA Sports — It’s in the game</button><p class="rw-protocol-note" aria-live="polite"></p></article>
      <article class="rw-card"><span class="rw-number">03</span><h4>Режим «Душнила Pro Max»</h4><p>Я склонен разворачивать лекцию там, где надо ответить «да» или «нет», за что мне ужасно стыдно, но я учусь вовремя тормозить.</p></article>
    </div>
    <div class="rw-feature"><div class="rw-frame"><video src="assets/video_without_ai_watermarks.mp4" poster="assets/knight-poster.jpg" autoplay loop muted playsinline preload="metadata" aria-label="Рыцарь и котёнок"></video><span class="rw-label knight">🛡️ Уравновешенный Ванька</span><span class="rw-label cat">⚔️ Самосвёкла, у которой приключения и события каждый день</span></div><p class="rw-bridge">Но несмотря на все системные баги, в любом твоем приключении я всегда рядом в тяжелых доспехах — подстраховать, поддержать и разделить любой движ. Поэтому давай официально закрепим наши правила на 2027 год:</p></div>
    <article class="rw-document" id="agreement-document"><header class="rw-document-head"><p>Для нас двоих · 01.01.2027</p><h3>Соглашение № 2027/LOVE о взаимной поддержке, приключениях и контроле душноты</h3></header>
      <div class="rw-parties"><div class="rw-party"><h4>Обязательства Стороны 1 (Ваньки)</h4><ul>
        <li>Строго следить за уровнем душноты и не читать лекции там, где достаточно ответить «да» или «нет».</li>
        <li>Регулярно записывать кружки с фирменным протиранием носа перед стартом.</li>
        <li>При зависании на союзе «и-и-и...» немедленно активировать протокол «EA Sports — It’s in the game».</li>
        <li>Всегда стоять рядом в тяжелых доспехах, поддерживать любой твой движ и подхватывать тяжелый меч, когда ты устала после насыщенного дня.</li>
      </ul></div><div class="rw-party"><h4>Обязательства Стороны 2 (Самосвёклы)</h4><ul>
        <li>Генерировать яркие события, идеи и приключения на весь 2027 год и вовремя звать в них Ваньку.</li>
        <li>Прощать редкие сбои в виде избыточной аргументации и продолжать сиять.</li>
        <li>Принимать заботу, обнимашки и вкусняшки в неограниченном объеме.</li>
      </ul></div></div>
      <div class="rw-signatures"><div class="rw-signature"><h4>Сторона 1</h4><div class="rw-sign-line"><span class="rw-handwriting">Ванька</span></div><div class="rw-sign-caption">Ванька / Уравновешенный Рыцарь</div></div>
      <div class="rw-signature"><h4>Сторона 2</h4><div class="rw-canvas-wrap"><canvas class="rw-sign-canvas" aria-label="Нарисуй свою подпись мышкой или пальцем"></canvas></div><div class="rw-sign-tools"><input class="rw-name" type="text" maxlength="80" placeholder="Или введи подпись" aria-label="Введи подпись"><button type="button" class="rw-clear">Очистить</button></div><div class="rw-sign-caption">Самосвёкла / Боевой Котенок</div></div></div>
      <div class="rw-checks"><label><input type="checkbox" class="rw-accept">Ознакомилась с инструкцией и принимаю условия на 2027 год</label><label><input type="checkbox" class="rw-hugs">Подтверждаю, что обнимашки выдаются без очереди</label></div>
      <div class="rw-actions"><button class="rw-submit" type="button" disabled>Подписать и войти в 2027 год</button><button class="rw-save" type="button" hidden>Сохранить соглашение на память</button></div><p class="rw-status" role="status" aria-live="polite"></p>
      <div class="rw-stamp" hidden><span>УТВЕРЖДЕНО<br>НА 2027 ГОД ❤️<small>01.01.2027</small></span></div>
    </article>`;

  const find = selector => root.querySelector(selector);
  const canvas = find('.rw-sign-canvas'), ctx = canvas.getContext('2d');
  const name = find('.rw-name'), accept = find('.rw-accept'), hugs = find('.rw-hugs');
  const submit = find('.rw-submit'), save = find('.rw-save'), status = find('.rw-status');
  let strokes = [], active = null, signed = false;
  function update() { submit.disabled = signed || !accept.checked || !hugs.checked || (!strokes.some(s => s.length) && !name.value.trim()); }
  function drawSignature(target, width, height) {
    target.lineCap='round';target.lineJoin='round';target.strokeStyle='#244945';target.fillStyle='#244945';target.lineWidth=Math.max(2,width/160);
    for(const stroke of strokes) {
      if(!stroke.length) continue;
      if(stroke.length===1) { target.beginPath();target.arc(stroke[0].x*width,stroke[0].y*height,target.lineWidth/2,0,Math.PI*2);target.fill();continue; }
      target.beginPath();target.moveTo(stroke[0].x*width,stroke[0].y*height);
      for(const p of stroke.slice(1))target.lineTo(p.x*width,p.y*height);
      target.stroke();
    }
  }
  function repaint() {
    const r=canvas.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.max(1,Math.round(r.width*dpr));canvas.height=Math.max(1,Math.round(r.height*dpr));
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,r.width,r.height);drawSignature(ctx,r.width,r.height);
  }
  function point(event) { const r=canvas.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(event.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(event.clientY-r.top)/r.height))}; }
  canvas.addEventListener('pointerdown',event=>{if(signed)return;event.preventDefault();canvas.setPointerCapture(event.pointerId);active=[point(event)];strokes.push(active);repaint();update();});
  canvas.addEventListener('pointermove',event=>{if(!active)return;event.preventDefault();active.push(point(event));repaint();});
  const stop=()=>{if(active){active=null;update();}};
  canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);canvas.addEventListener('lostpointercapture',stop);
  find('.rw-clear').addEventListener('click',()=>{if(signed)return;strokes=[];name.value='';repaint();update();});
  [name,accept,hugs].forEach(input=>input.addEventListener('input',update));
  new ResizeObserver(repaint).observe(canvas.parentElement);
  const video=find('video');
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting)video.play().catch(()=>{});else video.pause();}),{threshold:.1});
  observer.observe(video);
  find('.rw-protocol').addEventListener('click',()=>{
    find('.rw-protocol-note').textContent='Протокол активирован ✦';
    if('speechSynthesis' in window){speechSynthesis.cancel();const phrase=new SpeechSynthesisUtterance('EA Sports. It’s in the game.');phrase.lang='en-US';speechSynthesis.speak(phrase);}
  });
  function celebrate() {
    const mode=document.getElementById('garland-mode');if(mode){mode.value='twinkle';mode.dispatchEvent(new Event('change',{bubbles:true}));}
    const canopy=document.querySelector('.winter-canopy');
    if(canopy&&!canopy.querySelector('.rw-header-lights')){const lights=document.createElement('div');lights.className='rw-header-lights';lights.setAttribute('aria-hidden','true');for(let i=0;i<21;i++){const bulb=document.createElement('i');bulb.style.setProperty('--h',String(i*67%360));bulb.style.setProperty('--delay',`${-(i%6)*.16}s`);lights.append(bulb);}canopy.append(lights);}
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const layer=document.createElement('canvas');layer.className='rw-fireworks';layer.setAttribute('aria-hidden','true');document.body.append(layer);
    const c=layer.getContext('2d'),particles=[];let width,height,last=0,start=0;
    function resize(){width=innerWidth;height=innerHeight;const d=Math.min(devicePixelRatio||1,2);layer.width=width*d;layer.height=height*d;c.setTransform(d,0,0,d,0,0);}
    resize();window.addEventListener('resize',resize);
    function burst(){const x=width*(.14+Math.random()*.72),y=height*(.10+Math.random()*.48),h=Math.random()*360;for(let i=0;i<32;i++){const a=Math.PI*2*i/32,v=1.8+Math.random()*3.7;particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:50+Math.random()*30,h:(h+Math.random()*45)%360});}}
    function frame(now){start ||= now;c.clearRect(0,0,width,height);if(now-start<6500 && now-last>550){burst();last=now;}for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx;p.y+=p.vy;p.vy+=.035;p.life--;c.globalAlpha=Math.min(1,p.life/25);c.fillStyle=`hsl(${p.h} 100% 72%)`;c.beginPath();c.arc(p.x,p.y,2.4,0,Math.PI*2);c.fill();if(p.life<=0)particles.splice(i,1);}c.globalAlpha=1;if(now-start<8000||particles.length)requestAnimationFrame(frame);else{window.removeEventListener('resize',resize);layer.remove();}}
    requestAnimationFrame(frame);
  }
  submit.addEventListener('click',()=>{
    update();if(submit.disabled)return;signed=true;submit.disabled=true;accept.disabled=hugs.disabled=name.disabled=true;find('.rw-clear').disabled=true;
    find('.rw-stamp').hidden=false;save.hidden=false;status.textContent='Соглашение подписано. Сохрани его на память!';celebrate();
  });
  save.addEventListener('click',()=>{
    try {
      const out=document.createElement('canvas');out.width=1400;out.height=2200;const c=out.getContext('2d');
      c.fillStyle='#173b39';c.fillRect(0,0,out.width,out.height);c.strokeStyle='#b8ded0';c.lineWidth=3;c.strokeRect(45,45,1310,2110);
      let y=115;const lineHeight=38;
      function text(value,x,maxWidth,font='26px sans-serif',color='#e7f4ef'){
        c.font=font;c.fillStyle=color;const words=value.split(/\s+/);let line='';
        for(const word of words){const candidate=line?line+' '+word:word;if(c.measureText(candidate).width>maxWidth && line){c.fillText(line,x,y);y+=lineHeight;line=word;}else line=candidate;}
        if(line){c.fillText(line,x,y);y+=lineHeight;}
      }
      text('СОГЛАШЕНИЕ № 2027/LOVE',90,1220,'bold 40px sans-serif','#f1d18c');
      text('О взаимной поддержке, приключениях и контроле душноты',90,1220,'bold 29px sans-serif');y+=18;
      root.querySelectorAll('.rw-party').forEach(party=>{text(party.querySelector('h4').textContent,90,1220,'bold 29px sans-serif','#f1d18c');for(const li of party.querySelectorAll('li')){text('• '+li.textContent,110,1180);y+=8;}y+=20;});
      text('Сторона 1: Ванька / Уравновешенный Рыцарь',90,1220,'bold 28px sans-serif');text('Ванька',120,1220,'italic 38px cursive','#f1d18c');y+=10;
      text('Сторона 2: Самосвёкла / Боевой Котенок',90,1220,'bold 28px sans-serif');
      if(strokes.some(s=>s.length)){c.save();c.translate(110,y);drawSignature(c,500,130);c.restore();y+=150;}else{text(name.value.trim(),120,1100,'italic 38px cursive','#f1d18c');y+=15;}
      text('✓ Ознакомилась с инструкцией и принимаю условия на 2027 год',90,1200,'24px sans-serif');
      text('✓ Подтверждаю, что обнимашки выдаются без очереди',90,1200,'24px sans-serif');y+=28;
      c.strokeStyle='#ed8f83';c.lineWidth=6;c.beginPath();c.arc(1120,y+45,112,0,Math.PI*2);c.stroke();c.fillStyle='#ffb6ac';c.textAlign='center';c.font='bold 23px sans-serif';c.fillText('УТВЕРЖДЕНО',1120,y+27);c.fillText('НА 2027 ГОД ♥',1120,y+58);c.fillText('01.01.2027',1120,y+89);c.textAlign='start';
      const finalHeight=Math.min(out.height,Math.max(700,Math.ceil(y+190)));const result=document.createElement('canvas');result.width=out.width;result.height=finalHeight;const finished=result.getContext('2d');finished.drawImage(out,0,0);finished.strokeStyle='#b8ded0';finished.lineWidth=3;finished.strokeRect(45,45,result.width-90,result.height-90);const link=document.createElement('a');link.download='soglashenie-2027.png';link.href=result.toDataURL('image/png');link.click();
    }catch{status.textContent='Не удалось сохранить картинку. Попробуй ещё раз.';}
  });
})();
