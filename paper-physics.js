(() => {
  'use strict';
  if (!window.THREE) return;
  const THREE = window.THREE;
  const front = new Image();
  const cracked = new Image();
  front.src = window.giftPaperTextures[0];
  cracked.src = window.giftPaperTextures[1];

  let renderer, scene, camera, geometry, surface, material, frontTexture, crackedTexture, backTexture;
  function initialize() {
    if (renderer) return true;
    if (!front.complete || !front.naturalWidth || !cracked.complete || !cracked.naturalWidth) return false;
    try {
      renderer = new THREE.WebGLRenderer({alpha:true, antialias:true, powerPreference:'high-performance'});
      renderer.setPixelRatio(1);
      renderer.setSize(780, 500, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setClearColor(0x000000,0);
      renderer.domElement.className = 'gift-paper-3d';
      scene = new THREE.Scene();
      camera = new THREE.OrthographicCamera(-.78,.78,.5,-.5,.1,10);
      camera.position.z = 3;
      geometry = new THREE.PlaneGeometry(1.56,1,32,32);
      geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
      frontTexture = new THREE.Texture(front);
      crackedTexture = new THREE.Texture(cracked);
      for (const texture of [frontTexture,crackedTexture]) {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.needsUpdate = true;
        texture.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
      }
      const back = document.createElement('canvas');
      back.width = 780; back.height = 500;
      const ctx = back.getContext('2d');
      const color = ctx.createLinearGradient(0,0,780,500);
      color.addColorStop(0,'#f4dfb1');color.addColorStop(.7,'#e8c88a');color.addColorStop(1,'#ceaa73');
      ctx.fillStyle = color;ctx.fillRect(0,0,780,500);
      backTexture = new THREE.CanvasTexture(back);
      backTexture.colorSpace = THREE.SRGBColorSpace;
      material = new THREE.MeshLambertMaterial({map:frontTexture, side:THREE.DoubleSide, transparent:true});
      surface = new THREE.Mesh(geometry,material);
      scene.add(surface);
      scene.add(new THREE.AmbientLight(0xffffff,1.8));
      const light = new THREE.DirectionalLight(0xfff5e6,.75);
      light.position.set(-2,3,4);
      scene.add(light);
      for (const texture of [frontTexture,crackedTexture,backTexture]) {
        material.map = texture;
        material.needsUpdate = true;
        renderer.render(scene,camera);
      }
      material.map = frontTexture;
      return true;
    } catch (error) {
      renderer?.dispose();
      renderer = null;
      return false;
    }
  }
  const ease = x => {
    x = Math.max(0,Math.min(1,x));
    return x*x*x*(10+x*(-15+6*x));
  };

  // The renderer and immutable textures are reused for each leg of the journey.
  window.createDeformingPaper = (carrier,duration,backFrames) => {
    if (!initialize() || renderer.getContext().isContextLost()) return null;
    const paper = carrier.querySelector('.gift-envelope');
    const reverse = carrier.querySelector('.gift-reverse');
    const canvas = renderer.domElement;
    carrier.insertBefore(canvas,reverse);
    const timeline = canvas.animate([{outlineOffset:'0px'},{outlineOffset:'0px'}],{duration,easing:'linear',fill:'both'});
    const face = carrier.classList.contains('gift-cracked') ? crackedTexture : frontTexture;
    const positions = geometry.attributes.position;
    const original = geometry.userData.rest || (geometry.userData.rest = new Float32Array(positions.array));
    let frame = 0, previousTime = 0, previousX = 0, previousY = 0;
    let velocityX = 0, velocityY = 0, lagX = 0, lagY = 0, started = false;
    function render(now) {
      frame = 0;
      if (timeline.playState === 'paused' || timeline.playState === 'idle') return;
      const t = Math.max(0,Math.min(1,(timeline.currentTime || 0)/duration));
      const blend = ease(t/.035) * (1-ease((t-.90)/.10));
      paper.style.opacity = blend > .999 ? '0' : '1';
      canvas.style.opacity = blend.toFixed(3);
      const dt = Math.min(.05, Math.max(.008, (now - (previousTime || now - 16))/1000));
      previousTime = now;
      const transform = new DOMMatrixReadOnly(getComputedStyle(carrier).transform);
      const x = transform.m41, y = transform.m42;
      if (!started) {previousX=x;previousY=y;started=true;}
      const nextX = Math.max(-5,Math.min(5,(x-previousX)/(dt*600)));
      const nextY = Math.max(-5,Math.min(5,(y-previousY)/(dt*600)));
      previousX=x;previousY=y;
      const follow = 1 - Math.exp(-dt*5);
      const accelerationX = Math.max(-2,Math.min(2,(nextX-velocityX)*.35));
      const accelerationY = Math.max(-2,Math.min(2,(nextY-velocityY)*.35));
      velocityX += (nextX-velocityX)*follow;
      velocityY += (nextY-velocityY)*follow;
      lagX += (accelerationX-lagX)*follow;
      lagY += (accelerationY-lagY)*follow;
      const active = ease(t/.10) * (1-ease((t-.78)/.22));
      const wind = .78 + Math.min(1,Math.hypot(velocityX,velocityY))*.22;
      const phase = t * duration / 1000 * 2.8;
      const arc = active * wind * (.92 + .16*Math.sin(phase*.42));
      for (let i=0;i<positions.count;i++) {
        const j=i*3, px=original[j], py=original[j+1];
        const nx=px/.78, ny=py/.5, edgeX=nx*nx, edgeY=ny*ny;
        const corner=edgeX*edgeY;
        // Broad curvature dominates. Corners follow with a delayed, restrained curl.
        const arch = -.12*(1-ny*ny);
        const lag = -.11*ny*lagY - .10*nx*lagX;
        const twist = .20*nx*ny*Math.sin(phase*.48 - .4);
        const curl = .16*corner*Math.sin(phase*.65 + nx*1.15 + ny*.8);
        const ripple = .035*edgeX*Math.sin(phase - nx*2.0 - ny*1.3);
        // Roll the sheet around a broad arc while preserving its crosswise length.
        const rolledX = arc > .0001 ? .78*Math.sin(nx*arc)/arc : px;
        const rolledDepth = arc > .0001 ? -.78*(1-Math.cos(nx*arc))/arc : 0;
        positions.array[j] = rolledX;
        positions.array[j+2] = rolledDepth + active*wind*(arch+lag+twist+curl+ripple);
        positions.array[j+1] = py + active*(.055*edgeX + .025*corner*Math.sin(phase*.65-nx*.7));
      }
      positions.needsUpdate = true;
      geometry.computeVertexNormals();
      geometry.attributes.normal.needsUpdate = true;
      surface.rotation.y = active*.28*Math.sin(phase*.38);
      surface.rotation.x = active*(.18*Math.sin(phase*.44+.5) - .08*velocityY);
      const back = backFrames && backFrames[Math.min(backFrames.length-1,Math.floor(t*(backFrames.length-1)))].opacity > .5;
      const map = back ? backTexture : face;
      if (material.map !== map) {material.map=map;material.needsUpdate=true;}
      renderer.render(scene,camera);
      if (t < 1) frame = requestAnimationFrame(render);
    }
    // Both surfaces coincide at the first and last frame.
    positions.array.set(original);
    positions.needsUpdate=true;
    geometry.computeVertexNormals();
    surface.rotation.set(0,0,0);
    material.map=face;
    material.needsUpdate=true;
    renderer.render(scene,camera);
    paper.style.opacity='1';
    canvas.style.opacity='0';
    frame=requestAnimationFrame(render);
    return {
      animations:[timeline],
      resume() {
        if (!frame) frame=requestAnimationFrame(render);
      },
      cleanup() {
        cancelAnimationFrame(frame);
        timeline.cancel();
        paper.style.opacity='';
        canvas.style.opacity='';
        canvas.remove();
      }
    };
  };
  const prepare = () => { if (!initialize()) setTimeout(initialize, 300); };
  if ('requestIdleCallback' in window) requestIdleCallback(prepare,{timeout:1800});
  else setTimeout(prepare,300);
})();
