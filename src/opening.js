function openHero() {
  const root = document.documentElement;
  if (!root.classList.contains('dm-intro')) return;
  const aperture = document.getElementById('dm-aperture');
  const cover = document.getElementById('dm-mask-cover');
  const art = document.querySelector('.feature-art');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  const animations = [];
  let finished = false;
  let timeout;

  function finish() {
    if (finished) return;
    finished = true;
    root.classList.remove('dm-intro');
    root.dataset.opening = 'complete';
    events.abort();
    clearTimeout(timeout);
    clearTimeout(window.dmIntroGuard);
    for (const animation of animations) animation.cancel();
  }
  window.dmFinishOpening = finish;
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'hashchange', 'pagehide', 'resize']) {
    window.addEventListener(type, finish, {capture: true, passive: true, signal: events.signal});
  }
  reduced.addEventListener('change', event => { if (event.matches) finish(); }, {signal: events.signal});
  if (reduced.matches) { finish(); return; }

  function play(target, keyframes, duration, delay = 0, easing = 'linear') {
    const animation = target.animate(keyframes, {duration, delay, easing, fill: 'both'});
    animation.id = 'dm-opening';
    animations.push(animation);
    return animation;
  }
  function start() {
    if (finished || !root.classList.contains('dm-intro')) { finish(); return; }
    clearTimeout(window.dmIntroGuard);
    root.dataset.opening = 'playing';
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    const picture = art.getBoundingClientRect();
    const scale = Math.min(265, width * .6) / 143;
    const finalScale = Math.max(width, height) / 12;
    const transform = value => 'translate(' + width / 2 + 'px,' + height / 2 + 'px) scale(' + value + ')';
    const ease = 'cubic-bezier(.65,0,.18,1)';
    const total = 2300;
    const reveal = play(aperture, [
      {transform: transform(scale), offset: 0},
      {transform: transform(scale), offset: .21, easing: ease},
      {transform: transform(finalScale), offset: 1}
    ], total);
    play(cover, [
      {opacity: 1, offset: 0},
      {opacity: 1, offset: .53},
      {opacity: 0, offset: 1}
    ], total, 0, 'ease-in-out');
    const x = width / 2 - (picture.left + picture.width / 2);
    const y = height / 2 - (picture.top + picture.height / 2);
    if (picture.width && picture.height) {
      play(art, [
        {transform: 'translate(' + x + 'px,' + y + 'px) scale(.94)'},
        {transform: 'translate(0,0) scale(1)'}
      ], 1540, 520, ease);
    }
    const origin = document.timeline.currentTime;
    for (const animation of animations) animation.startTime = origin;
    reveal.finished.then(finish, () => {});
    timeout = setTimeout(finish, total + 350);
  }
  Promise.race([
    Promise.all([heroDials.loaded, document.fonts.ready]),
    new Promise(resolve => setTimeout(resolve, 450))
  ]).then(() => requestAnimationFrame(() => {
    try { start(); } catch { finish(); }
  }));
}
openHero();
