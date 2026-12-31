const contents = document.querySelector("aside details");
if (contents && matchMedia("(max-width:800px)").matches) contents.open = false;
const theme = document.querySelector('#theme');
function setTheme(dark) {
  document.documentElement.classList.toggle('dark', dark);
  theme.textContent = dark ? '☀' : '☾';
}
setTheme(localStorage.getItem('theme') === 'dark');
theme.onclick = () => {
  const dark = !document.documentElement.classList.contains('dark');
  setTheme(dark);
  localStorage.setItem('theme', dark ? 'dark' : 'light');
};
const search = document.querySelector('#posts input');
if (search) {
  const buttons = document.querySelectorAll('[data-filter]');
  const posts = document.querySelectorAll('[data-category]');
  function filter() {
    const category = document.querySelector('[aria-pressed=true]').dataset.filter;
    const query = search.value.trim().toLowerCase();
    for (const post of posts) {
      const content = post.textContent + post.querySelector('template').content.textContent;
      post.hidden = (category && post.dataset.category !== category) || !content.toLowerCase().includes(query);
    }
    document.querySelector('#empty').hidden = [...posts].some(post => !post.hidden);
  }
  search.oninput = filter;
  for (const button of buttons) {
    button.onclick = () => {
      for (const item of buttons) item.setAttribute('aria-pressed', item === button);
      filter();
    };
  }
}

if (contents) {
  const links = [...contents.querySelectorAll('a[href^="#"]')];
  const headings = links.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1))));
  let active;
  function highlight() {
    const index = headings.findLastIndex(h => h && h.getBoundingClientRect().top <= 100);
    const next = links[Math.max(0, index)];
    if (!next || next === active) return;
    active?.removeAttribute('aria-current');
    active = next;
    active.setAttribute('aria-current', 'location');
    const aside = contents.parentElement;
    if (aside.scrollHeight > aside.clientHeight) {
      aside.scrollTop += active.getBoundingClientRect().top - aside.getBoundingClientRect().top - aside.clientHeight / 2;
    }
  }
  window.addEventListener('scroll', highlight, {passive:true});
  window.addEventListener('resize', highlight);
  highlight();
}

// Keep the system pointer and paint only the last 780 ms of mouse motion.
(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const lifetime = 780;
  const layer = document.createElement('canvas');
  layer.setAttribute('aria-hidden','true');
  layer.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:10';
  const pen = layer.getContext('2d');
  if (!pen) return;
  const path = [];
  let frame = 0;

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    path.length = 0;
    layer.remove();
  }

  function paint() {
    const now = performance.now();
    while (path.length && now - path[0].time >= lifetime) path.shift();
    if (!path.length) return clear();
    pen.clearRect(0,0,innerWidth,innerHeight);
    const hour = new Date().getHours();
    const color = hour < 5 || hour >= 20 ? '141,149,255' :
      hour < 8 ? '255,146,170' : hour < 16 ? '20,181,221' : '255,138,65';
    pen.lineCap = 'round';
    // A soft halo surrounds a tapered colored stroke and a fine luminous core.
    for (const [width, opacity, rgb] of [[13,.09,color],[7,.18,color],[3.6,.94,color],[1.25,.98,'255,255,245']]) {
      pen.strokeStyle = 'rgb(' + rgb + ')';
      for (let i=1; i<path.length; i++) {
        const a = path[i-1], b = path[i];
        const strength = 1 - (now-b.time)/lifetime;
        pen.globalAlpha = opacity * strength ** 1.6;
        pen.lineWidth = width * strength;
        pen.beginPath();
        pen.moveTo(a.x,a.y);
        pen.lineTo(b.x,b.y);
        pen.stroke();
      }
    }
    frame = requestAnimationFrame(paint);
  }

  window.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || event.buttons || motion.matches) return clear();
    const time = performance.now();
    if (path.length && time - path.at(-1).time > 120) path.length = 0;
    if (!layer.isConnected) {
      const scale = Math.min(devicePixelRatio,2);
      layer.width = innerWidth * scale;
      layer.height = innerHeight * scale;
      pen.setTransform(scale,0,0,scale,0,0);
      document.body.append(layer);
    }
    path.push({x:event.clientX, y:event.clientY, time});
    if (path.length > 160) path.shift();
    if (!frame) frame = requestAnimationFrame(paint);
  }, {passive:true});
  document.documentElement.addEventListener('pointerleave',clear);
  for (const event of ['resize','blur','pointerdown','scroll']) window.addEventListener(event,clear);
  motion.addEventListener('change',clear);
})();
