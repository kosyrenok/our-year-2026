(() => {
  const root = document.getElementById('album');
  const photos = (window.albumPhotos || []).slice(0, 160);
  const totalPages = Math.max(2, Math.ceil(photos.length / 2));
  const total = Math.ceil(totalPages / 2);
  const reduced = window.siteMotion?.preference || matchMedia('(prefers-reduced-motion: reduce)');
  const duration = ms => reduced.matches ? 0 : ms;
  const wait = ms => new Promise(done => setTimeout(done, duration(ms)));
  const find = selector => root.querySelector(selector);
  const ids = [12, 3, 1, 4, 5, 6, 7, 8, 2, 11, 10, 9];

  root.innerHTML = `
    <h2>Наши моменты</h2>
    <p class="ab-status" role="status">Подбери ключ к замку</p>
    <div class="ab-stage">
      <div class="ab-keys ab-left"></div>
      <div class="ab-book">
        <div class="ab-stack ab-stack-left"></div>
        <div class="ab-stack ab-stack-right"></div>
        <div class="ab-pages"></div>
        <div class="ab-shade"></div>
        <div class="ab-cover">
          <div class="ab-front" aria-label="МЫ ♥"></div>
          <div class="ab-back"></div>
        </div>
      </div>
      <div class="ab-keys ab-right"></div>
      <div class="ab-iron">
        <canvas aria-hidden="true"></canvas>
        <button class="ab-chain" aria-label="Цепь"></button>
        <button class="ab-lock" aria-label="Замок"><span></span></button>
      </div>
      <button class="ab-arrow ab-prev" aria-label="Предыдущий разворот" hidden>←</button>
      <button class="ab-arrow ab-next" aria-label="Следующий разворот" hidden>→</button>
    </div>
    <button class="ab-open" hidden>Открыть</button>
    <div class="ab-controls" hidden>
      <span class="ab-count" role="status"></span>
      <button class="ab-close">Закрыть альбом</button>
    </div>
    <dialog class="ab-view" aria-label="Просмотр фотографии">
      <button aria-label="Закрыть фотографию" autofocus>×</button>
      <img alt="">
    </dialog>`;
  const stage = find('.ab-stage');
  const book = find('.ab-book');
  const pages = find('.ab-pages');
  const cover = find('.ab-cover');
  const iron = find('.ab-iron');
  const lock = find('.ab-lock');
  const status = find('.ab-status');
  const open = find('.ab-open');
  const controls = find('.ab-controls');
  const close = find('.ab-close');
  const shade = find('.ab-shade');
  const leftStack = find('.ab-stack-left');
  const rightStack = find('.ab-stack-right');
  const view = find('.ab-view');
  const enlarged = view.querySelector('img');
  const prev = find('.ab-prev');
  const next = find('.ab-next');
  let phase = 'locked';
  let index = 0;

  // Each key has its own bow, shaft length, finish and tooth profile.
  function drawKey(canvas, id) {
    const ctx = canvas.getContext('2d');
    const metal = ctx.createLinearGradient(0, 13, 0, 56);
    const colors = [
      ['#6d4726', '#fff1b4', '#c28c46', '#754520'],
      ['#3a4644', '#fffff6', '#a0aaa7', '#454950'],
      ['#753d29', '#ffdab4', '#c48361', '#693424']
    ][id % 3];
    colors.forEach((color, i) => metal.addColorStop(i / 3, color));
    ctx.strokeStyle = ctx.fillStyle = metal;
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const sides = [0, 4, 6, 0][id % 4];
    if (sides) {
      for (let i = 0; i < sides; i++) {
        const angle = 2 * Math.PI * i / sides;
        ctx.lineTo(35 + 21 * Math.cos(angle), 35 + 21 * Math.sin(angle));
      }
      ctx.closePath();
    } else {
      ctx.ellipse(35, 35, 17, 17 + id % 5, 0, 0, Math.PI * 2);
    }
    ctx.stroke();
    if (id % 3 === 0) {
      ctx.beginPath();
      ctx.arc(35, 35, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
    const end = 132 + id % 5 * 4;
    ctx.fillRect(50, 30, end - 50, 10);
    for (let i = 0; i < 2 + id % 3; i++) ctx.fillRect(59 + i * 8, 26, 5, 18);
    for (let i = 0; i < 3; i++) ctx.fillRect(end - i * 11 - 7, 38, 7, 8 + (id >> i & 1) * 8);
    ctx.fillStyle = '#fff9';
    ctx.fillRect(54, 31, end - 55, 2);
  }

  const keys = ids.map((id, i) => {
    const button = document.createElement('button');
    button.className = 'ab-key';
    button.setAttribute('aria-label', 'Ключ ' + (i + 1));
    button.dataset.key = id;
    button.style.setProperty('--tilt', (i % 2 ? 1 : -1) * (3 + id % 6) + 'deg');
    button.innerHTML = '<canvas width="160" height="70"></canvas>';
    drawKey(button.firstElementChild, id);
    find(i < 6 ? '.ab-left' : '.ab-right').append(button);
    button.onclick = () => tryKey(button, id === 5);
    return button;
  });
  lock.onclick = find('.ab-chain').onclick = () => {
    if (phase === 'locked') status.textContent = 'Выбери один из двенадцати ключей';
  };
  find('.ab-chain').addEventListener('click', () => {
    if (phase !== 'locked') return;
    iron.animate([{translate:'0'}, {translate:'0 3px'}, {translate:'0 -2px'}, {translate:'0'}], duration(350));
  });

  // Positions are expressed in units of the cover width so resizing keeps the chain attached.
  const canvas = iron.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const branches = [-1, 1].flatMap(side => [-1, 1].map(slope =>
    Array.from({length: 14}, (_, i) => ({
      x: side * (5 + i * 3.57 - Math.max(0, i - 11) * .8),
      y: slope * (i * 2.14 + Math.max(0, i - 11) * .65),
      z: 0, vx: 0, vy: 0, vz: 0, mass: i === 0 ? 5 : 1
    }))
  ));
  const rings = [false, true].map(edge => {
    const sprite = document.createElement('canvas');
    sprite.width = 100;
    sprite.height = 70;
    const pen = sprite.getContext('2d');
    const radius = edge ? 1 : 15;
    pen.beginPath();
    pen.roundRect(19, 35 - radius, 62, radius * 2, 15);
    pen.shadowColor = '#111b1a99';
    pen.shadowBlur = 5;
    pen.shadowOffsetY = 4;
    pen.strokeStyle = '#303434';
    pen.lineWidth = 11;
    pen.stroke();
    pen.shadowColor = 'transparent';
    const silver = pen.createLinearGradient(0, 11, 0, 59);
    ['#464849','#fcffff','#a8a8a6','#49494a','#e9eaeb','#888','#272727'].forEach((color,i)=>silver.addColorStop(i/6,color));
    pen.strokeStyle = silver;
    pen.lineWidth = 9;
    pen.stroke();
    pen.translate(-1,-2);
    pen.lineWidth = 2.6;
    pen.strokeStyle = '#ffffffda';
    pen.stroke();
    return sprite;
  });
  function paintChain() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(600, 600);
    ctx.scale(10, 10);
    for (const chain of branches) {
      for (const parity of [0, 1]) {
        for (let i = parity; i < chain.length; i += 2) {
          const point = chain[i];
          const a = chain[Math.max(0, i - 1)];
          const b = chain[Math.min(chain.length - 1, i + 1)];
          ctx.save();
          ctx.translate(point.x, point.y);
          ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
          // The last links curve around the side of the cover.
          const wrapped = Math.max(0, (i - 10) / 3);
          ctx.scale(1 - Math.min(.68, wrapped * .68), 1 - Math.min(.25, wrapped * .25));
          ctx.drawImage(rings[parity], -5, -3.5, 10, 7);
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }
  canvas.width = 1200;
  canvas.height = 2040;
  paintChain();

  function fall() {
    if (reduced.matches) return Promise.resolve();
    return new Promise(resolve => {
      let previous = performance.now();
      let elapsed = 0;
      function tick(now) {
        const delta = Math.min(0.04, (now - previous) / 1000);
        previous = now;
        elapsed += delta;
        for (const chain of branches) {
          for (const [i, p] of chain.entries()) {
            if (elapsed < i * 0.013) continue;
            const onCover = Math.abs(p.x) < 50 && p.y < 50;
            p.vy += (onCover ? 215 : 330) * delta;
            p.vx += -Math.sign(p.x) * i * delta * 0.4;
            p.vz -= 48 * delta;
            p.z += p.vz * delta;
            if (onCover && p.z < 0) {
              p.z = 0;
              p.vz *= -0.28;
              p.vx *= 0.97;
            }
            p.x += p.vx * delta;
            p.y += p.vy * delta;
            if (onCover && p.y >= 49 && p.vy > 0) {
              p.vy *= 0.88;
              p.vx *= 0.8;
              p.vz = 20;
            }
          }
          // Linked neighbours cannot separate or overlap beyond the play in the rings.
          for (let pass = 0; pass < 5; pass++) {
            for (let i = 1; i < chain.length; i++) {
              const a = chain[i - 1], b = chain[i];
              const dx = b.x - a.x, dy = b.y - a.y;
              const distance = Math.hypot(dx, dy) || 1;
              const factor = (distance - Math.max(3.7, Math.min(4.35, distance))) / distance;
              const weight = b.mass / (a.mass + b.mass);
              a.x += dx * factor * weight;
              a.y += dy * factor * weight;
              b.x -= dx * factor * (1 - weight);
              b.y -= dy * factor * (1 - weight);
            }
          }
        }
        paintChain();
        const center = branches[0][0];
        lock.style.left = 55 + center.x + '%';
        lock.style.top = center.y + '%';
        lock.style.rotate = Math.sin(elapsed * 7) * 14 + 'deg';
        if (branches.flat().every(p => p.y > 145)) resolve();
        else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  async function tryKey(button, correct) {
    if (phase !== 'locked') return;
    phase = 'trying';
    keys.forEach(key => key.disabled = true);
    status.textContent = 'Проверяем ключ…';
    const from = button.getBoundingClientRect();
    const to = lock.getBoundingClientRect();
    const dx = to.x + to.width / 2 - from.x - from.width / 2;
    const dy = to.y + to.height * 0.71 - from.y - from.height / 2;
    const direction = dx > 0 ? 1 : -1;
    const shaft = (132 + Number(button.dataset.key) % 5 * 4) / 160 - 0.5;
    const target = `translate(${dx - direction * from.width * shaft}px,${dy}px) scaleX(${direction})`;
    const key = button.firstElementChild;
    const move = key.animate([
      {transform: 'translateY(0)'},
      {transform: 'translateY(-15px) rotate(-8deg)', offset: .22},
      {transform: target + ' translateX(-15px)', offset: .8},
      {transform: target}
    ], {duration: duration(590), easing: 'ease-in-out', fill: 'forwards'});
    await move.finished;
    const turn = key.animate([
      {transform: target}, {transform: target + ' rotateX(' + (correct ? 72 : 16) + 'deg)'},
      {transform: target + ' rotateX(' + (correct ? 85 : -6) + 'deg)'}
    ], {duration: duration(340), fill: 'forwards'});
    await turn.finished;
    if (!correct) {
      iron.animate([{translate:'0'}, {translate:'4px'}, {translate:'-4px'}, {translate:'0'}], duration(220));
      status.textContent = 'Этот ключ не подошёл. Попробуй другой';
      turn.cancel();
      move.reverse();
      await move.finished;
      move.cancel();
      keys.forEach(key => key.disabled = false);
      button.focus({preventScroll: true});
      phase = 'locked';
      return;
    }
    phase = 'falling';
    lock.disabled = find('.ab-chain').disabled = true;
    lock.classList.add('ab-released');
    status.textContent = 'Замок открыт!';
    await wait(300);
    keys.forEach(key => key.hidden = true);
    book.animate([{translate:'0'}, {translate:'0 -5px'}, {translate:'0'}], duration(460));
    await fall();
    iron.hidden = true;
    open.hidden = false;
    phase = 'ready';
    book.classList.add('ab-ready');
    page(0);
    page(2);
    open.focus({preventScroll: true});
    const playerTop = document.querySelector('.musicbar')?.getBoundingClientRect().top ?? innerHeight;
    const overflow = open.getBoundingClientRect().bottom + 16 - playerTop;
    if (overflow > 0) {
      window.scrollBy({top: overflow, behavior: reduced.matches ? 'instant' : 'smooth'});
    }
  }

  function showPhoto(image) {
    if (phase !== 'open' || document.querySelector('dialog[open]')) return;
    const box = image.getBoundingClientRect();
    enlarged.src = image.src;
    enlarged.alt = image.alt;
    view.showModal();
    const center = enlarged.getBoundingClientRect();
    enlarged.animate([
      {transform: `translate(${box.x + box.width / 2 - center.x - center.width / 2}px,${box.y + box.height / 2 - center.y - center.height / 2}px) scale(${box.width / center.width})`},
      {transform: 'none'}
    ], {duration: duration(360), easing:'ease-out'});
  }
  view.querySelector('button').onclick = () => view.close();
  view.onclick = event => {
    if (event.target === view) view.close();
  };
  view.onclose = () => enlarged.removeAttribute('src');

  const cache = new Map();
  function page(start) {
    if (cache.has(start)) return cache.get(start);
    const side = document.createElement('div');
    cache.set(start, side);
    side.className = 'ab-page';
    const count = Math.min(2, Math.max(0, photos.length - start));
    const images = [];
    const loading = [];
    for (let i = 0; i < count; i++) {
      const frame = document.createElement('button');
      frame.className = 'ab-print';
      frame.disabled = true;
      frame.textContent = 'Фото пока нет';
      side.append(frame);
      if (!photos[start + i]) continue;
      const image = new Image();
      frame.textContent = 'Загружаем фото…';
      image.alt = 'Фотография ' + (start + i + 1);
      image.onload = () => {
        frame.replaceChildren(image);
        frame.disabled = false;
        side.classList.toggle('ab-portrait', images.every(img => img.naturalHeight > img.naturalWidth));
        frame.style.setProperty('--ratio', image.naturalWidth / image.naturalHeight);
      };
      image.onerror = () => {
        frame.textContent = 'Не удалось загрузить фото';
        frame.disabled = true;
      };
      frame.onclick = () => {
        if (!suppressClick) showPhoto(image);
      };
      images.push(image);
      image.src = photos[start + i];
      loading.push(image.decode().catch(() => {}));
    }
    side.ready = Promise.all(loading);
    return side;
  }
  function update() {
    phase = 'open';
    status.textContent = '';
    const first = index * 2 + 1;
    find('.ab-count').textContent = (first === totalPages ? first : first + '–' + (first + 1)) + ' из ' + totalPages;
    controls.hidden = false;
    prev.hidden = next.hidden = false;
    prev.disabled = index === 0;
    next.disabled = index === total - 1;
    for (const start of cache.keys()) if (Math.abs(start / 4 - index) > 1.5) cache.delete(start);
    if (index > 0) { page(index * 4 - 4); page(index * 4 - 2); }
    if (index + 1 < total) { page(index * 4 + 4); page(index * 4 + 6); }
    stacks(index);
  }
  function stacks(position) {
    const fraction = position / Math.max(total - 1, 1);
    leftStack.style.transform = 'scaleY(' + (.1 + fraction * .9) + ')';
    rightStack.style.transform = 'scaleY(' + (1 - fraction * .9) + ')';
  }
  function lighting(angle, direction) {
    const lift = Math.sin(angle * Math.PI);
    shade.style.opacity = .16 + lift * .48;
    shade.style.transform = `translateX(${direction * Math.cos(angle * Math.PI) * 43}%) scaleX(${.08 + lift * .72})`;
    pages.style.setProperty('--crease', .32 + lift * .68);
  }
  function animate(from, to, ms, paint) {
    if (reduced.matches) { paint(to); return Promise.resolve(); }
    return new Promise(resolve => {
      const started = performance.now();
      function tick(now) {
        const elapsed = Math.min(1, Math.max(0, (now - started) / ms));
        const smooth = elapsed * elapsed * (3 - 2 * elapsed);
        paint(from + (to - from) * smooth);
        if (elapsed === 1) resolve();
        else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }
  function coverMotion(progress) {
    book.style.transform = `translateX(${-25 * (1 - progress)}%)`;
    cover.style.transform = `rotateY(${-180 * progress}deg)`;
    lighting(progress, 1);
    cover.style.setProperty('--shine', (progress * 105 - 40) + '%');
    cover.style.setProperty('--glint', Math.sin(Math.PI * progress));
    const laidDown = Math.max(0, -Math.cos(progress * Math.PI));
    leftStack.style.opacity = laidDown;
    leftStack.style.scale = `${laidDown} 1`;
    shade.style.opacity = .16 + .48 * Math.sin(Math.PI * progress) * (1 - laidDown);
    shade.style.clipPath = 'inset(0 0 0 50%)';
    rightStack.style.scale = '1';
    rightStack.style.transform = 'scaleY(' + (.74 * (1 - progress) + progress * (1 - index / Math.max(total - 1, 1) * .9)) + ')';
  }
  open.onclick = async () => {
    if (phase !== 'ready') return;
    phase = 'opening';
    open.hidden = true;
    book.classList.remove('ab-ready');
    const player = document.querySelector('.musicbar.playerbar');
    const playerTop = player?.getBoundingClientRect().top;
    const available = playerTop > 0 ? Math.min(innerHeight, playerTop) : innerHeight;
    const bounds = stage.getBoundingClientRect();
    window.scrollBy({
      top: bounds.top + (bounds.height + 72 - available) / 2,
      behavior: reduced.matches ? 'instant' : 'smooth'
    });
    const left = page(index * 4), right = page(index * 4 + 2);
    await Promise.all([left.ready, right.ready]);
    pages.replaceChildren(right);
    cover.lastElementChild.append(left);
    pages.inert = true;
    coverMotion(0);
    book.classList.add('ab-unfold');
    await animate(0, 1, 1100, coverMotion);
    pages.prepend(left);
    shade.style.clipPath = '';
    shade.style.opacity = '0';
    cover.hidden = true;
    pages.inert = false;
    update();
    (next.disabled ? pages.querySelector('button:not(:disabled)') : next)?.focus({preventScroll:true});
  };

  close.onclick = async () => {
    if (phase !== 'open' || view.open) return;
    phase = 'closing';
    controls.hidden = prev.hidden = next.hidden = true;
    pages.inert = true;
    cover.lastElementChild.append(pages.firstElementChild);
    cover.hidden = false;
    await animate(1, 0, 1100, coverMotion);
    book.classList.remove('ab-unfold');
    open.hidden = false;
    phase = 'ready';
    book.classList.add('ab-ready');
    open.focus({preventScroll:true});
  };
  cover.onclick = () => open.click();

  function startFlip(direction) {
    const destination = index + direction;
    if (phase !== 'open' || destination < 0 || destination >= total || view.open) return null;
    phase = 'turning';
    const left = page(destination * 4);
    const right = page(destination * 4 + 2);
    const leaf = document.createElement('div');
    leaf.className = 'ab-leaf';
    const moving = direction > 0 ? pages.lastChild : pages.firstChild;
    // The right face always faces the reader at 0°, the left at −180°.
    leaf.append(...(direction > 0 ? [moving, left] : [right, moving]));
    const edge = document.createElement('div');
    edge.className = 'ab-edge';
    leaf.prepend(edge);
    leaf.inert = true;
    if (direction > 0) pages.append(right);
    else pages.prepend(left);
    book.append(leaf);
    pages.inert = true;
    function paint(progress) {
      const angle = direction > 0 ? progress : 1 - progress;
      const lift = Math.sin(Math.PI * angle);
      leaf.style.transform = `rotateY(${-180 * angle}deg)`;
      leaf.style.setProperty('--lift', lift);
      edge.style.transform = `rotateY(${-direction * 9 * lift}deg)`;
      lighting(progress, direction);
      stacks(index + direction * progress);
    }
    paint(0);
    return {
      paint,
      async finish(progress, complete) {
        await Promise.all([left.ready, right.ready]);
        const end = complete ? 1 : 0;
        await animate(progress, end, Math.max(160, 760 * Math.abs(end - progress)), paint);
        if (complete) index = destination;
        pages.replaceChildren(page(index * 4), page(index * 4 + 2));
        leaf.remove();
        pages.inert = false;
        update();
        if (document.activeElement === document.body) (direction > 0 ? prev : next).focus({preventScroll:true});
      }
    };
  }
  function flip(direction) { startFlip(direction)?.finish(0, true); }
  let drag;
  let suppressClick = false;
  book.addEventListener('click', event => {
    if (event.target.closest('.ab-print') || suppressClick || phase !== 'open') return;
    const rect = book.getBoundingClientRect();
    flip(event.clientX < rect.x + rect.width / 2 ? -1 : 1);
  });
  book.addEventListener('pointerdown', event => {
    if (phase !== 'open' || !event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: event.timeStamp, progress: 0 };
  });
  book.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    if (!drag.turn) {
      if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(event.clientY - drag.y)) return;
      drag.direction = dx < 0 ? 1 : -1;
      drag.turn = startFlip(drag.direction);
      suppressClick = true;
      if (!drag.turn) return;
      book.setPointerCapture(event.pointerId);
    }
    drag.progress = Math.min(1, Math.max(0, -drag.direction * dx / (book.clientWidth / 2)));
    drag.turn.paint(drag.progress);
  });
  function release(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const current = drag;
    drag = null;
    if (!current.turn) {
      setTimeout(() => { suppressClick = false; }, 0);
      return;
    }
    const speed = -current.direction * (event.clientX - current.x) / Math.max(1, event.timeStamp - current.start);
    current.turn.finish(current.progress, event.type === 'pointerup' && (current.progress > .35 || speed > .45));
    setTimeout(() => { suppressClick = false; }, 0);
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  book.addEventListener('dragstart', event => event.preventDefault());
  prev.onclick = () => flip(-1);
  next.onclick = () => flip(1);
  document.addEventListener('keydown', event => {
    if (phase !== 'open' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
        document.querySelector('dialog[open]') || event.target.closest('input, textarea, select, [contenteditable]')) return;
    const area = stage.getBoundingClientRect();
    if (area.top > innerHeight * .85 || area.bottom < innerHeight * .15) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    flip(event.key === 'ArrowRight' ? 1 : -1);
  });
})();
