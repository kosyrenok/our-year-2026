(() => {
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = false;
  const listeners = new Set();
  const notify = () => listeners.forEach(listener => listener({matches: preference.matches}));
  const preference = {
    get matches() { return system.matches && !enabled; },
    addEventListener(type, listener) { if (type === 'change') listeners.add(listener); },
    removeEventListener(type, listener) { if (type === 'change') listeners.delete(listener); }
  };
  system.addEventListener('change', notify);
  window.siteMotion = {
    system,
    preference,
    setFullMotion(value) {
      enabled = Boolean(value);
      document.documentElement.classList.toggle('motion-full', enabled);
      notify();
    }
  };
})();
