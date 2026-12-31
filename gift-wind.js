(() => {
  'use strict';
  const v3 = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
    norm: (a) => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    }
  };

  function rotateAxis(v, axis, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const d = v3.dot(axis, v);
    const cr = v3.cross(axis, v);
    return [
      v[0] * c + cr[0] * s + axis[0] * d * (1 - c),
      v[1] * c + cr[1] * s + axis[1] * d * (1 - c),
      v[2] * c + cr[2] * s + axis[2] * d * (1 - c)
    ];
  }

  function basisToQuat(r, u, f) {
    const m00 = r[0], m01 = u[0], m02 = f[0];
    const m10 = r[1], m11 = u[1], m12 = f[1];
    const m20 = r[2], m21 = u[2], m22 = f[2];
    const tr = m00 + m11 + m22;
    let qx, qy, qz, qw;
    if (tr > 0) {
      const S = Math.sqrt(tr + 1.0) * 2;
      qw = 0.25 * S;
      qx = (m21 - m12) / S;
      qy = (m02 - m20) / S;
      qz = (m10 - m01) / S;
    } else if ((m00 > m11) && (m00 > m22)) {
      const S = Math.sqrt(1.0 + m00 - m11 - m22) * 2;
      qw = (m21 - m12) / S;
      qx = 0.25 * S;
      qy = (m01 + m10) / S;
      qz = (m02 + m20) / S;
    } else if (m11 > m22) {
      const S = Math.sqrt(1.0 + m11 - m00 - m22) * 2;
      qw = (m02 - m20) / S;
      qx = (m01 + m10) / S;
      qy = 0.25 * S;
      qz = (m12 + m21) / S;
    } else {
      const S = Math.sqrt(1.0 + m22 - m00 - m11) * 2;
      qw = (m10 - m01) / S;
      qx = (m02 + m20) / S;
      qy = (m12 + m21) / S;
      qz = 0.25 * S;
    }
    const l = Math.hypot(qx, qy, qz, qw) || 1;
    return [qx / l, qy / l, qz / l, qw / l];
  }

  function slerpQuat(qa, qb, t) {
    let [ax, ay, az, aw] = qa;
    let [bx, by, bz, bw] = qb;
    let dot = ax * bx + ay * by + az * bz + aw * bw;
    if (dot < 0) {
      dot = -dot;
      bx = -bx; by = -by; bz = -bz; bw = -bw;
    }
    if (dot > 0.9995) {
      const rx = ax + t * (bx - ax);
      const ry = ay + t * (by - ay);
      const rz = az + t * (bz - az);
      const rw = aw + t * (bw - aw);
      const l = Math.hypot(rx, ry, rz, rw) || 1;
      return [rx / l, ry / l, rz / l, rw / l];
    }
    const theta0 = Math.acos(dot);
    const theta = theta0 * t;
    const sinTheta = Math.sin(theta);
    const sinTheta0 = Math.sin(theta0);
    const s0 = Math.cos(theta) - dot * sinTheta / sinTheta0;
    const s1 = sinTheta / sinTheta0;
    return [
      s0 * ax + s1 * bx,
      s0 * ay + s1 * by,
      s0 * az + s1 * bz,
      s0 * aw + s1 * bw
    ];
  }

  function quatToBasis(q) {
    const [x, y, z, w] = q;
    const x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2;
    const yy = y * y2, yz = y * z2, zz = z * z2;
    const wx = w * x2, wy = w * y2, wz = w * z2;
    return {
      right:   [1 - (yy + zz), xy + wz, xz - wy],
      up:      [xy - wz, 1 - (xx + zz), yz + wx],
      forward: [xz + wy, yz - wx, 1 - (xx + yy)]
    };
  }

  function smootherstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  // Сверхмягкое сглаживание (C3-непрерывность) с нежным затуханием скорости в конце
  function gentleEase(e0, e1, x) {
    const s = smootherstep(e0, e1, x);
    return 1 - Math.pow(1 - s, 1.55);
  }

  function gaussian(x, mu, sigma) {
    const d = (x - mu) / sigma;
    return Math.exp(-0.5 * d * d);
  }

  function remapProgress(rawT) {
    const t = Math.max(0, Math.min(1, rawT));
    const slow34 = -0.022 * Math.tanh((t - 0.34) / 0.055);
    const boost24 = 0.015 * Math.tanh((t - 0.24) / 0.045);
    const apexSlow = -0.026 * Math.tanh((t - 0.58) / 0.08);
    // Плавное замедление хода с 78% до 100% без резкой остановки
    const base = t <= 0.78
      ? t
      : 0.78 + 0.22 * Math.sin(((t - 0.78) / 0.22) * (Math.PI * 0.5));
    return Math.max(0, Math.min(1, base + slow34 + boost24 + apexSlow + 0.033));
  }

  const BOX_POS = [0, -1.35, -7.2];
  const END_POS = [0, 0.25, 3.1];

  function getTrajectoryPoint(u) {
    const easePos = smootherstep(0.0, 1.0, u);
    let x = BOX_POS[0] + (END_POS[0] - BOX_POS[0]) * easePos;
    let y = BOX_POS[1] + (END_POS[1] - BOX_POS[1]) * easePos;
    let z = BOX_POS[2] + (END_POS[2] - BOX_POS[2]) * easePos;

    // 0%–22%: вертикальный вылет вверх из коробки по направлению движения
    const launchEnv = Math.sin(Math.min(1, u / 0.38) * Math.PI) * smootherstep(0.0, 0.07, u);
    y += 1.85 * launchEnv;
    x -= 0.42 * smootherstep(0.04, 0.34, u) * (1 - smootherstep(0.34, 0.74, u));

    // 35%–82%: косая мёртвая петля со смещением
    const loopWin = Math.pow(Math.sin(smootherstep(0.28, 0.86, u) * Math.PI), 2);
    const loopAngle = smootherstep(0.32, 0.82, u) * Math.PI * 2;
    y += (1 - Math.cos(loopAngle)) * 0.5 * 2.35 * loopWin;
    z -= Math.sin(loopAngle) * 1.45 * loopWin;
    x += Math.sin(loopAngle) * 1.25 * loopWin;

    // 80%–100%: мягкий восходящий S-подъём к уровню глаз зрителя
    y += gaussian(u, 0.85, 0.085) * -0.34;

    return [x, y, z];
  }

  function evaluateEnvelope(rawT, time) {
    const u = (remapProgress(rawT) - initialProgress) / (remapProgress(1) - initialProgress);
    const eps = 0.0025;

    const pos = getTrajectoryPoint(u);
    const pNext = getTrajectoryPoint(Math.min(1, u + eps));
    const pPrev = getTrajectoryPoint(Math.max(0, u - eps));

    const tangent = v3.norm(v3.sub(pNext, pPrev));
    const speed = v3.len(v3.sub(pNext, pPrev)) / (2 * eps);

    // 1. Стартовый базис (0%): ВЕРТИКАЛЬНО, задней стороной к камере (forward = -Z), наклон ~2° влево
    const tilt = -0.035;
    const startRight = [-Math.cos(tilt), -Math.sin(tilt), 0];
    const startUp = [-Math.sin(tilt), Math.cos(tilt), 0];
    const startForward = [0, 0, -1];
    const qStart = basisToQuat(startRight, startUp, startForward);

    // 2. Полётный базис (движение по касательной + бочка + турбулентность + переворот в петле)
    let upRef = [0, 1, 0];
    if (Math.abs(v3.dot(tangent, upRef)) > 0.96) {
      upRef = [0, 0, 1];
    }
    let flightRight = v3.norm(v3.cross(tangent, upRef));
    let flightNormal = v3.norm(v3.cross(flightRight, tangent));

    const barrelRoll = smootherstep(0.12, 0.36, u) * Math.PI * 2;
    const loopTwist = smootherstep(0.36, 0.80, u) * Math.PI * 2;
    const totalRoll = barrelRoll + loopTwist;

    flightRight = rotateAxis(flightRight, tangent, totalRoll);
    flightNormal = rotateAxis(flightNormal, tangent, totalRoll);

    const turbEnv = smootherstep(0.12, 0.20, u) * (1 - smootherstep(0.30, 0.42, u));
    const turbPitch = Math.sin(time * 9.5 + u * 18) * 0.14 * turbEnv;
    const turbYaw = Math.cos(time * 8.2 + u * 15) * 0.16 * turbEnv;

    let fDir = rotateAxis(tangent, flightRight, turbPitch);
    let nDir = rotateAxis(flightNormal, flightRight, turbPitch);
    fDir = rotateAxis(fDir, nDir, turbYaw);
    let rDir = v3.norm(v3.cross(fDir, nDir));
    nDir = v3.norm(v3.cross(rDir, fDir));

    const qFlight = basisToQuat(rDir, fDir, nDir);

    // 3. Финальный базис (100%): строго ГОРИЗОНТАЛЬНО и фронтально перед лицом зрителя
    const qEnd = basisToQuat([0, 1, 0], [-1, 0, 0], [0, 0, 1]);

    // Растянутый, сверхплавный переход в горизонтальное положение (начинается мягко с 66% и дотекает до 100%)
    const wStartToFlight = smootherstep(0.03, 0.21, u);
    const wFlightToEnd = gentleEase(0.66, 1.0, u);

    const q1 = slerpQuat(qStart, qFlight, wStartToFlight);
    let qFinal = slerpQuat(q1, qEnd, wFlightToEnd);

    // Деликатное, едва заметное «дыхание» / затухающее покачивание бумаги при укладке в горизонт (82%–100%)
    const settleEnv = smootherstep(0.80, 0.90, u) * (1 - smootherstep(0.95, 1.0, u));
    if (settleEnv > 0.001) {
      const settleRoll = Math.sin((u - 0.80) * Math.PI * 6) * 0.045 * settleEnv;
      const settlePitch = Math.cos((u - 0.80) * Math.PI * 5) * 0.035 * settleEnv;
      const bTmp = quatToBasis(qFinal);
      const rAdj = rotateAxis(bTmp.right, bTmp.forward, settleRoll);
      const uAdj = rotateAxis(bTmp.up, bTmp.forward, settleRoll);
      const fAdj = rotateAxis(bTmp.forward, rAdj, settlePitch);
      const uFinal = v3.norm(v3.cross(fAdj, rAdj));
      qFinal = basisToQuat(rAdj, uFinal, fAdj);
    }

    const basis = quatToBasis(qFinal);
    const aeroIntensity = wStartToFlight * (1 - smootherstep(0.76, 0.99, u)) * Math.min(1.4, speed * 0.14);

    return { u, pos, basis, aeroIntensity };
  }

  const initialProgress = remapProgress(0);
  const duration = 7400;
  const mix = (a, b, t) => a + (b - a) * t;

  // Use the reference's positions, depth and camera orientation with the two real page anchors.
  function projectFlight(from, to, bounds) {
    const unit = Math.min(bounds.width * .095, bounds.height * .106);
    const near = 6.2 - END_POS[2], far = 6.2 - BOX_POS[2];
    return u => {
      const [x, y, z] = getTrajectoryPoint(u);
      const progress = smootherstep(0, 1, u);
      const depth = (1 / (6.2 - z) - 1 / far) / (1 / near - 1 / far);
      const height = y - mix(BOX_POS[1], END_POS[1], progress);
      // Remove the small residual Gaussian offset at both ends.
      const residual = mix(gaussian(0, .85, .085), gaussian(1, .85, .085), progress) * .34;
      return {
        x: mix(from.x, to.x, depth) + x * unit,
        y: mix(from.y, to.y, progress) - (height + residual) * unit,
        width: mix(from.width, to.width, depth)
      };
    };
  }

  function windRenderer(canvas, bounds, project, rim, start) {
    const samples = Array.from({length: 241}, (_, i) => project(i / 240));
    const radius = Math.max(12, start.width * .80);
    const xs = samples.map(p => p.x), ys = samples.map(p => p.y);
    const left = Math.max(bounds.left, Math.floor(Math.min(...xs) - radius * 1.5));
    const top = Math.max(bounds.top, Math.floor(Math.min(...ys, rim - radius * 2.5) - radius));
    const width = Math.max(1, Math.ceil(Math.max(...xs) + radius * 1.5 - left));
    const height = Math.max(1, Math.ceil(Math.max(...ys, rim) + radius - top));
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    Object.assign(canvas.style, {left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
    // A small CPU-backed surface avoids shader compilation on the first gust.
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    if (!ctx) return () => {};
    ctx.setTransform(ratio, 0, 0, ratio, -left * ratio, -top * ratio);
    ctx.lineCap = 'round';
    const at = u => {
      const index = Math.max(0, Math.min(240, u * 240));
      const a = samples[Math.floor(index)], b = samples[Math.ceil(index)];
      return {x: mix(a.x, b.x, index % 1), y: mix(a.y, b.y, index % 1)};
    };
    return (t, u) => {
      ctx.clearRect(left, top, width, height);
      const time = t * duration / 1000;
      const vortex = smootherstep(0, .05, t) * (1 - smootherstep(.18, .42, t));
      if (vortex > .005) {
        for (let ring = 0; ring < 5; ring++) {
          const h = ring / 4;
          const r = radius * (1 - h * .62);
          ctx.beginPath();
          for (let k = 0; k <= 24; k++) {
            const s = k / 24, a = time * (3.2 + h * 1.5) + ring * 1.1 + s * Math.PI * 1.65;
            const x = start.x + Math.cos(a) * r;
            const y = rim - h * radius * 2.15 - s * radius * .24 + Math.sin(a) * r * .24;
            if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = 'rgba(226,245,255,' + vortex * (.42 - h * .16) + ')';
          ctx.lineWidth = 1.7 - h * .8;
          ctx.stroke();
        }
      }
      const opacity = smootherstep(.035, .15, t) * (1 - smootherstep(.82, .97, t));
      if (opacity < .005) return;
      const low = Math.max(0, u - .15);
      const high = Math.min(1, u + .23 * (1 - smootherstep(.72, .98, t)));
      for (const [phase, turns, width] of [[0, 1.6, 1.8], [2.1, 2.2, 1.5], [4.2, 1.2, 1.1]]) {
        ctx.beginPath();
        let startX, startY, x, y;
        for (let k = 0; k <= 36; k++) {
          const s = k / 36, sample = mix(low, high, s), pos = at(sample);
          const angle = phase + sample * Math.PI * 2 * turns - time * 3.8;
          const r = radius * (.4 + .52 * Math.sin(Math.PI * s)) * (1 - .65 * smootherstep(.8, 1, sample));
          x = pos.x + Math.cos(angle) * r;
          y = pos.y + Math.sin(angle) * r * .55;
          if (k === 0) { ctx.moveTo(x, y); startX = x; startY = y; } else ctx.lineTo(x, y);
        }
        const ink = ctx.createLinearGradient(startX, startY, x + .001, y);
        ink.addColorStop(0, 'rgba(235,249,255,0)');
        ink.addColorStop(.45, 'rgba(235,249,255,' + opacity * .66 + ')');
        ink.addColorStop(1, 'rgba(235,249,255,0)');
        ctx.strokeStyle = ink;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    };
  }

  window.prepareGiftWind = (carrier, boxElement, stage) => {
    const layer = carrier.parentElement;
    const origin = layer.getBoundingClientRect(), box = boxElement.getBoundingClientRect();
    const bounds = stage.getBoundingClientRect(), full = carrier.offsetWidth;
    const rim = box.top + box.height * .32;
    const start = { x: box.left + box.width * .20, y: rim + box.width * .25 + 2, width: box.width * .32 };
    const end = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2, width: full };
    const resting = () => {
      const r = stage.getBoundingClientRect(), o = layer.getBoundingClientRect();
      return 'translate3d(' + (r.left + r.width/2 - o.left) + 'px,' + (r.top + r.height/2 - o.top) + 'px,0)';
    };
    if ((window.siteMotion?.preference || matchMedia('(prefers-reduced-motion: reduce)')).matches) return () => {
      carrier.hidden = false;
      carrier.style.transform = resting();
    };
    const project = projectFlight(start, end, bounds);
    const frames = [];
    const backFrames = [];
    const paperFrames = [];
    const count = 220;
    for (let i = 0; i <= count; i++) {
      const t = i / count, env = evaluateEnvelope(t, t * duration / 1000);
      const {x, y, width} = project(env.u);
      const {right: r, up: a, forward: f} = env.basis;
      backFrames.push({opacity: f[2] < 0 ? 1 : 0, easing: 'steps(1, end)'});
      const flutter = env.aeroIntensity * Math.sin(t * duration * .009 + env.u * 9);
      paperFrames.push({transform: 'perspective(700px) rotateY(' + flutter * 3 + 'deg) skewX(' + flutter * .6 + 'deg)'});
      // Reference paper has a portrait local basis and ends in landscape.
      const axes = [-a[0], a[1], -a[2], 0, -r[0], r[1], -r[2], 0, f[0], -f[1], f[2], 0, 0, 0, 0, 1];
      frames.push({transform: 'translate3d(' + (x-origin.left) + 'px,' + (y-origin.top) + 'px,0) perspective(' +
        width * 2.6 + 'px) matrix3d(' + axes.join(',') + ') scale(' + width/full + ')'});
    }
    const canvas = document.createElement('canvas');
    canvas.className = 'gift-wind';
    canvas.setAttribute('aria-hidden', 'true');
    layer.before(canvas);
    const paint = windRenderer(canvas, bounds, project, rim, start);
    const paperFlight = window.createPaperFlight(carrier, duration, backFrames, paperFrames);
    // Prime the paper and wind layers while the lid clears the rim.
    carrier.style.transform = frames[0].transform;
    carrier.hidden = false;
    const timing = {duration, easing:'linear', fill:'both'};
    const flight = carrier.animate(frames, timing);
    const animations = [flight, ...paperFlight.animations];
    for (const animation of animations) { animation.pause(); animation.currentTime = 0; }
    // Clip in page space so the edge of the box stays horizontal as the paper rotates.
    layer.style.clipPath = 'inset(' + (-origin.top) + 'px ' + (origin.right-bounds.right) +
      'px ' + (origin.bottom-rim) + 'px ' + (-origin.left) + 'px)';
    let frame;
    function draw() {
      const t = Math.min(1, (flight.currentTime || 0) / duration);
      const u = (remapProgress(t) - initialProgress) / (remapProgress(1) - initialProgress);
      if (t > .23 && layer.style.clipPath) layer.style.clipPath = '';
      paint(t, u);
      if (t < .975) frame = requestAnimationFrame(draw); else canvas.hidden = true;
    }
    return async () => {
      for (const animation of animations) animation.play();
      paperFlight.resume?.();
      draw();
      try { await flight.finished; }
      finally {
        cancelAnimationFrame(frame);
        canvas.remove();
        paperFlight.cleanup();
        layer.style.clipPath = '';
        carrier.style.transform = resting();
        for (const animation of animations) animation.cancel();
      }
    };
  };

})();
