(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  const hero = $('#hero');
  const dog = $('#dog');
  const rig = $('#dogRig');
  const title = $('.title');
  const ctas = $$('.cta');
  const heroCtas = $$('.hero .cta');
  const treats = $$('.treat');
  (function split() {
    if (reduce) return;
    const text = title.textContent.trim();
    title.setAttribute('aria-label', text);
    title.textContent = '';
    let i = 0;
    text.split(' ').forEach((w, wi, arr) => {
      const word = document.createElement('span');
      word.className = 'word';
      word.setAttribute('aria-hidden', 'true');
      word.style.setProperty('--wi', wi);
      [...w].forEach(ch => {
        const c = document.createElement('span');
        c.className = 'char';
        c.textContent = ch;
        c.style.setProperty('--i', i++);
        c.style.setProperty('--r', `${rand(-40, 40).toFixed(1)}deg`);
        word.appendChild(c);
      });
      title.appendChild(word);
      if (wi < arr.length - 1) title.appendChild(document.createTextNode(' '));
    });
    // hover hop
    $$('.char', title).forEach(c => {
      c.addEventListener('animationend', e => { if (e.animationName === 'hop') c.classList.remove('hop'); });
      c.addEventListener('pointerenter', () => {
        if (!document.body.classList.contains('settled')) return;
        c.classList.remove('hop'); void c.offsetWidth; c.classList.add('hop');
      });
    });

    const sub = $('.sub');
    let wi = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const s = document.createElement('span');
            s.className = 'w'; s.textContent = part; s.style.setProperty('--i', wi++);
            frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(sub);
  })();

  /* ── Kick-off once the key images are in ── */
  const critical = ['assets/wall.webp', 'assets/dog.webp', 'assets/table.webp'].map(src => new Promise(res => {
    const im = new Image(); im.onload = im.onerror = res; im.src = src;
  }));
  void document.body.offsetHeight; // lay out now so the active faces start loading before fonts.ready is read
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  Promise.race([Promise.all([...critical, fontsReady]), new Promise(r => setTimeout(r, 2500))]).then(() => {
    requestAnimationFrame(() => document.body.classList.add('go'));
    setTimeout(() => document.body.classList.add('settled'), 3100);       // intro done (pup's head-wag ends ~3.0s): hover play unlocks
    setTimeout(() => { introLook = performance.now(); }, 2300);           // pup is up: glance left, right, then at you
  });

  /* ── Pointer state ── */
  const pointer = { x: innerWidth / 2, y: innerHeight * .55, last: -1e9 };
  let introLook = 0;

  const onMove = (x, y) => {
    pointer.x = x; pointer.y = y; pointer.last = performance.now();
  };
  addEventListener('pointermove', e => onMove(e.clientX, e.clientY), { passive: true });
  addEventListener('touchstart', e => { const t = e.touches[0]; if (t) onMove(t.clientX, t.clientY); }, { passive: true });
  document.addEventListener('pointerleave', () => { pointer.last = -1e9; });

  /* ── Excitement: pupils dilate near the treats and the CTAs ── */
  let excited = 0;
  [...treats, ...heroCtas].forEach(el => {
    el.addEventListener('pointerenter', () => { excited++; dog.classList.add('dilate'); });
    el.addEventListener('pointerleave', () => { excited = Math.max(0, excited - 1); if (!excited) dog.classList.remove('dilate'); });
  });

  /* ── Blinking ── */
  const blink = (twice = false) => {
    dog.classList.add('blink');
    setTimeout(() => {
      dog.classList.remove('blink');
      if (twice) setTimeout(() => blink(false), 160);
    }, 120);
  };
  (function schedule() {
    if (reduce) return;
    setTimeout(() => { blink(Math.random() < .25); schedule(); }, rand(2200, 5600));
  })();

  /* ── Look targets when the visitor goes quiet ── */
  const wanderTargets = () => {
    const pts = treats.map(t => { const r = t.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .45 }; });
    const r = rig.getBoundingClientRect();
    pts.push({ x: r.left + r.width / 2, y: r.top + r.height * .46, center: true });       // straight at you
    pts.push({ x: r.left + r.width * 1.4, y: r.top + r.height * .2 });                     // side-eye
    return pts;
  };
  let wander = { idx: 0, next: 0 };

  /* ── Main loop ── */
  const eyes = $$('.eye', rig).map(el => ({ el, iris: $('.iris', el), x: 0, y: 0 }));
  const head = { tilt: 0, lift: 0, sx: 0 };

  function frame() {
    if (reduce) return;
    const now = performance.now();
    const idle = now - pointer.last > 3200;
    let target = { x: pointer.x, y: pointer.y };

    if (introLook && now - introLook < 1500) {
      const r = rig.getBoundingClientRect();
      const k = (now - introLook) / 1500;
      const side = k < .45 ? -1 : k < .9 ? 1 : 0;
      target = { x: r.left + r.width / 2 + side * r.width * 1.2, y: r.top + r.height * .5 };
    } else if (idle) {
      if (now > wander.next) {
        wander.idx = (wander.idx + 1 + Math.floor(Math.random() * 3)) % 5;
        wander.next = now + rand(1300, 2600);
      }
      target = wanderTargets()[wander.idx];
    }

    // eyes
    eyes.forEach(e => {
      const r = e.el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = target.x - cx, dy = target.y - cy;
      const d = Math.hypot(dx, dy) || 1;
      const reach = clamp(d / (r.width * 3.2), 0, 1);
      const max = r.width * .19;
      const tx = dx / d * max * reach, ty = dy / d * max * reach * .9;
      e.x = lerp(e.x, tx, .2); e.y = lerp(e.y, ty, .2);
      e.iris.style.transform = `translate3d(${e.x.toFixed(2)}px,${e.y.toFixed(2)}px,0)`;
    });

    // head: tilt toward the cursor, perk up when it's close
    const rr = rig.getBoundingClientRect();
    const hcx = rr.left + rr.width / 2, hcy = rr.top + rr.height * .45;
    const hdx = target.x - hcx, hdy = target.y - hcy;
    const dist = Math.hypot(hdx, hdy);
    const tTilt = clamp(hdx / innerWidth * 9, -4.5, 4.5);
    const tLift = (1 - clamp(dist / (rr.width * 1.1), 0, 1)) * -4 + (excited ? -3 : 0);
    const tSx = clamp(hdx / innerWidth * 18, -10, 10);
    head.tilt = lerp(head.tilt, tTilt, .07);
    head.lift = lerp(head.lift, tLift, .08);
    head.sx = lerp(head.sx, tSx, .06);
    rig.style.transform = `translate3d(${head.sx.toFixed(2)}px, ${head.lift.toFixed(2)}%, 0) rotate(${head.tilt.toFixed(2)}deg)`;

    requestAnimationFrame(frame);
  }

  /* ── CTA origin fill: the disc grows from where the pointer enters, or the centre for keyboard focus ── */
  ctas.forEach(btn => {
    // Diameter that covers the button from (x, y): twice the distance to the farthest corner
    const setOrigin = (x, y) => {
      const { width: w, height: h } = btn.getBoundingClientRect();
      const d = Math.ceil(2 * Math.max(Math.hypot(x, y), Math.hypot(w - x, y), Math.hypot(x, h - y), Math.hypot(w - x, h - y)));
      btn.style.setProperty('--ox', `${x}px`);
      btn.style.setProperty('--oy', `${y}px`);
      btn.style.setProperty('--od', `${d}px`);
    };
    const fromPointer = e => { const r = btn.getBoundingClientRect(); setOrigin(e.clientX - r.left, e.clientY - r.top); };
    const fill = on => btn.classList.toggle('is-filled', on);
    const release = () => btn.classList.remove('is-pressed');

    btn.addEventListener('pointerenter', e => { if (e.pointerType === 'touch') return; fromPointer(e); fill(true); });
    btn.addEventListener('pointerdown', e => { if (e.button !== 0) return; fromPointer(e); fill(true); btn.classList.add('is-pressed'); });
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', () => { release(); fill(false); });
    // The disc already covers the button, so moving its centre to the exit point is invisible; it then shrinks toward it
    btn.addEventListener('pointerleave', e => { fromPointer(e); fill(false); release(); });
    btn.addEventListener('focus', () => {
      if (!btn.matches(':focus-visible')) return;
      const r = btn.getBoundingClientRect(); setOrigin(r.width / 2, r.height / 2); fill(true);
    });
    btn.addEventListener('blur', () => { fill(false); release(); });
    btn.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.repeat) btn.classList.add('is-pressed'); });
    btn.addEventListener('keyup', e => { if (e.key === 'Enter') release(); });
  });

  /* ── Mobile menu ── */
  const nav = $('#nav'), burger = $('.burger');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (!open) setMega(false);
  };
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));

  /* ── For Business mega menu: click or Enter toggles; on a desktop pointer, hovering opens it too ── */
  const mega = $('.has-mega'), megaBtn = $('.mega-toggle');
  const desktopHover = matchMedia('(hover: hover) and (min-width: 1181px)');
  let closeTimer = 0, hoverOpenedAt = 0;
  function setMega(open) {
    clearTimeout(closeTimer);
    mega.classList.toggle('is-open', open);
    megaBtn.setAttribute('aria-expanded', open);
  }
  // A click just after hover opened the panel means "open", not "close"
  megaBtn.addEventListener('click', () => {
    const open = megaBtn.getAttribute('aria-expanded') === 'true';
    setMega(!open || performance.now() - hoverOpenedAt < 400);
  });
  mega.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'mouse' || !desktopHover.matches) return;
    if (!mega.classList.contains('is-open')) hoverOpenedAt = performance.now();
    setMega(true);
  });
  // A short grace period, so a diagonal move toward the panel doesn't snap it shut
  mega.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse' && desktopHover.matches) closeTimer = setTimeout(() => setMega(false), 160);
  });
  mega.addEventListener('focusout', e => { if (!mega.contains(e.relatedTarget)) setMega(false); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (mega.classList.contains('is-open')) {
      const inside = mega.contains(document.activeElement);
      setMega(false);
      if (inside) megaBtn.focus();
    } else if (nav.classList.contains('open')) { setMenu(false); burger.focus(); }
  });
  document.addEventListener('pointerdown', e => { if (!mega.contains(e.target)) setMega(false); });
  // Following any link in the menu closes the panel and, on small screens, the menu itself
  $('#menu').addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });

  if (!reduce) requestAnimationFrame(frame);
})();
