(() => {
  'use strict';
  const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
  const smooth = (a, b, t) => {
    const x = clamp((t - a) / (b - a), 0, 1);
    return x*x*x*(10 + x*(-15 + 6*x));
  };
  const wave = x => Math.sin(Math.PI*x);
  const mix = (a,b,t) => a+(b-a)*t;

  // A shallow, continuous bend. The center stays stiff while the edges lag.
  window.createPaperFlight = (carrier, duration, backFrames = null, bodyFrames = null) => {
    const mesh3d = window.createDeformingPaper?.(carrier, duration, backFrames);
    if (mesh3d) return mesh3d;
    const paper = carrier.querySelector('.gift-envelope');
    const reverse = carrier.querySelector('.gift-reverse');
    const mesh = document.createElement('div');
    mesh.className = 'gift-paper-mesh';
    const stripCount = 12;
    const animations = [];
    const timing = {duration, easing:'linear', fill:'both'};
    for (let i = 0; i < stripCount; i++) {
      const strip = document.createElement('div');
      strip.className = 'gift-paper-strip';
      strip.style.left = (100 * i / stripCount) + '%';
      strip.style.width = (100 / stripCount + .15) + '%';
      const surface = paper.cloneNode(true);
      surface.style.cssText = 'width:' + (100 * stripCount) + '%;height:100%;left:' + (-100 * i) + '%;right:auto';
      strip.append(surface);
      const x = (i + .5) / stripCount * 2 - 1;
      const frames = Array.from({length: 91}, (_, index) => {
        const t = index / 90;
        const envelope = smooth(.04,.20,t) * (1 - smooth(.72,.98,t));
        const curve = x * x * envelope * (1.05 + .5 * Math.sin(t * 13 - x * .65));
        return {transform: 'translateY(' + curve.toFixed(3) + '%)'};
      });
      animations.push(strip.animate(frames, timing));
      mesh.append(strip);
    }
    carrier.insertBefore(mesh, reverse);
    if (backFrames) animations.push(reverse.animate(backFrames, timing));
    if (bodyFrames) animations.push(mesh.animate(bodyFrames, timing));
    paper.style.visibility = 'hidden';
    return {
      animations,
      cleanup() {
        paper.style.visibility = '';
        mesh.remove();
        animations.forEach(animation => animation.cancel());
      }
    };
  };

  // Return flight from the reading position to the shelf.
  function trajectory(t, from, to, bounds) {
    const u = t < .78 ? t : .78 + .22 * wave((t-.78)/.44);
    const travel = smooth(0, 1, u);
    const dx = to.x - from.x, dy = to.y - from.y;
    const lift = wave(clamp(u/.38, 0, 1)) * smooth(0,.07,u);
    const loop = wave(smooth(.28,.86,u)) ** 2;
    const angle = smooth(.32,.82,u) * Math.PI*2;
    const arc = Math.min(bounds.height*.23, bounds.width*.19);
    const side = Math.sin(angle)*loop;
    const drift = smooth(.04,.34,u)*(1-smooth(.34,.74,u));
    const drop = Math.exp(-(((u-.85)/.085)**2)) * (1-smooth(.87,1,u));
    const swell = wave(u);
    const roll = smooth(.12,.36,u) + smooth(.36,.80,u);
    const x = from.x + dx*travel + arc*(side*.75 - .23*drift);
    const w = mix(from.width,to.width,travel) * (1 - .18*side + .14*swell);
    const approach = smooth(.38,.62,u)*(1-smooth(.62,1,u));
    const y = from.y + dy*travel - arc*(lift + .65*(1-Math.cos(angle))*loop - .17*drop)
      - approach * Math.min(arc*.72, w*.44);
    const tilt = .88*lift + .83*side + .13*Math.sin(17*u)*swell;
    const yaw = .7*swell + .2*side;
    const spin = 2*Math.PI*roll + .16*Math.sin(14*u)*swell;
    return {x, y, w, tilt, yaw, spin, gust: swell*(.62+.34*lift+.32*loop)};
  }

  // One DOM surface is used for the complete flight and its resting pose.
  const restPitch = 14;
  const tilts = new WeakMap();
  function pose(origin, point, pitch, yaw, spin, width) {
    const scale = point.width / width;
    const x = point.x - origin.left, y = point.y - origin.top;
    const perspective = point.width * 1.9;
    return `translate3d(${x}px,${y}px,0) perspective(${perspective}px) rotateZ(${spin}deg) rotateX(${pitch}deg) rotateY(${yaw}deg) scale(${scale})`;
  }

  function center(el) {
    const r = el.getBoundingClientRect();
    return {x:r.left+r.width/2, y:r.top+r.height/2, width:r.width};
  }
  function shelfPoint(mail, pitch = restPitch) {
    const rect = mail.getBoundingClientRect();
    const half = rect.width / 3.12;
    const angle = pitch * Math.PI / 180;
    const depth = half * Math.sin(angle);
    // Keep the projected bottom edge on the wood at every angle.
    const offset = half * Math.cos(angle) / (1 - depth / (rect.width * 1.9));
    return {x: rect.left + rect.width / 2, y: rect.bottom - offset, width: rect.width};
  }
  function currentPitch(carrier) {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(carrier).transform);
    // Remove the vertical translation's contribution to the perspective matrix.
    return Math.atan2(matrix.m23, matrix.m22 - matrix.m42 * matrix.m24) * 180 / Math.PI;
  }
  window.placeEnvelope = (carrier, mail, leaning, animate = false) => {
    const origin = carrier.parentElement.getBoundingClientRect();
    const width = carrier.offsetWidth;
    const pitch = leaning ? 5 : restPitch;
    const at = angle => pose(origin, shelfPoint(mail, angle), angle, 0, 0, width);
    const goal = at(pitch);
    if (carrier.style.transform === goal) return;
    const start = currentPitch(carrier);
    tilts.get(carrier)?.cancel();
    carrier.style.transform = goal;
    if (!animate || (window.siteMotion?.preference || matchMedia('(prefers-reduced-motion: reduce)')).matches) return;
    const frames = Array.from({length: 13}, (_, i) => ({
      transform: at(mix(start, pitch, i / 12))
    }));
    tilts.set(carrier, carrier.animate(frames, {duration: 420, easing: 'ease-in-out'}));
  };

  window.flyEnvelope = (carrier, target, mode, stage) => {
    const landing = mode === 'landing';
    const origin = carrier.parentElement.getBoundingClientRect();
    const bounds = stage.getBoundingClientRect();
    const full = center(stage);
    full.width = carrier.offsetWidth;
    const takeoffPitch = mode === 'retrieve' ? currentPitch(carrier) : restPitch;
    tilts.get(carrier)?.cancel();
    const start = landing ? full : shelfPoint(target, takeoffPitch);
    const end = landing ? shelfPoint(target) : full;
    const duration = landing ? 2450 : 1050;
    const frame = t => {
      const p = trajectory(t,start,end,bounds);
      const approach = landing ? smooth(.77,1,t) : 0;
      const settle = landing ? smooth(.7,1,t) : 0;
      const {x, y, w} = p;
      const radius = w*.59;
      const halfHeight = w*(.33+.26*Math.abs(Math.sin(p.spin)));
      const point = {
        x:mix(clamp(x,radius,bounds.width-radius),end.x,approach),
        y:mix(clamp(y,halfHeight,bounds.height-halfHeight),end.y,approach),
        width:w
      };
      let pitch = -p.tilt*180/Math.PI + restPitch*settle;
      let yaw = -p.yaw*180/Math.PI;
      let spin = p.spin*180/Math.PI;
      let gust = p.gust;
      if (mode === 'retrieve') {
        const u = smooth(0,1,t);
        const arc = wave(u);
        point.x = mix(start.x,end.x,u);
        point.y = mix(start.y,end.y,u)-arc*54;
        point.width = mix(start.width,end.width,u);
        pitch = takeoffPitch*(1-u) - 10*arc;
        yaw = 8*arc;
        spin = -8*arc;
        gust = .5*arc;
      }
      return {
        transform:pose(origin,point,pitch,yaw,spin,full.width),
        wind:'rotateY('+gust*4+'deg) rotateX('+gust*3+'deg)'
      };
    };
    const reduced = (window.siteMotion?.preference || matchMedia('(prefers-reduced-motion: reduce)')).matches;
    const endpoint = frame(1);
    carrier.style.transform = endpoint.transform;
    if (reduced) return Promise.resolve();
    // Precompute the path once. The browser interpolates transforms on the compositor.
    const steps = Math.ceil(duration/16.67);
    const frames = Array.from({length:steps+1}, (_,i)=>frame(i/steps));
    const timing = {duration, easing:'linear'};
    const paperFlight = window.createPaperFlight(carrier, duration);
    const flight = carrier.animate(frames.map(({transform})=>({transform})), timing);
    return flight.finished.finally(() => paperFlight.cleanup());
  };
})();
