(() => {
  'use strict';
  const reduced = window.siteMotion?.preference || matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const art = name => 'assets/decor/' + name + '.webp';

  function addImage(parent, name, className) {
    const image = new Image();
    image.alt = '';
    image.draggable = false;
    image.className = className;
    image.src = art(name);
    parent.append(image);
    return image;
  }

  const welcome = document.querySelector('.welcome-screen');
  if (welcome) {
    const stillLife = document.createElement('div');
    stillLife.className = 'winter-still';
    stillLife.setAttribute('aria-hidden', 'true');
    for (const name of ['fir', 'fir', 'cookie', 'cane', 'orange', 'cinnamon', 'cone', 'soldier']) {
      addImage(stillLife, name, 'still-' + name);
    }
    welcome.prepend(stillLife);
  }

  const header = document.querySelector('.winter-canopy');
  const branches = header.querySelector('.fir-border');
  const host = header.querySelector('.ornaments');
  const objects = [];
  let onScreen = false;
  let frameId;
  let last = 0;
  let width = 0;

  // The branch textures only move as composited layers. Each one has a sprung pivot.
  function arrangeBranches() {
    width = host.clientWidth;
    const count = Math.ceil(width / 116) + 2;
    if (branches.childElementCount === count) return;
    branches.replaceChildren();
    for (let i = 0; i < count; i++) {
      const sprig = addImage(branches, 'fir', 'fir-sprig');
      sprig.style.left = (i - 1) * 100 / (count - 2) + '%';
      sprig.style.setProperty('--angle', ((i * 17) % 29 - 16) + 'deg');
      sprig.style.setProperty('--drop', ((i * 23) % 40) + 'px');
      sprig.style.setProperty('--mirror', i % 2 ? 1 : -1);
      sprig.style.animationDelay = -i * 1.4 + 's';
    }
  }
  new ResizeObserver(arrangeBranches).observe(host);
  let touched;
  header.addEventListener('pointermove', event => {
    if (reduced.matches || event.clientY > 130) return;
    const index = Math.round(event.clientX * (branches.childElementCount - 2) / width) + 1;
    const sprig = branches.children[index];
    if (!sprig || sprig === touched) return;
    touched = sprig;
    const turn = event.movementX < 0 ? -5 : 5;
    sprig.animate([{rotate:'0deg'}, {rotate:turn + 'deg'}, {rotate:-turn * .4 + 'deg'}, {rotate:'0deg'}],
      {duration:720, easing:'ease-out'});
  });
  header.addEventListener('pointerleave', () => touched = null);

  function ornaments() {
const chimes = new Set();
  let audio=null,lastChime=0;const soundUrl='bell.wav';function chime(i){if(playingMelody || !window.giftMusicChoice)return;const now=performance.now();if(now-lastChime<150)return;lastChime=now;if(!audio)return;
  if(!context||!sample){const clip=audio.cloneNode();clip.volume=.27;clip.preservesPitch=false;clip.playbackRate=2**((i-4)/12);chimes.add(clip);clip.onended=()=>chimes.delete(clip);clip.play().catch(()=>chimes.delete(clip));return;}
  if(context.state==='suspended')context.resume().catch(()=>{});
  const clip=context.createBufferSource();
  const level=context.createGain();
  level.gain.value=.27;
  clip.buffer=sample;
  clip.playbackRate.value=2**((i-4)/12);
  clip.connect(level).connect(context.destination);
  chimes.add(clip);
  clip.onended=()=>chimes.delete(clip);
  clip.start();}
  let context,sample;
  const loaded=new Audio(soundUrl);
  loaded.preload='auto';
  loaded.addEventListener('canplay',()=>{audio=loaded},{once:true});
  const prepare=()=>{
    if(context)return;
    context=new AudioContext();
    context.resume().catch(()=>{});
    if(location.protocol==='file:')return;const request=new XMLHttpRequest();
    request.open('GET',soundUrl);
    request.responseType='arraybuffer';
    request.onload=()=>context.decodeAudioData(request.response).then(buffer=>sample=buffer).catch(()=>{});
    request.send();
  };
  window.addEventListener('gift-welcome-closed',()=>{if(window.giftMusicChoice)prepare()},{once:true});
  const designs = ['gold','cone','ice','cookie','gold','cane','ice','gold',
    'cone','ice','soldier','gold','cane','ice','cone','gold'];
  const labels = {gold:'Золотой шар', ice:'Шар со снежинкой', cone:'Шишка', cookie:'Пряник', cane:'Леденец', soldier:'Щелкунчик'};
  const lengths = [135,105,149,113,158,119,139,100,136,113,160,113,140,101,143,122];
  designs.forEach((name,i) => {
    const button = document.createElement('button');
    const x = 4 + 92 * i / (designs.length - 1);
    const length = lengths[i];
    button.type = 'button';
    button.className = 'w-ornament toy-' + name;
    button.setAttribute('aria-label', labels[name] + ' · покачать игрушку');
    button.style.left = x + '%';
    button.style.height = length + 'px';
    addImage(button, ['gold','ice'].includes(name) ? name : name + '-mini', 'toy');
    host.append(button);
    const object = {button, x, length, angle:0, speed:0, phase:i * .9, hitAt:0};
    objects.push(object);
    function hit(event) {
      const time = performance.now();
      if (time - object.hitAt < 150) return;
      object.hitAt = time;
      const sign = Math.sign(event.movementX) || (i % 2 ? 1 : -1);
      object.speed += sign * (2.6 + Math.random() * 1.4);
      if (event.type === 'click') chime(i);
      start();
    }
    button.addEventListener('pointerenter', hit);
    button.addEventListener('pointerdown', hit);
    button.addEventListener('click', event => {
      if (event.detail) chime(i);
      else hit(event);
    });
  });
  // H. R. Waite, College Songs, Boston, 1887, p. 70. Single metallophone recording.
  const melody = new Audio('assets/decor/metallophone.mp3');
  melody.preload = 'auto';
  const play = document.createElement('button');
  play.className = 'play-melody';
  play.textContent = 'Сыграть мелодию';
  play.title = 'Jingle Bells · металлофон';
  host.parentElement.append(play);
  const cues = [[79,9],[319,9],[554,9],[1020,9],[1256,9],[1487,9],[1953,9],[2194,12],[2432,5],[2787,7],[2908,9],[3856,10],[4082,10],[4320,10],[4678,10],[4791,10],[5027,9],[5266,9],[5500,9],[5617,9],[5731,9],[5965,7],[6197,7],[6428,5],[6664,7],[6887,12],[7586,9],[7825,9],[8056,9],[8520,9],[8752,9],[8981,9],[9448,9],[9683,12],[9927,5],[10274,7],[10397,9],[11337,10],[11584,10],[11816,10],[12169,10],[12294,10],[12522,9],[12759,9],[12999,9],[13113,9],[13240,12],[13468,12],[13700,10],[13931,7],[14165,5],[15097,0],[15335,9],[15579,7],[15821,5],[16057,0],[16773,0],[17013,0],[17259,9],[17503,7],[17741,5],[17978,2],[18716,2],[18951,2],[19194,10],[19442,9],[19689,7],[19937,4],[20674,4],[20912,12],[21154,12],[21393,10],[21643,7],[21876,9],[22364,5],[22610,0],[22847,0],[23084,9],[23326,7],[23564,5],[23807,0],[24525,0],[24765,0],[24999,9],[25242,7],[25488,5],[25724,2],[26452,2],[26690,2],[26934,10],[27173,9],[27426,7],[27664,12],[27908,12],[28155,12],[28404,12],[28650,14],[28887,12],[29132,10],[29382,7],[29614,5],[30592,9],[30824,9],[31057,9],[31522,9],[31750,9],[31985,9],[32451,9],[32686,12],[32911,5],[33260,7],[33377,9],[34315,10],[34548,10],[34779,10],[35139,10],[35259,10],[35485,9],[35731,9],[35965,9],[36085,9],[36193,9],[36440,7],[36675,7],[36904,5],[37149,7],[37378,12],[38092,9],[38329,9],[38564,9],[39031,9],[39263,9],[39494,9],[39962,9],[40190,12],[40427,5],[40775,7],[40887,9],[41812,10],[42045,10],[42284,10],[42632,10],[42756,10],[42985,9],[43215,9],[43454,9],[43571,9],[43694,12],[43925,12],[44179,10],[44439,7],[44710,5]];
  let playingMelody = false;
  let playId = 0;
  let cue = 0;
  function stop() {
    playingMelody = false;
    playId++;
    melody.pause();
    melody.currentTime = 0;
    play.textContent = 'Сыграть мелодию';
    play.setAttribute('aria-pressed', 'false');
  }
  play.onclick = () => {
    if (playingMelody) return stop();
    player.pause();
    for (const sound of chimes) sound.pause ? sound.pause() : sound.stop();
    chimes.clear();
    playingMelody = true;
    const id = ++playId;
    cue = 0;
    play.textContent = 'Остановить';
    play.setAttribute('aria-pressed', 'true');
    melody.play().catch(() => { if (id === playId) stop(); });
    start();
  };
  melody.addEventListener('ended', () => { if (melody.ended) stop(); });
  player.addEventListener('play', () => { if (!player.paused && playingMelody) stop(); });
  
  function start() {
    if (!frameId && onScreen && !document.hidden && !welcome?.isConnected) frameId = requestAnimationFrame(frame);
  }

  function frame(now) {
    frameId = null;
    if (!onScreen || document.hidden) return;
    if (playingMelody) {
      const nowMs = melody.currentTime * 1000;
      while (cue < cues.length && cues[cue][0] <= nowMs) {
        const [time, note] = cues[cue++];
        if (!reduced.matches && nowMs - time < 90) objects[note].speed += cue % 2 ? 1.2 : -1.2;
      }
    }
    const dt = clamp((now - last) / 1000, .004, .04);
    last = now;
    for (const item of objects) {
      const wind = reduced.matches ? 0 : Math.sin(now * .0012 + item.phase) * .10;
      const gravity = 1500 / item.length;
      item.speed += (wind - gravity * Math.sin(item.angle)) * dt;
      item.speed *= Math.exp(-1.15 * dt);
      item.angle = clamp(item.angle + item.speed * dt, -.72, .72);
    }
    const gap = Math.min(40, width * .05);
    for (let i = 1; i < objects.length; i++) {
      const a = objects[i-1], b = objects[i];
      const dx = width * (b.x - a.x) / 100 - b.length * Math.sin(b.angle) + a.length * Math.sin(a.angle);
      const dy = b.length * Math.cos(b.angle) - a.length * Math.cos(a.angle);
      if (Math.hypot(dx,dy) < gap && b.speed - a.speed > .45) {
        [a.speed, b.speed] = [b.speed * .65, a.speed * .65];
        a.angle += .018;
        b.angle -= .018;
      }
    }
    for (const item of objects) {
      item.button.style.transform = 'translateX(-50%) rotate(' + item.angle.toFixed(4) + 'rad)';
    }
    if (playingMelody || !reduced.matches || objects.some(item => Math.abs(item.angle) + Math.abs(item.speed) > .006)) start();
  }
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    start();
  }).observe(header);
  window.addEventListener('gift-welcome-closed', start, {once:true});
  document.addEventListener('visibilitychange', start);
  reduced.addEventListener('change', start);
  }
  ornaments();
})();
