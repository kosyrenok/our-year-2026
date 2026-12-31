(() => {
  'use strict';
  const rails = [...document.querySelectorAll('.lights')];
  const control = document.querySelector('.garland-control');
  const toggle = control.querySelector('.garland-toggle');
  const panel = control.querySelector('.garland-panel');
  const select = control.querySelector('#garland-mode');
  const modes = new Set(['color', 'warm', 'twinkle', 'off']);
  const key = 'gift-garland-mode-v1';
  let mode = 'color';
  try { const saved = localStorage.getItem(key); if (modes.has(saved)) mode = saved; } catch (_) {}
  function apply() {
    document.documentElement.dataset.garland = mode;
    select.value = mode;
    toggle.classList.toggle('is-off', mode === 'off');
  }
  function populate() {
    const count = Math.max(8, Math.ceil(window.innerHeight / 52) + 1);
    for (const rail of rails) {
      const fragment = document.createDocumentFragment();
      for (let i = 0; i < count; i++) {
        const bulb = document.createElement('i');
        bulb.className = 'bulb';
        bulb.style.setProperty('--h', String([5, 40, 140, 200, 280][i % 5]));
        bulb.style.setProperty('--d', `${-(i % 7) * 0.55}s`);
        fragment.append(bulb);
      }
      rail.replaceChildren(fragment);
    }
  }
  function close() { panel.hidden = true; toggle.setAttribute('aria-expanded', 'false'); }
  toggle.addEventListener('click', () => {
    const opening = panel.hidden;
    panel.hidden = !opening;
    toggle.setAttribute('aria-expanded', String(opening));
    if (opening) select.focus();
  });
  select.addEventListener('change', () => {
    if (!modes.has(select.value)) return;
    mode = select.value;
    apply();
    try { localStorage.setItem(key, mode); } catch (_) {}
  });
  document.addEventListener('pointerdown', event => { if (!control.contains(event.target)) close(); });
  control.addEventListener('keydown', event => {
    if (event.key === 'Escape') { close(); toggle.focus(); }
  });
  let resizeTimer;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(populate, 150); });
  populate();
  apply();
})();
