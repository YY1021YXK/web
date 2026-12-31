const contents = document.querySelector("aside details");
if (contents && matchMedia("(max-width:800px)").matches) contents.open = false;
const theme = document.querySelector('#theme');
function setTheme(dark) {
  document.documentElement.classList.toggle('dark', dark);
  theme.textContent = dark ? '☀' : '☾';
}
try { setTheme(localStorage.getItem('theme') === 'dark'); } catch { setTheme(false); }
theme.onclick = () => {
  const dark = !document.documentElement.classList.contains('dark');
  setTheme(dark);
  try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch { /* Session only */ }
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
    stroke(pen, path, now);
    frame = requestAnimationFrame(paint);
  }

  const panel = document.querySelector('#trail-panel');
  const auto = panel.querySelector('#trail-auto');
  const colorInput = panel.querySelector('#trail-color');
  const widthInput = panel.querySelector('#trail-width');
  const alpha = panel.querySelector('#trail-alpha');
  const sample = panel.querySelector('canvas').getContext('2d');
  const key = 'shuyun.trail.v1';

  function daylightColor() {
    const hour = new Date().getHours();
    return hour < 5 || hour >= 20 ? '#8d95ff' :
      hour < 8 ? '#ff92aa' : hour < 16 ? '#14b5dd' : '#ff8a41';
  }

  function stroke(context, points, now) {
    const hex = auto.checked ? daylightColor() : colorInput.value;
    const color = hex.slice(1).match(/../g).map(v => parseInt(v,16)).join(',');
    const thickness = widthInput.valueAsNumber / 3.6;
    context.lineCap = 'round';
    // A soft halo surrounds a tapered colored stroke and a fine luminous core.
    for (const [width, opacity, rgb] of [[13,.09,color],[7,.18,color],[3.6,.94,color],[1.25,.98,'255,255,245']]) {
      context.strokeStyle = 'rgb(' + rgb + ')';
      for (let i=1; i<points.length; i++) {
        const a = points[i-1], b = points[i];
        const strength = 1 - (now-b.time)/lifetime;
        context.globalAlpha = opacity * strength ** 1.6;
        context.lineWidth = width * strength * thickness;
        context.beginPath();
        context.moveTo(a.x,a.y);
        context.lineTo(b.x,b.y);
        context.stroke();
      }
    }
  }

  function updateTrail() {
    if (auto.checked) colorInput.value = daylightColor();
    panel.querySelector('#trail-hex').textContent = colorInput.value.toUpperCase();
    panel.querySelector('#width-value').textContent = widthInput.value + ' px';
    panel.querySelector('#alpha-value').textContent = alpha.value + '%';
    layer.style.opacity = sample.canvas.style.opacity = 1 - alpha.valueAsNumber / 100;
    sample.setTransform(2,0,0,2,0,0);
    sample.clearRect(0,0,300,74);
    const curve = Array.from({length:100}, (_,i) => ({
      x:15+i*2.7, y:37+17*Math.sin(i*.097), time:i*lifetime/100
    }));
    stroke(sample,curve,lifetime);
  }

  function restore(values = {}) {
    auto.checked = values?.auto !== false;
    colorInput.value = values?.color || daylightColor();
    widthInput.value = values?.width ?? 3.6;
    alpha.value = values?.alpha ?? 0;
    updateTrail();
  }

  function save() {
    updateTrail();
    try {
      localStorage.setItem(key, JSON.stringify({auto:auto.checked, color:colorInput.value,
        width:widthInput.valueAsNumber, alpha:alpha.valueAsNumber}));
    } catch {
      panel.querySelector('#trail-status').textContent = '仅在当前页面生效';
    }
  }
  try { restore(JSON.parse(localStorage.getItem(key))); } catch { restore(); }
  panel.addEventListener('toggle', updateTrail);
  panel.oninput = event => {
    if (event.target === colorInput) auto.checked = false;
    save();
  };
  panel.querySelector('#trail-reset').onclick = () => { restore(); save(); };

  window.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || event.buttons || motion.matches || alpha.valueAsNumber === 100 || panel.contains(event.target)) return clear();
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
