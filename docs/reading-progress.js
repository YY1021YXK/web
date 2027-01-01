(() => {
  const scroller = document.scrollingElement;
  const bar = document.createElement('div');
  bar.className = 'reading-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.prepend(bar);

  let frame = 0;
  function update() {
    frame = 0;
    const distance = scroller.scrollHeight - scroller.clientHeight;
    const progress = distance > 0
      ? Math.min(1, Math.max(0, scroller.scrollTop / distance))
      : 0;
    bar.hidden = progress === 0;
    bar.style.setProperty('--reading-progress', progress);
  }

  function scheduleUpdate() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  window.addEventListener('scroll', scheduleUpdate, {passive: true});
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('pageshow', scheduleUpdate);
  new ResizeObserver(scheduleUpdate).observe(document.body);
  update();
})();
