(() => {
  const welcome = document.querySelector('.welcome-actions .primary');
  const challenge = document.querySelector('#challenge');
  const visible = new Set();
  const observer = new IntersectionObserver(entries => {
    for (const {target, intersectionRatio} of entries) {
      if (intersectionRatio >= .6) visible.add(target);
      else visible.delete(target);
      refresh(target);
    }
  }, { threshold: .6 });

  function refresh(button) {
    const enabled = visible.has(button) && !document.hidden && button.isConnected &&
      !button.disabled && !button.closest('[hidden], [inert], [aria-hidden="true"]');
    button.toggleAttribute('data-invite', enabled);
  }

  observer.observe(welcome);
  observer.observe(document.querySelector('.gift-continue'));
  observer.observe(document.querySelector('.ab-open'));
  new MutationObserver(() => {
    welcome.removeAttribute('data-invite');
    refresh(welcome);
  }).observe(welcome, { childList: true });

  let current;
  function watchChallenge() {
    if (current) {
      observer.unobserve(current);
      visible.delete(current);
    }
    current = challenge.querySelector('button:only-of-type');
    if (current) observer.observe(current);
  }
  watchChallenge();
  new MutationObserver(watchChallenge).observe(challenge, {childList: true});
  document.addEventListener('visibilitychange', () => visible.forEach(refresh));
  window.addEventListener('gift-welcome-closed', () => {
    observer.unobserve(welcome);
    visible.delete(welcome);
    visible.forEach(refresh);
  }, {once:true});
})();
