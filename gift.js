(() => {
  'use strict';

  const root = document.querySelector('#gift');
  const reduced = window.siteMotion?.preference || matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const wait = ms => new Promise(resolve => setTimeout(resolve, reduced.matches ? 0 : ms));
  const names = ['Ваня', 'Лиза', 'Мама', 'Папа', 'Тася'];

  function envelope() {
    return '<span class="gift-envelope" aria-hidden="true"><i class="gift-flap"></i>' +
      '<i class="gift-fold"></i><i class="gift-seal"></i></span>';
  }

  root.innerHTML = `
    <div class="gift-copy">
      <div class="gift-shelf">
        <i class="gift-bracket"></i><i class="gift-bracket"></i><i class="gift-board"></i>
        <button class="gift-mail" aria-label="Перечитать письмо" hidden></button>
        <span class="gift-note" role="status"></span>
      </div>
      <h1>Дедушка Мороз <span class="gift-nowrap">наконец-то</span> добрался до тебя в этом году и принёс заслуженный подарок, который ты так ждала, <span>скорее открывай его!</span></h1>
    </div>
    <div class="gift-tree">
      <canvas role="img" aria-label="Новогодняя ёлка с гирляндой и игрушками"></canvas>
      <div class="gift-row">
        ${names.map(name => `
          <button class="gift-box" data-name="${name}" aria-label="Подарок: ${name}">
            <i class="gift-tag">${name}</i>
          </button>`).join('')}
      </div>
      <span class="gift-toast" role="status"></span>
    </div>
    <div class="gift-flight-layer" aria-hidden="true"><div class="gift-carrier" hidden>${envelope()}<i class="gift-reverse"></i></div></div>
    <div class="gift-scene" role="dialog" aria-label="Письмо для Лизы" hidden>
      
      <div class="gift-stage">

        <div class="gift-hammer-shadow" hidden></div>
        <button class="gift-hammer" aria-label="Молот. Двигай стрелками, нажми пробел для замаха" hidden>
          <i class="gift-head"></i><i class="gift-handle"></i>
        </button>
        <div class="gift-instructions" role="status" hidden></div>
        <article class="gift-paper" hidden></article>
        <button class="gift-continue" hidden>Продолжить</button>
      </div>
    </div>`;

  const find = selector => root.querySelector(selector);
  const scene = find('.gift-scene');
  const background = [find('.gift-copy'), find('.gift-tree'), document.querySelector('.winter-canopy')].filter(Boolean);
  const stage = find('.gift-stage');
  const carrier = find('.gift-carrier');
  const seal = carrier.querySelector('.gift-seal');
  const paper = find('.gift-paper');
  for (const line of window.letterParagraphs) {
    const paragraph = document.createElement('p');
    paragraph.textContent = line;
    paper.append(paragraph);
  }
  const next = find('.gift-continue');
  const shelf = find('.gift-shelf');
  const mail = find('.gift-mail');
  const toast = find('.gift-toast');
  const note = find('.gift-note');
  const boxes = [...root.querySelectorAll('.gift-box')];
  const hammer = find('.gift-hammer');
  const shadow = find('.gift-hammer-shadow');
  const instructions = find('.gift-instructions');
  const playerBar = document.querySelector('.musicbar.playerbar');
  function alignStage() {
    if (playerBar) root.style.setProperty('--stage-bottom',
      (document.documentElement.clientHeight - playerBar.getBoundingClientRect().top) + 'px');
  }
  if (playerBar) {
    new ResizeObserver(alignStage).observe(playerBar);
    window.addEventListener('resize', alignStage);
    alignStage();
  }
  let state = 'gifts';
  let toastTimer;
  let noteTimer;
  let restoredSections = false;

  const lisa = boxes[1];
  const lid = document.createElement('div');
  lid.className = 'gift-lid';
  lid.innerHTML = '<i class="gift-profile-edge"></i><i class="gift-profile-bow"></i>';
  const opening = document.createElement('div');
  opening.className = 'gift-opening-rim';
  const boxBody = document.createElement('div');
  boxBody.className = 'gift-open-body';
  const boxArt = new Image();
  boxArt.src = 'assets/decor/lisa-open.png';
  boxArt.decode().catch(() => {});
  for (const part of ['base', 'lid', 'bow', 'face']) {
    const image = new Image();
    image.src = 'assets/decor/lisa-' + part + '.png';
    image.decode().catch(() => {});
  }

  const grain = document.createElement('canvas');
  grain.width = grain.height = 144;
  const texture = grain.getContext('2d');
  const pixels = texture.createImageData(144, 144);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const opacity = Math.random() * 155;
    pixels.data.set([0, 0, 0, opacity], i);
  }
  texture.putImageData(pixels, 0, 0);
  root.style.setProperty('--gift-grain', 'url("' + grain.toDataURL() + '")');

  const mapWidth = 1254, mapHeight = 1254;
  // Outer tips, inner attachment and reach on the reference photo.
  const branches = [
    [534, 267, 606, 201, 76], [719, 269, 651, 200, 73],
    [493, 363, 588, 297, 101], [758, 351, 666, 282, 89],
    [435, 449, 575, 393, 112], [815, 453, 682, 394, 103],
    [414, 558, 544, 487, 103], [831, 555, 714, 497, 112],
    [396, 618, 540, 552, 103], [856, 620, 726, 533, 96],
    [358, 702, 504, 632, 117], [887, 697, 752, 630, 116],
    [331, 801, 474, 737, 123], [912, 799, 779, 717, 112],
    [293, 917, 470, 820, 135], [955, 908, 787, 820, 128],
    [474, 937, 552, 856, 87], [759, 935, 697, 853, 90],
    [539, 681, 596, 603, 67], [697, 629, 649, 559, 70]
  ];
  // Ball centres, radii and horizontal offsets of the suspension eyelets.
  const ornaments = [
    [519, 337, 31, 2], [760, 367, 27, -4], [530, 410, 29], [682, 395, 28, -3],
    [446, 501, 29], [809, 506, 29, -2], [579, 579, 31, -2], [787, 573, 30, 1],
    [443, 638, 29, -2], [793, 646, 29, 2], [351, 728, 30, 5], [417, 746, 30, 3],
    [546, 743, 29, -2], [656, 716, 33], [845, 747, 30, -2], [710, 805, 31, 1],
    [438, 852, 32, -2], [341, 877, 30], [564, 887, 35, -2], [816, 903, 29],
    [895, 920, 30, -3], [274, 962, 30, 2], [401, 986, 31, -1], [664, 961, 30],
    [968, 956, 28, -2]
  ];
  // Existing points of light and the width of their reflected halos.
  const bulbs = [
    [630,157,39], [537,266,28], [632,315,40], [699,330,20], [647,348,29],
    [724,364,22], [721,390,35], [730,407,20], [601,408,29], [555,426,38],
    [486,451,36], [542,447,27], [614,462,25], [764,456,23], [789,470,22],
    [627,484,43], [725,538,25], [608,541,39], [618,567,30], [521,580,32],
    [479,585,37], [629,585,35], [737,620,35], [608,620,37], [659,635,20],
    [655,661,28], [751,687,38], [471,696,35], [584,728,26], [496,745,37],
    [710,761,42], [486,778,32], [642,799,25], [388,805,26], [558,816,35],
    [894,814,34], [404,831,26], [607,839,39], [537,850,38], [710,874,40],
    [758,881,33], [366,887,36], [390,954,26], [827,969,31], [857,975,36],
    [491,1000,42], [624,998,34], [778,1005,42], [368,1019,29], [546,1005,20],
    [735,1042,37], [894,1042,39], [734,1075,32], [705,1121,39]
  ];

  // A single textured mesh keeps neighbouring twigs joined at every vertex.
  // All attachment points are measured on the same reference photograph.
  function treeMesh(width, height, parts) {
    const cols = 112, rows = Math.round(cols * height / width);
    const vertices = new Float32Array((cols + 1) * (rows + 1) * 2);
    const triangles = new Uint16Array(cols * rows * 6);
    const stride = cols + 1;
    let face = 0;
    for (let row = 0; row <= rows; row++) {
      for (let col = 0; col <= cols; col++) {
        const id = row * stride + col;
        const x = col * width / cols, y = row * height / rows;
        vertices[2 * id] = x;
        vertices[2 * id + 1] = y;
        if (row < rows && col < cols) {
          triangles.set([id, id + 1, id + stride, id + stride, id + 1, id + stride + 1], face);
          face += 6;
        }
        for (const part of parts) {
          if (y >= 1020) continue;
          const distance = Math.hypot(x - part.x, y - part.y);
          const weight = clamp((part.radius - distance) / (part.radius - part.core), 0, 1);
          if (!weight) continue;
          const w = weight * weight * (3 - 2 * weight) * clamp((1020 - y) / 60, 0, 1);
          part.vertices.push({ id: 2 * id, x: (x - part.anchorX) * w, y: (y - part.anchorY) * w });
        }
      }
    }
    const deformed = vertices.slice();
    function update() {
      deformed.set(vertices);
      for (const part of parts) {
        const s = Math.sin(part.angle), c = Math.cos(part.angle) - 1;
        for (const { id, x, y } of part.vertices) {
          deformed[id] += c * x - s * y;
          deformed[id + 1] += s * x + c * y;
        }
      }
    }
    return { width, height, cols, rows, vertices, triangles, deformed, update };
  }

  function gpuRenderer(canvas, image, mesh) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: true });
    if (!gl) return null;
    const program = gl.createProgram();
    function shader(type, text) {
      const code = gl.createShader(type);
      gl.shaderSource(code, text);
      gl.compileShader(code);
      gl.attachShader(program, code);
      gl.deleteShader(code);
    }
    shader(gl.VERTEX_SHADER, `
      attribute vec2 origin, point;
      uniform vec2 extent;
      varying vec2 uv;
      void main() {
        uv = origin / extent;
        gl_Position = vec4(point / extent * vec2(2.0,-2.0) + vec2(-1.0,1.0), 0.0, 1.0);
      }`);
    shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      uniform sampler2D photo;
      varying vec2 uv;
      void main() { gl_FragColor = texture2D(photo,uv); }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.uniform2f(gl.getUniformLocation(program, 'extent'), mesh.width, mesh.height);
    function attribute(name, data, usage) {
      const location = gl.getAttribLocation(program, name);
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 0, 0);
      return buffer;
    }
    attribute('origin', mesh.vertices, gl.STATIC_DRAW);
    const points = attribute('point', mesh.deformed, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.triangles, gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    return () => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER, points);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.deformed);
      gl.drawElements(gl.TRIANGLES, mesh.triangles.length, gl.UNSIGNED_SHORT, 0);
    };
  }

  // Software fallback uses the same displacement grid. Sample each destination
  // pixel once, so transparent edges do not accumulate at the cell boundaries.
  function softwareRenderer(canvas, image, mesh) {
    const context = canvas.getContext('2d');
    let source, destination;
    return () => {
      const { width, height } = canvas;
      if (!source || source.width !== width || source.height !== height) {
        context.clearRect(0, 0, width, height);
        context.drawImage(image, 0, 0, width, height);
        source = context.getImageData(0, 0, width, height);
        destination = context.createImageData(width, height);
      }
      const { cols, rows, vertices, deformed } = mesh;
      const input = source.data, output = destination.data;
      output.set(input);
      const stride = 2 * (cols + 1);
      const dx = width / mesh.width, dy = height / mesh.height;
      for (let row = 0; row < rows; row++) {
        const y0 = Math.round(row * height / rows), y1 = Math.round((row + 1) * height / rows);
        for (let col = 0; col < cols; col++) {
          const index = row * stride + 2 * col;
          const x0 = Math.round(col * width / cols), x1 = Math.round((col + 1) * width / cols);
          const a = index, b = index + 2, c = index + stride, d = c + 2;
          const ax = (vertices[a] - deformed[a]) * dx, ay = (vertices[a+1] - deformed[a+1]) * dy;
          const bx = (vertices[b] - deformed[b]) * dx, by = (vertices[b+1] - deformed[b+1]) * dy;
          const cx = (vertices[c] - deformed[c]) * dx, cy = (vertices[c+1] - deformed[c+1]) * dy;
          const ex = (vertices[d] - deformed[d]) * dx, ey = (vertices[d+1] - deformed[d+1]) * dy;
          if (Math.max(Math.abs(ax), Math.abs(ay), Math.abs(bx), Math.abs(by),
            Math.abs(cx), Math.abs(cy), Math.abs(ex), Math.abs(ey)) < .03) continue;
          for (let y = y0; y < y1; y++) {
            const v = (y - y0) / (y1 - y0);
            const leftX = ax + (cx - ax) * v, leftY = ay + (cy - ay) * v;
            const rightX = bx + (ex - bx) * v, rightY = by + (ey - by) * v;
            for (let x = x0; x < x1; x++) {
              const u = (x - x0) / (x1 - x0);
              const sx = clamp(x + leftX + (rightX - leftX) * u, 0, width - 1.001);
              const sy = clamp(y + leftY + (rightY - leftY) * u, 0, height - 1.001);
              const ix = sx | 0, iy = sy | 0, fx = sx - ix, fy = sy - iy;
              const first = 4 * (iy * width + ix), second = first + 4 * width;
              const to = 4 * (y * width + x);
              for (let channel = 0; channel < 4; channel++) {
                const top = input[first + channel] * (1 - fx) + input[first + channel + 4] * fx;
                const bottom = input[second + channel] * (1 - fx) + input[second + channel + 4] * fx;
                output[to + channel] = top * (1 - fy) + bottom * fy;
              }
            }
          }
        }
      }
      context.putImageData(destination, 0, 0);
    };
  }

  function drawTree(canvas, image) {
    const width = mapWidth, height = mapHeight;
    const parts = [];
    function add(x, y, anchorX, anchorY, radius, core, isToy) {
      parts.push({
        x, y, anchorX, anchorY, radius, core, isToy,
        angle: 0, velocity: 0, phase: parts.length * 2.14, vertices: []
      });
    }
    branches.forEach(([x, y, anchorX, anchorY, radius]) => add(x, y, anchorX, anchorY, radius, radius * .2, false));
    ornaments.forEach(([x, y, radius, offset = 0]) => add(x, y, x + offset, y - radius * 1.45, radius * 2.4, radius, true));
    const mesh = treeMesh(width, height, parts);
    const lights = document.createElement('canvas');
    lights.className = 'gift-lights';
    lights.setAttribute('aria-hidden', 'true');
    canvas.after(lights);
    const glow = lights.getContext('2d');
    const halo = document.createElement('canvas');
    halo.width = halo.height = 72;
    const brush = halo.getContext('2d');
    const light = brush.createRadialGradient(36, 36, 0, 36, 36, 36);
    light.addColorStop(0, '#fffef2');
    light.addColorStop(.12, '#fff5bbdb');
    light.addColorStop(.38, '#ffd26e75');
    light.addColorStop(1, '#ffbd4700');
    brush.fillStyle = light;
    brush.fillRect(0, 0, 72, 72);

    let frame = 0, last = 0, visible = false, moving = false, needsPaint = true;
    let pointer = null;
    let renderer = gpuRenderer(canvas, image, mesh);
    let software = false;
    function fallback() {
      if (software) return;
      software = true;
      const replacement = canvas.cloneNode();
      canvas.replaceWith(replacement);
      canvas = replacement;
      renderer = softwareRenderer(canvas, image, mesh);
      resize();
    }
    if (!renderer) fallback();
    canvas.addEventListener('webglcontextlost', fallback, { once: true });
    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, software ? 1 : 1.6);
      canvas.width = lights.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      canvas.height = lights.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      glow.setTransform(lights.width / width, 0, 0, lights.height / height, 0, 0);
      needsPaint = true;
      start();
    }

    function drawLights(time) {
      glow.clearRect(0, 0, width, height);
      for (const [i, [x, y, size]] of bulbs.entries()) {
        const col = Math.round(x * mesh.cols / width), row = Math.round(y * mesh.rows / height);
        const id = 2 * (row * (mesh.cols + 1) + col);
        const dx = mesh.deformed[id] - mesh.vertices[id];
        const dy = mesh.deformed[id + 1] - mesh.vertices[id + 1];
        const frequency = .9 + i % 5 * .18;
        const pulse = Math.cos(i * 1.64 + time * frequency) * .28 + Math.cos(i * .94 + time * .57) * .14;
        glow.globalAlpha = reduced.matches ? .36 : .47 + pulse;
        glow.drawImage(halo, x + dx - size, y + dy - size, size * 2, size * 2);
      }
    }

    function active() {
      return visible && !document.hidden && !document.body.classList.contains('welcome-open') &&
        (needsPaint || state === 'gifts' || state === 'stored');
    }
    function start() {
      if (!frame && active()) frame = requestAnimationFrame(paint);
    }
    function paint(now) {
      frame = 0;
      if (!active()) return;
      const interval = state === 'gifts' || state === 'stored' ? (moving ? 16 : 44) : 120;
      if (!needsPaint && now - last < interval && !reduced.matches) {
        start();
        return;
      }
      const time = now / 1000;
      const dt = Math.min(.05, (now - last) / 1000 || .016);
      last = now;
      moving = false;
      for (const part of parts) {
        if (reduced.matches) {
          part.angle = part.velocity = 0;
          continue;
        }
        const idle = Math.sin(time * .9 + part.phase) * (part.isToy ? .018 : .004);
        const stiffness = part.isToy ? 46 : 65;
        const damping = part.isToy ? 3.5 : 6.2;
        part.velocity += ((idle - part.angle) * stiffness - part.velocity * damping) * dt;
        part.angle = clamp(part.angle + part.velocity * dt, -.16, .16);
        if (Math.abs(part.velocity) > .1) moving = true;
      }
      mesh.update();
      renderer();
      drawLights(time);
      needsPaint = false;
      if (!reduced.matches) start();
    }

    function stir(event) {
      if (reduced.matches || !active()) return;
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) * width / rect.width;
      const y = (event.clientY - rect.top) * height / rect.height;
      const dx = pointer ? x - pointer.x : 0;
      const dy = pointer ? y - pointer.y : 0;
      pointer = { x, y };
      for (const part of parts) {
        const distance = Math.hypot(part.x - x, part.y - y);
        const radius = part.radius * 1.25;
        if (distance > radius) continue;
        const armX = part.x - part.anchorX, armY = part.y - part.anchorY;
        const drive = (dy * armX - dx * armY) / Math.hypot(armX, armY);
        const impulse = event.type === 'pointerdown' ? (x > part.x ? -.66 : .66) : drive * .027;
        part.velocity = clamp(part.velocity + impulse * (1 - distance / radius), -1.6, 1.6);
        moving = true;
      }
    }
    const host = canvas.parentElement;
    host.addEventListener('pointermove', stir);
    host.addEventListener('pointerdown', stir);
    host.addEventListener('pointerleave', () => { pointer = null; });
    host.addEventListener('pointercancel', () => { pointer = null; });
    new ResizeObserver(resize).observe(host);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    }).observe(host);
    window.addEventListener('gift-welcome-closed', start, { once: true });
    root.addEventListener('gift-stored', start);
    document.addEventListener('visibilitychange', start);
    reduced.addEventListener('change', start);
  }

  const tree = new Image();
  tree.onload = () => {
    const prepare = () => drawTree(find('canvas'), tree);
    if (document.body.classList.contains('welcome-open')) {
      window.addEventListener('gift-welcome-closed', prepare, {once:true});
    } else prepare();
  };
  if (!root.hasAttribute('data-preview')) tree.src = window.giftTreeSource;

  function center(element) {
    const rect = element.getBoundingClientRect();
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, width: rect.width };
  }

  async function motion(element, keyframes, duration, easing = 'ease-in-out') {
    if (reduced.matches) return;
    const animation = element.animate(keyframes, { duration, easing, fill: 'forwards' });
    await animation.finished;
    animation.cancel();
  }

  // Interpolate the three movements independently, leaving clearance before rotation.
  const ease = t => {
    t = clamp(t, 0, 1);
    return t < .5 ? 4*t*t*t : 1 - 4*(1-t)**3;
  };
  function animateFlight(duration, render) {
    if (reduced.matches) {
      render(1);
      return Promise.resolve();
    }
    return new Promise(resolve => {
      let start;
      function tick(now) {
        start ??= now;
        const progress = Math.min(1, (now - start) / duration);
        render(progress);
        if (progress < 1) requestAnimationFrame(tick);
        else resolve();
      }
      requestAnimationFrame(tick);
    });
  }

  lisa.append(opening, boxBody, lid);
  async function openLid() {
    await animateFlight(1800, p => {
      const angle = ease(p) * 225;
      lid.style.transform = `rotate(${angle}deg)`;
    });
  }

  function updateShelfPose(animate = false) {
    if (state !== 'stored') return;
    const leaning = mail.matches(':hover') || mail.matches(':focus-visible');
    window.placeEnvelope(carrier, mail, leaning, animate);
  }
  for (const event of ['pointerenter', 'pointerleave', 'focus', 'blur']) {
    mail.addEventListener(event, () => updateShelfPose(true));
  }
  new ResizeObserver(() => updateShelfPose()).observe(shelf);
  window.addEventListener('resize', () => updateShelfPose());

  async function flyEnvelope(mode) {
    carrier.hidden = false;
    await window.flyEnvelope(carrier, mail, mode, stage);
  }

  async function retrieveLetter() {
    showScene();
    const flight = flyEnvelope('retrieve');
    mail.hidden = true;
    await flight;
    carrier.classList.add('gift-cracked');
    await readLetter();
  }

  async function readLetter() {
    state = 'unfolding';
    carrier.classList.add('gift-open');
    await wait(420);
    paper.hidden = false;
    paper.classList.add('gift-unfolding');
    await wait(480);
    carrier.classList.add('gift-sunk');
    await wait(470);
    paper.classList.remove('gift-unfolding');
    next.hidden = false;
    state = 'reading';
    next.focus({ preventScroll: true });
  }

  async function storeLetter() {
    if (state !== 'reading') return;
    state = 'storing';
    next.hidden = true;
    carrier.classList.remove('gift-sunk');
    paper.classList.add('gift-folding');
    await wait(740);
    paper.hidden = true;
    paper.classList.remove('gift-folding');
    carrier.classList.remove('gift-open');
    await wait(540);
    carrier.classList.remove('gift-cracked');

    const shelfTop = shelf.getBoundingClientRect().top;
    if (shelfTop < 0 || shelfTop > innerHeight - 160) {
      window.scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' });
      await wait(460);
    }
    mail.hidden = false;
    await flyEnvelope('landing');
    shelf.classList.add('has-letter');
    scene.hidden = true;
    background.forEach(item => { item.inert = false; });
    document.documentElement.classList.remove('gift-active');
    state = 'stored';
    root.dispatchEvent(new Event('gift-stored'));
    note.textContent = 'Твоё письмо всегда будет здесь';
    noteTimer = setTimeout(() => {
      note.textContent = '';
    }, 3500);
    if (!restoredSections) {
      window.unlockScroll();
      restoredSections = true;
    }
    mail.focus({ preventScroll: true });
    updateShelfPose(true);
  }

  function showScene() {
    alignStage();
    clearTimeout(noteTimer);
    note.textContent = '';
    shelf.classList.remove('has-letter');
    background.forEach(item => { item.inert = true; });
    document.documentElement.classList.add('gift-active');
    scene.hidden = false;

    carrier.classList.remove('gift-sunk');
    scene.tabIndex = -1;
    scene.focus({ preventScroll: true });
  }

  mail.addEventListener('click', async () => {
    if (state !== 'stored') return;
    state = 'returning';
    await retrieveLetter();
  });
  next.addEventListener('click', storeLetter);
  scene.addEventListener('keydown', event => {
    if (event.key === 'Escape' && state === 'reading') {
      event.preventDefault();
      storeLetter();
    }
  });
  document.addEventListener('keydown', event => {
    if (scene.hidden || event.key !== 'Tab' || document.querySelector('dialog[open]')) return;
    const controls = [state === 'reading' ? next : state === 'hammer' ? hammer : scene,
      ...document.querySelectorAll('.playerbar button:not(:disabled), .playerbar input:not(:disabled)')];
    const current = controls.indexOf(document.activeElement);
    const direction = event.shiftKey ? -1 : 1;
    event.preventDefault();
    controls[(current + direction + controls.length) % controls.length].focus({ preventScroll: true });
  });

  async function pickGift(box) {
    if (state !== 'gifts') return;
    clearTimeout(toastTimer);
    if (box.dataset.name !== 'Лиза') {
      toast.textContent = 'Подарок не твой, ты что, не читаешь бирку?';
      toastTimer = setTimeout(() => { toast.textContent = ''; }, 2700);
      motion(box, [
        { rotate: '0deg' }, { rotate: '-6deg' }, { rotate: '5deg' },
        { rotate: '-3deg' }, { rotate: '2deg' }, { rotate: '0deg' }
      ], 450);
      return;
    }
    toast.textContent = '';
    state = 'opening';
    box.classList.add('gift-opening');
    showScene();
    // Measure with the live stage and the envelope at its natural CSS size.
    carrier.hidden = false;
    const launch = window.prepareGiftWind(carrier, box, stage);
    await openLid();
    await launch();
    boxes.forEach(item => { item.disabled = true; });
    state = 'hammer';
    playHammer();
  }
  if (root.hasAttribute('data-preview')) {
    root.style.setProperty('--gift-photo', 'url("' + window.giftTreeSource + '")');
    const toggle = document.querySelector('#toggle-lid');
    let opened = false;
    async function showGift() {
      if (toggle.disabled) return;
      toggle.disabled = true;
      if (opened) {
        lid.style.transform = 'rotate(0deg)';
        lisa.classList.remove('gift-opening');
      } else {
        lisa.classList.add('gift-opening');
        await openLid();
      }
      opened = !opened;
      toggle.textContent = opened ? 'Закрыть коробку' : 'Открыть коробку';
      toggle.disabled = false;
    }
    toggle.onclick = lisa.onclick = showGift;
    showGift();
  } else {
    boxes.forEach(box => box.addEventListener('click', () => pickGift(box)));
  }

  async function breakSeal() {
    state = 'breaking';
    instructions.hidden = true;
    const wax = seal.getBoundingClientRect();
    for (let i = 0; i < 14; i++) {
      const shard = document.createElement('i');
      shard.className = 'gift-shard';
      const angle = Math.PI * i / 7;
      const radius = wax.width * (1.1 + Math.random());
      const dx = Math.cos(angle) * radius;
      const dy = Math.sin(angle) * radius;
      seal.append(shard);
      motion(shard, [
        { transform: 'translate(0,0)' },
        { transform: `translate(${dx * .7}px,${dy}px) rotate(60deg)` },
        { transform: `translate(${dx}px,${dy + 145}px) rotate(200deg)`, opacity: 0 }
      ], 650, 'ease-in').then(() => shard.remove());
    }
    carrier.classList.add('gift-cracked');
    motion(carrier, [
      { rotate: '0deg' }, { rotate: '-3deg' }, { rotate: '2deg' }, { rotate: '0deg' }
    ], 450);
    await motion(hammer, [
      { translate: '0 0' }, { translate: '68px -36px', rotate: '25deg' },
      { translate: '100px 72px', rotate: '42deg', opacity: 0 }
    ], 520, 'ease-out');
    hammer.hidden = shadow.hidden = true;
    await readLetter();
  }

  function playHammer() {
    hammer.hidden = shadow.hidden = instructions.hidden = false;
    instructions.textContent = 'Возьмись за конец рукоятки и ударь по печати. Клавиши: стрелки и пробел.';
    hammer.focus({ preventScroll: true });
    const bounds = () => stage.getBoundingClientRect();
    const getTarget = () => {
      const target = center(seal);
      const rect = bounds();
      return { x: target.x - rect.x, y: target.y - rect.y, radius: target.width / 2 };
    };
    let width, height, length, floor, leftEdge, rightEdge, x, y;
    let angle = Math.PI, rotation = 0, vx = 0, vy = 0;
    let grabbed = false, shot = false, frame = 0, last = 0;
    let previous = null;
    let resting = true;
    const handle = hammer.querySelector('.gift-handle');
    function measureFloor() {
      const rect = bounds();
      const bar = playerBar.getBoundingClientRect();
      width = hammer.offsetWidth;
      height = hammer.offsetHeight;
      length = height * .875;
      floor = bar.top - rect.top;
      leftEdge = bar.left - rect.left + width * .6;
      rightEdge = bar.right - rect.left - width * .6;
    }
    // The pivot is the end of the handle. Project both edges of the metal head.
    function lowestEdge() {
      const sine = Math.abs(Math.sin(angle)), cosine = Math.cos(angle);
      return Math.max(width * .11 * sine,
        width * .5 * sine + Math.max(-height * cosine, -height * .75 * cosine));
    }
    function standOnPlayer() {
      angle = Math.PI;
      x = clamp(getTarget().x + width * 3, leftEdge, rightEdge);
      y = floor - lowestEdge();
      rotation = vx = vy = 0;
    }
    const head = () => ({
      x: x + length * Math.sin(angle),
      y: y - length * Math.cos(angle)
    });

    // Check the rotated metal head, not the handle. Swept contact also
    // catches a fast stroke between two successive mouse samples.
    function hits(before, dt) {
      const point = head();
      const hit = getTarget();
      const dx = point.x - before.x;
      const dy = point.y - before.y;
      const speed = Math.hypot(dx, dy) / dt;
      if (speed < 125 || state !== 'hammer') return false;
      const steps = Math.ceil(Math.hypot(dx, dy) / 10);
      const halfWidth = hammer.offsetWidth * .46;
      const halfHeight = hammer.offsetHeight * .12;
      for (let i = 1; i <= steps; i++) {
        const rx = before.x + dx * i / steps - hit.x;
        const ry = before.y + dy * i / steps - hit.y;
        const localX = rx * Math.cos(angle) + ry * Math.sin(angle);
        const localY = ry * Math.cos(angle) - rx * Math.sin(angle);
        const distance = Math.hypot(Math.max(0, Math.abs(localX) - halfWidth),
          Math.max(0, Math.abs(localY) - halfHeight));
        if (distance < hit.radius * .8) {
          cancelAnimationFrame(frame);
          breakSeal();
          return true;
        }
      }
      return false;
    }

    const draw = () => {
      hammer.style.transform = `translate(${x - width / 2}px, ${y - height}px) rotate(${angle}rad)`;
      const point = head();
      shadow.style.left = clamp(point.x, leftEdge, rightEdge) + 'px';
      shadow.style.top = floor - 2 + 'px';
      shadow.style.opacity = clamp(.82 - (floor - point.y) / 500, .14, .62);
    };

    function tick(time) {
      if (state !== 'hammer') return;
      const dt = clamp((time - last) / 1000, .004, .024);
      last = time;
      const rect = bounds();
      const before = head();
      if (!grabbed) {
        vy += 1250 * dt;
        x += vx * dt;
        y += vy * dt;
        vx *= Math.exp(-dt * 3.8);
        rotation += (Math.sin(angle) * 10 - rotation * 2.7) * dt;
        if (y > floor) {
          y = floor;
          vy = -vy * .29;
          vx *= .82;
          rotation *= .9;
        }
      } else if (!shot) {
        rotation += (Math.sin(angle) * 5 - rotation * 1.45) * dt;
      }
      angle += rotation * dt;
      const after = head();
      const contact = y + lowestEdge();
      if (contact > floor) {
        y -= contact - floor;
        rotation *= -.32;
        vy = -Math.abs(vy) * .29;
      }
      const edge = hammer.offsetWidth * .48;
      if (x < edge || x > rect.width - edge) {
        x = clamp(x, edge, rect.width - edge);
        vx *= -.28;
      }
      if (after.x < edge || after.x > rect.width - edge) {
        x += clamp(after.x, edge, rect.width - edge) - after.x;
        rotation *= -.34;
        vx *= -.24;
      }
      if (y < 20) {
        y = 20;
        vy = Math.abs(vy) * .2;
      }
      draw();
      if (hits(before, dt)) return;
      if (!grabbed && contact >= floor - 1 && Math.abs(vy) < 12 && Math.abs(vx) < 12 && Math.abs(rotation) < .1) {
        resting = true;
        return;
      }
      frame = requestAnimationFrame(tick);
    }
    function start() {
      if (resting) {
        resting = false;
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    function release(event) {
      if (!grabbed || shot) return;
      grabbed = false;
      if (hammer.hasPointerCapture(event.pointerId)) hammer.releasePointerCapture(event.pointerId);
      hammer.classList.remove('gift-grabbed');
      previous = null;
      start();
    }
    handle.addEventListener('pointerdown', event => {
      if (state !== 'hammer' || event.button !== 0 || shot) return;
      event.preventDefault();
      hammer.focus({ preventScroll: true });
      hammer.setPointerCapture(event.pointerId);
      grabbed = true;
      hammer.classList.add('gift-grabbed');
      previous = { x: event.clientX, y: event.clientY, time: event.timeStamp };
      vx = vy = 0;
      start();
    });
    hammer.addEventListener('pointermove', event => {
      if (!grabbed || !previous || state !== 'hammer') return;
      const dx = event.clientX - previous.x;
      const dy = event.clientY - previous.y;
      const dt = Math.max(10, event.timeStamp - previous.time) / 1000;
      previous = { x: event.clientX, y: event.clientY, time: event.timeStamp };
      const oldHead = head();
      x += dx;
      y = Math.min(y + dy, floor - lowestEdge());
      vx = clamp(dx / dt, -1500, 1500);
      vy = clamp(dy / dt, -1500, 1500);
      const tangent = dx * Math.cos(angle) + dy * Math.sin(angle);
      rotation = clamp(rotation - tangent * .048, -22, 22);
      if (hits(oldHead, dt)) return;
      draw();
    });
    hammer.addEventListener('pointerup', release);
    hammer.addEventListener('pointercancel', release);
    hammer.addEventListener('lostpointercapture', release);
    hammer.addEventListener('keydown', event => {
      if (state !== 'hammer') return;
      if (event.key === ' ' || event.key === 'Enter') event.preventDefault();
      if (shot || grabbed) return;
      const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (arrows[event.key]) {
        event.preventDefault();
        const [dx, dy] = arrows[event.key];
        x = clamp(x + dx * 18, 18, bounds().width - 18);
        y = clamp(y + dy * 18, 18, floor - lowestEdge());
        draw();
      }
      if (event.key === ' ' || event.key === 'Enter') {
        if (event.repeat) return;
        shot = grabbed = true;
        angle = .42;
        rotation = -10;
        start();
        setTimeout(() => {
          shot = grabbed = false;
          if (state === 'hammer') {
            cancelAnimationFrame(frame);
            resting = true;
            standOnPlayer();
            draw();
          }
        }, 250);
      }
    });
    function resizeHammer() {
      if (state !== 'hammer') { floorObserver.disconnect(); return; }
      const view = stage.getBoundingClientRect();
      const layer = carrier.parentElement.getBoundingClientRect();
      carrier.style.transform = `translate3d(${view.left + view.width/2 - layer.left}px,${view.top + view.height/2 - layer.top}px,0)`;
      measureFloor();
      if (resting) standOnPlayer();
      else y = Math.min(y, floor - lowestEdge());
      draw();
    }
    const floorObserver = new ResizeObserver(resizeHammer);
    floorObserver.observe(stage);
    floorObserver.observe(playerBar);
    measureFloor();
    standOnPlayer();
    draw();
  }
})();



