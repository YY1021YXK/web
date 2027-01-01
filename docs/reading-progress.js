(() => {
  const scroller = document.scrollingElement;
  const bar = document.createElement('div');
  bar.className = 'reading-progress';
  bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = `
    <span class="progress-computer">
      <span class="progress-monitor">
        <span class="progress-screen">
          <span class="progress-prompt">&gt;<span class="progress-cursor">_</span></span>
          <span class="progress-check">✓</span>
        </span>
      </span>
    </span>`;
  document.body.prepend(bar);

  let frame = 0;
  let idleTimer;
  let previousScroll = scroller.scrollTop;

  function update() {
    frame = 0;
    const distance = scroller.scrollHeight - scroller.clientHeight;
    const scroll = scroller.scrollTop;
    const progress = distance > 0 ? Math.max(0, scroll / distance) : 0;
    // Browsers can report a fractional scroll position at the bottom.
    const atEnd = progress > 0 && distance - scroll <= 1;
    bar.hidden = progress === 0;
    bar.classList.toggle('is-complete', atEnd);
    bar.style.setProperty('--reading-progress', atEnd ? 1 : progress);

    if (scroll !== previousScroll) {
      bar.style.setProperty('--travel-direction', scroll > previousScroll ? 1 : -1);
      bar.classList.add('is-moving');
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => bar.classList.remove('is-moving'), 150);
      previousScroll = scroll;
    }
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
