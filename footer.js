(() => {
  const root = document.documentElement;
  const main = document.querySelector('main');
  const footer = document.querySelector('#footer');
  const marquee = footer && footer.querySelector('.marquee');
  if (!main || !footer) return;

  /* Reveal only while the whole footer fits the viewport: a taller one, stuck to the bottom edge, would hide its own top.
     Sticky keeps the footer's place in the flow, so switching it on or off never moves the page. */
  const fit = () => root.classList.toggle('footer-reveal', footer.offsetHeight <= innerHeight);

  /* The footer is always "in view" while it is stuck under the page, so pause the marquee until main's bottom edge
     has actually lifted past the viewport's bottom and the footer can be seen. */
  let queued = false;
  const idle = () => {
    queued = false;
    if (marquee) marquee.classList.toggle('is-idle', main.getBoundingClientRect().bottom >= innerHeight);
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(idle); } };

  /* A stuck footer counts as on screen, so tabbing into it would not scroll, and focus would land on links still hidden
     under the page. Bring the page to its end first, so the focused link can be seen. */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  footer.addEventListener('focusin', e => {
    if (!root.classList.contains('footer-reveal')) return;
    // after the browser's own focus scroll, which would otherwise cancel this one
    requestAnimationFrame(() => {
      if (e.target.getBoundingClientRect().top >= main.getBoundingClientRect().bottom) return; // already clear of the page
      scrollTo({ top: root.scrollHeight, behavior: reduce.matches ? 'auto' : 'smooth' });
    });
  });

  new ResizeObserver(() => { fit(); queue(); }).observe(footer);
  addEventListener('resize', () => { fit(); queue(); }, { passive: true });
  addEventListener('scroll', queue, { passive: true });
  fit(); idle();
})();
