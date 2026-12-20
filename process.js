/* Our process: tabs that auto-advance. Pauses on hover, on keyboard focus, when the tab is hidden
   and when the section is off-screen; reduced motion turns auto-advance off. */
(() => {
  const section = document.getElementById('process');
  if (!section) return;
  const steps = [...section.querySelectorAll('.step')];
  const imgs = [...section.querySelectorAll('.process-media img')];
  const auto = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DURATION = parseFloat(getComputedStyle(section).getPropertyValue('--step-ms')) || 3400;

  let current = 0;
  let elapsed = 0, last = 0, raf = 0;
  const holds = new Set(); // reasons to pause: hover, focus, hidden, offscreen

  if (!auto) section.classList.add('no-auto');

  /* Photo swap. The incoming photo fades in on top while the outgoing one holds still underneath.
     Reversing mid-fade (back to the photo that is still underneath) fades the top one out instead,
     so nothing ever snaps. Held photos drop away once the newest one has fully landed. */
  let settleTimer = 0;
  function swap(leaving, incoming, idx) {
    clearTimeout(settleTimer);
    const settle = () => {
      if (current !== idx) return;
      imgs.forEach(im => { if (im !== incoming) im.classList.remove('is-leaving', 'is-fading'); });
    };
    if (incoming.classList.contains('is-leaving')) {
      leaving.classList.replace('is-active', 'is-fading'); // stays on top, eases back to 0
      incoming.classList.replace('is-leaving', 'is-active');
      leaving.addEventListener('transitionend', function f(e) {
        if (e.propertyName !== 'opacity') return;
        leaving.removeEventListener('transitionend', f); settle();
      });
    } else {
      leaving.classList.replace('is-active', 'is-leaving');
      incoming.classList.remove('is-fading');
      incoming.classList.add('is-active');
      incoming.addEventListener('transitionend', function f(e) {
        if (e.propertyName !== 'opacity') return;
        incoming.removeEventListener('transitionend', f); settle();
      });
    }
    settleTimer = setTimeout(settle, 2000); // fallback if transitionend never fires
  }

  function go(i, { focus = false } = {}) {
    const next = (i + steps.length) % steps.length;
    if (next !== current) swap(imgs[current], imgs[next], next);
    current = next;
    steps.forEach((s, k) => {
      const on = k === current;
      s.classList.toggle('is-active', on);
      s.classList.toggle('is-done', k < current);
      s.setAttribute('aria-selected', on);
      s.tabIndex = on ? 0 : -1;
      // restart the countdown line
      const bar = s.querySelector('.step-bar');
      bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
    });
    section.querySelector('.process-media').setAttribute('aria-labelledby', steps[current].id);
    elapsed = 0;
    if (focus) steps[current].focus();
  }

  function tick(now) {
    if (!holds.size) {
      elapsed += now - last;
      if (elapsed >= DURATION) go(current + 1);
    }
    last = now;
    raf = requestAnimationFrame(tick);
  }

  const hold = (why, on) => {
    on ? holds.add(why) : holds.delete(why);
    section.classList.toggle('is-paused', holds.size > 0);
  };

  steps.forEach((s, i) => {
    s.addEventListener('click', () => go(i));
    s.addEventListener('keydown', e => {
      const k = e.key;
      if (k === 'ArrowDown' || k === 'ArrowRight') { e.preventDefault(); go(current + 1, { focus: true }); }
      else if (k === 'ArrowUp' || k === 'ArrowLeft') { e.preventDefault(); go(current - 1, { focus: true }); }
      else if (k === 'Home') { e.preventDefault(); go(0, { focus: true }); }
      else if (k === 'End') { e.preventDefault(); go(steps.length - 1, { focus: true }); }
    });
  });

  // Start lazy images early enough that the first swap never shows an empty frame
  const warm = () => imgs.forEach(im => { im.loading = 'eager'; });

  if (auto) {
    const body = section.querySelector('.process-body');
    body.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') hold('hover', true); });
    body.addEventListener('pointerleave', () => hold('hover', false));
    section.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) hold('focus', true); });
    section.addEventListener('focusout', e => { if (!section.contains(e.relatedTarget)) hold('focus', false); });
    document.addEventListener('visibilitychange', () => hold('hidden', document.hidden));
    hold('offscreen', true);
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting) warm();
      hold('offscreen', !en.isIntersecting || en.intersectionRatio < .35);
    }, { threshold: [0, .35], rootMargin: '0px 0px 200px 0px' }).observe(section);
    last = performance.now();
    raf = requestAnimationFrame(tick);
  } else {
    new IntersectionObserver(([en], io) => { if (en.isIntersecting) { warm(); io.disconnect(); } }, { rootMargin: '400px' }).observe(section);
  }

  go(0);
})();
