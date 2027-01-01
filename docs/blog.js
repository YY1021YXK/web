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
  const empty = document.querySelector('#empty');
  function filter() {
    const category = document.querySelector('[data-filter][aria-pressed=true]').dataset.filter;
    const query = search.value.trim().toLowerCase();
    for (const post of posts) {
      const content = post.textContent + post.querySelector('template').content.textContent;
      post.hidden = (category && post.dataset.category !== category) || !content.toLowerCase().includes(query);
    }
    empty.hidden = [...posts].some(post => !post.hidden);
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
  const particles = [];
  let distance = 0;

  // Emit by distance so different mouse polling rates give the same density.
  function scatter(a, b) {
    const dx = b.x-a.x, dy = b.y-a.y;
    const length = Math.hypot(dx,dy);
    if (!length) return;
    const spacing = 9;
    for (let d=spacing-distance; d<=length; d+=spacing) {
      const angle = Math.random()*Math.PI*2;
      const speed = 18 + Math.random()*52;
      particles.push({
        x:a.x+dx*d/length, y:a.y+dy*d/length, born:b.time,
        vx:Math.cos(angle)*speed, vy:Math.sin(angle)*speed-8,
        life:650+Math.random()*480, size:1+Math.random()*1.6,
        flare:Math.random()<.22, phase:angle
      });
    }
    distance = (distance+length)%spacing;
    if (particles.length>96) particles.splice(0,particles.length-96);
  }

  function sparkle(context,x,y,r,opacity,flare,hex) {
    context.fillStyle = hex;
    context.globalAlpha = opacity*.18;
    context.beginPath();
    context.arc(x,y,r*2.4,0,Math.PI*2);
    context.fill();
    context.globalAlpha = opacity;
    context.beginPath();
    context.arc(x,y,r,0,Math.PI*2);
    context.fill();
    context.fillStyle = '#fffdf4';
    context.beginPath();
    if (flare) {
      context.moveTo(x,y-3*r);
      context.quadraticCurveTo(x,y,x+2*r,y);
      context.quadraticCurveTo(x,y,x,y+3*r);
      context.quadraticCurveTo(x,y,x-2*r,y);
      context.quadraticCurveTo(x,y,x,y-3*r);
    } else context.arc(x,y,r*.54,0,Math.PI*2);
    context.fill();
  }

  function drawDust(now) {
    const hex = auto.checked ? daylightColor() : colorInput.value;
    for (let i=particles.length-1; i>=0; i--) {
      const p = particles[i];
      const age = now-p.born;
      if (age>=p.life) {
        particles.splice(i,1);
        continue;
      }
      const t = age/1000, remaining = 1-age/p.life;
      const twinkle = .78+.22*Math.sin(t*13+p.phase);
      sparkle(pen,p.x+p.vx*t,p.y+p.vy*t+66*t*t,
        p.size*Math.sqrt(remaining)*twinkle,Math.min(1,remaining*1.65)*twinkle,p.flare,hex);
    }
  }
  let frame = 0;

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    path.length = particles.length = distance = 0;
    layer.remove();
  }

  function paint() {
    const now = performance.now();
    while (path.length && now - path[0].time >= lifetime) path.shift();
    if (!path.length && !particles.length) return clear();
    pen.clearRect(0,0,innerWidth,innerHeight);
    drawDust(now);
    stroke(pen, path, now);
    frame = requestAnimationFrame(paint);
  }

  const panel = document.querySelector('#trail-panel');
  const dust = panel.querySelector("#trail-dust");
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
    if (dust.checked) {
      for (let i=14; i<98; i+=4) {
        const {x,y} = curve[i];
        sparkle(sample,x,y+14*Math.cos(i*1.7),1+i/120,i/100,i%16===2,colorInput.value);
      }
    } else particles.length = 0;
  }

  function restore(values = {}) {
    dust.checked = values?.dust !== false;
    auto.checked = values?.auto !== false;
    colorInput.value = values?.color || daylightColor();
    widthInput.value = values?.width ?? 3.6;
    alpha.value = values?.alpha ?? 0;
    updateTrail();
  }

  function save() {
    updateTrail();
    try {
      localStorage.setItem(key, JSON.stringify({dust:dust.checked, auto:auto.checked, color:colorInput.value,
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
    const point = {x:event.clientX, y:event.clientY, time};
    if (dust.checked && path.length) scatter(path.at(-1),point);
    path.push(point);
    if (path.length > 160) path.shift();
    if (!frame) frame = requestAnimationFrame(paint);
  }, {passive:true});
  document.documentElement.addEventListener('pointerleave',clear);
  for (const event of ['resize','blur','pointerdown','scroll']) window.addEventListener(event,clear);
  motion.addEventListener('change',clear);
})();

const siteClock = document.querySelector('#site-clock');
if (siteClock) {
  const pad = value => String(value).padStart(2, '0');
  let timer;
  function tick() {
    clearTimeout(timer);
    if (document.hidden) return;
    const now = new Date();
    const day = [now.getFullYear(), pad(now.getMonth()+1), pad(now.getDate())].join('-');
    const time = [now.getHours(), now.getMinutes(), now.getSeconds()].map(pad).join(':');
    siteClock.dateTime = day + 'T' + time;
    siteClock.textContent = day + '  星期' + '日一二三四五六'[now.getDay()] + '    ' + time;
    siteClock.hidden = false;
    timer = setTimeout(tick, 1000 - now.getMilliseconds());
  }
  document.addEventListener('visibilitychange', tick);
  tick();
}

const motto = document.querySelector('#motto');
if (motto && motto.animate) {
  const lines = [motto.textContent, '慢慢走，便是。', '尽兴而行，尽力而为。', '山高路远，来日方长。'];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  let timer;
  function rotateMotto() {
    clearTimeout(timer);
    for (const effect of motto.getAnimations()) effect.cancel();
    if (reducedMotion.matches) {
      index = 0;
      motto.textContent = lines[0];
      return;
    }
    if (document.hidden) return;
    timer = setTimeout(() => {
      const fade = motto.animate([{opacity:1}, {opacity:0}], 400);
      fade.onfinish = () => {
        index = (index + 1) % lines.length;
        motto.textContent = lines[index];
        const count = lines[index].length;
        const reveal = motto.animate([{clipPath:'inset(0 100% 0 0)'}, {clipPath:'inset(0)'}],
          {duration:count*155, easing:'steps(' + count + ', end)'});
        reveal.onfinish = rotateMotto;
      };
    }, 3600);
  }
  reducedMotion.addEventListener('change', rotateMotto);
  document.addEventListener('visibilitychange', rotateMotto);
  rotateMotto();
}
