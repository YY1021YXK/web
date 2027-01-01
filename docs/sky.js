// Decorative sky. All positions follow the viewer's local clock, without geolocation.
(() => {
  const canvas = document.querySelector('.cover canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2;
  const clamp = v => Math.min(1, Math.max(0, v));
  const ease = v => v * v * (3 - 2 * v);
  const mix = (a, b, f) => a + (b - a) * f;
  let seed = 719;
  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }

  // Periodic noise keeps the two drifting cloud banks seamless.
  const field = Float32Array.from({length:65536}, random);
  function noise(x, y, period) {
    const i = Math.floor(x), j = Math.floor(y);
    const u = ease(x-i), v = ease(y-j);
    const a = (i % period) & 255, b = ((i+1) % period) & 255;
    const c = (j & 255)*256, d = ((j+1) & 255)*256;
    return mix(mix(field[c+a],field[c+b],u),mix(field[d+a],field[d+b],u),v);
  }
  // Build a seamless billow field, then shade the sun-facing edges separately.
  function cloudTile(offset, frequency) {
    const w=1280, h=280;
    const tile=document.createElement('canvas');
    tile.width=w;
    tile.height=h;
    const g=tile.getContext('2d');
    const image=g.createImageData(w,h);
    const density=new Float32Array(w*h);
    const octaves=[1,2,4,8,16,32,64].map(f=>[f,Math.pow(f,-.82)]);
    for(let y=0;y<h;y++) {
      for(let x=0;x<w;x++) {
        const u=x/w, v=y/h;
        const warp=noise(u*8,offset+v*4,8)-.5;
        let n=0;
        for(const [f,weight] of octaves) {
          n+=noise(u*frequency*f,offset+(v*frequency*.55+warp*.64)*f,frequency*f)*weight;
        }
        density[y*w+x]=n-1.17-.6*Math.pow(2*v-1,4);
      }
    }
    let lastTint='';
    return function shade(light,shadow) {
      if(lastTint===light+shadow) return tile;
      lastTint=light+shadow;
      for(let i=0;i<density.length;i++) {
        const n=density[i];
        const edge=n-(density[i+w*9]??n);
        const rim=n-(density[i+w*2]??n);
        const t=clamp(.79-n*1.52+edge*1.55+rim*1.6);
        for(let k=0;k<3;k++) image.data[i*4+k]=mix(shadow[k],light[k],t);
        image.data[i*4+3]=255*ease(clamp(n*4+.31))*clamp(Math.sin(Math.PI*Math.floor(i/w)/h)*4);
      }
      g.putImageData(image,0,0);
      return tile;
    };
  }
  const clouds=[cloudTile(18,8),cloudTile(93,24)];
  const reflection=document.createElement('canvas');
  const cover=canvas.parentElement;
  const view={x:0,y:0};
  let aimX=0, aimY=0;
  function center() { aimX=aimY=0; }
  window.addEventListener('pointermove', event=>{
    if (event.pointerType!=='mouse' || reduced.matches) return center();
    const box=cover.getBoundingClientRect();
    if (event.clientY>box.bottom || event.clientY<box.top) return center();
    aimX=1-2*(event.clientX-box.left)/box.width;
    aimY=1-2*(event.clientY-box.top)/box.height;
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',center);
  window.addEventListener('blur',center);
  window.addEventListener('scroll',center,{passive:true});
  const leaves=document.createElement('canvas');
  const shore=document.createElement('canvas');
  function landscape(w,h) {
    if(shore.width===canvas.width && shore.height===canvas.height) return;
    shore.width=canvas.width;
    shore.height=canvas.height;
    let g=shore.getContext('2d');
    g.scale(shore.width/w,shore.height/h);
    seed=344;
    g.fillStyle='#101c24';
    g.strokeStyle='#101c24';
    // Distant tree line and its narrow, broken reflection.
    for(let x=0;x<w;x+=.75) {
      const rise=h*(.01+.046*noise(x/h*5,11,256)+.016*noise(x/h*34,12,256)+random()*.012);
      g.fillRect(x,h*.795-rise,1.5,rise+2);
      g.globalAlpha=.42;
      g.fillRect(x,h*.795,1.5,rise*random()*.44);
      g.globalAlpha=1;
    }
    // A suspension bridge beyond the lakeside path.
    g.save();
    g.translate(w*.22,h*.77);
    const unit=Math.min(h/450,w/700);
    g.scale(unit,unit);
    g.lineWidth=1.6;
    for(const x of [-84,84]) {
      for(const leg of [-6,2]) g.fillRect(x+leg,-84,4,85);
      g.fillRect(x-6,-80,12,6);
    }
    g.fillRect(-186,-20,372,4);
    for (const side of [-1,1]) {
      g.save();
      g.scale(side,1);
      g.fillRect(182,-20,4,29);
      g.beginPath();
      g.moveTo(184,-18);
      g.quadraticCurveTo(226,-18,268,1);
      g.lineWidth=4;
      g.stroke();
      g.fillRect(221,-14,3,22);
      g.restore();
    }
    g.beginPath();
    for(let x=-186;x<=186;x++) {
      const y=Math.abs(x)<=84 ? -35-46*(x/84)**2 : -81+(Math.abs(x)-84)*.63;
      g.lineTo(x,y);
      if(x%9===0) {
        g.lineTo(x,-20);
        g.moveTo(x,y);
      }
    }
    g.stroke();
    g.restore();
    leaves.width=canvas.width;
    leaves.height=canvas.height;
    g=leaves.getContext('2d');
    g.scale(leaves.width/w,leaves.height/h);
    g.fillStyle='#091519';
    g.strokeStyle=g.fillStyle;
    function branch(x,y,a,length,depth) {
      const xx=x+Math.cos(a)*length, yy=y+Math.sin(a)*length;
      g.lineWidth=Math.max(.6,length*.085);
      g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke();
      if(depth) {
        for(const sign of [-1,1]) branch(xx,yy,a+sign*(.21+random()*.54),length*.72,depth-1);
      } else {
        for(let j=0;j<8;j++) {
          const direction=random()*tau, size=h*(.008+random()*.014);
          g.beginPath();
          g.ellipse(xx+Math.cos(direction)*size,yy+Math.sin(direction)*size,size,size*.32,direction,0,tau);
          g.fill();
        }
      }
    }
    for(const side of [-1,1]) {
      for(let j=0;j<6;j++) branch(side===1?w:0,h*(.89+random()*.14),-1.57-side*random()*1.1,
        Math.min(w*.056,h*.097)*(.6+random()*.6),5);
    }
  }
  const stars = Array.from({length:480},()=>[random(),random()*.81,random()**4,random()*tau]);
  // Hour, zenith, mid-sky, horizon.
  const palette = [
    [0,'060f2b','142957','46618b'],
    [5,'101337','303765','96688a'],
    [6,'658bb4','b8c9dc','ffac85'],
    [7,'3373ab','94c2df','ffe1b1'],
    [12,'15569e','4e9ddb','c6e9f0'],
    [16,'225a9c','71a6d4','ffe3bd'],
    [17.5,'366bae','a4b9c7','ffac51'],
    [18.5,'536983','ed9a85','ff8335'],
    [19.5,'121837','343667','916496'],
    [21,'080f2e','192f60','526a96'],
    [24,'060f2b','142957','46618b']
  ];
  function colors(hour) {
    const i = palette.findIndex(row => row[0]>hour);
    const a = palette[i-1], b = palette[i];
    const t = ease((hour-a[0])/(b[0]-a[0]));
    return a.slice(1).map((hex,k)=>{
      const rgb = [0,2,4].map(j=>Math.round(mix(parseInt(hex.slice(j,j+2),16),
        parseInt(b[k+1].slice(j,j+2),16),t)));
      return 'rgb('+rgb.join(',')+')';
    });
  }
  function disc(x,y,r,color) {
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.arc(x,y,r,0,tau);
    ctx.fill();
  }
  // The flock crosses in loose formation, alternating flaps with glides.
  const flock = [[0,0,1],[-25,-12,.81],[-42,9,.9],[-64,-17,.7],[-84,16,.76]];
  function birds(w,h,t,night,px) {
    if (night>=1 || reduced.matches) return;
    const flight=((t+6)%46)/25;
    if (flight>1) return;
    const size=Math.min(1,w/650+.32);
    ctx.save();
    ctx.fillStyle='#142338';
    flock.forEach(([dx,dy,s],i)=>{
      const phase=t+i*1.73;
      const x=flight*(w+160)-24+dx*size+px*12;
      const y=h*(.37-.092*Math.sin(flight*Math.PI))+dy*size+4*Math.sin(phase*.92);
      const beat=Math.sin(phase*12)*clamp(1.4+2*Math.sin(phase*1.6));
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(s*size,s*size);
      ctx.rotate(.1*Math.sin(phase));
      ctx.globalAlpha=(1-night)*.8;
      for(const side of [-1,1]) {
        ctx.save();
        ctx.scale(side,1);
        ctx.beginPath();
        ctx.moveTo(-1,0);
        ctx.quadraticCurveTo(3,-3+beat*3,8,-2+beat*5);
        ctx.quadraticCurveTo(3,-1+beat*3,0,1.6);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    });
    ctx.restore();
  }

  function wavelets(w,depth,lake,t,night) {
    ctx.save();
    ctx.fillStyle=night>.6?'#b8deff':'#fff5da';
    for(let i=0;i<w*.36;i++) {
      const d=((i*.618034)%1)**1.6;
      const phase=i*9.37+t*(1.6+d);
      const x=(i*157.39)%w+Math.sin(phase*.55)*(2+6*d);
      const y=lake+2+d*(depth-5)+Math.sin(phase)*1.1;
      const length=(3+20*d)*(1+.48*Math.cos(phase));
      ctx.globalAlpha=(.10+.23*d)*(1+Math.sin(phase))*.65;
      ctx.beginPath();
      ctx.ellipse(x,y,length,.4+d*.58,0,0,tau);
      ctx.fill();
    }
    ctx.restore();
  }

  function draw() {
    const now = new Date();
    const hour = now.getHours()+now.getMinutes()/60+now.getSeconds()/3600+now.getMilliseconds()/3600000;
    const seconds = reduced.matches ? 0 : hour*3600;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    view.x=reduced.matches ? 0 : mix(view.x,aimX,.22);
    view.y=reduced.matches ? 0 : mix(view.y,aimY,.22);
    const px=view.x*Math.min(1,w/920);
    const py=view.y;
    const scale = Math.min(devicePixelRatio,2);
    if (canvas.width!==Math.round(w*scale) || canvas.height!==Math.round(h*scale)) {
      canvas.width=Math.round(w*scale);
      canvas.height=Math.round(h*scale);
      reflection.width=canvas.width;
      reflection.height=Math.ceil(canvas.height*.32);
    }
    ctx.setTransform(scale,0,0,scale,0,0);
    const [top,mid,horizon] = colors(hour);
    const sky = ctx.createLinearGradient(0,0,0,h*.78);
    sky.addColorStop(0,top);
    sky.addColorStop(.52,mid);
    sky.addColorStop(1,horizon);
    ctx.fillStyle=sky;
    ctx.fillRect(0,0,w,h);
    const night = ease(clamp((Math.abs(hour-12.25)-5.7)/2.15));
    if (night) {
      for (const [x,y,size,phase] of stars.slice(0,Math.ceil(w*.32))) {
        ctx.globalAlpha=night*(.55+.25*Math.sin(seconds*1.3+phase)+size*.2);
        disc(x*w,y*h,.45+size*1.1,'#effaff');
        if (size>.93) {
          ctx.globalAlpha*=.16;
          disc(x*w,y*h,4,'#bbdcff');
        }
      }
    }
    function orb(t, moon) {
      if (t<-.06 || t>1.06) return;
      const x=px*3+w*(moon ? .16+.68*t : .12+.76*t);
      const y=py*2+h*(.77-.57*Math.sin(Math.PI*t));
      const radius=Math.min(h*(moon ? .046:.037),w*.045);
      const glow = ctx.createRadialGradient(x,y,radius,x,y,radius*7);
      glow.addColorStop(0,moon?'#ceeaff77':'#fff9becc');
      glow.addColorStop(.28,moon?'#a7ceff29':'#ffdc7755');
      glow.addColorStop(1,'transparent');
      ctx.globalAlpha=moon ? night : 1;
      disc(x,y,radius*7,glow);
      disc(x,y,radius,moon?'#eff8ff':'#fff6cd');
      if (moon) {
        for (const [dx,dy,r] of [[-.42,-.23,.29],[-.21,.1,.21],[.45,.31,.17],[.2,-.51,.12]]) {
          disc(x+dx*radius,y+dy*radius,r*radius,'#9cbddb38');
        }
      }
    }
    orb((hour-6)/12.5,false);
    orb(((hour+6)%24)/12,true);
    const warm=ease(clamp(1-Math.abs(Math.abs(hour-12.25)-6)/2.45));
    // Quantize only the baked cloud lighting, keeping the sky gradient continuous.
    function tint(day,dusk,dark) {
      return day.map((v,k)=>Math.round(mix(mix(v,dusk[k],warm),dark[k],night)/3)*3);
    }
    for(const [i,shade] of clouds.entries()) {
      const tile=shade(tint([255,255,255],i?[255,141,135]:[255,209,167],[101,127,176]),
        tint([136,166,198],i?[56,54,76]:[107,103,125],[19,29,60]));
      const width=h*(i?3.6:4.2);
      const shift=(seconds/(i?240:360)%1)*width;
      ctx.globalAlpha=(i ? .74:.61)*(1-.66*night);
      const pattern=ctx.createPattern(tile,'repeat-x');
      pattern.setTransform(new DOMMatrix().translate(shift+px*(i?21:8),py*(i?8:3)+h*(i ? .37:-.06))
        .scale(width/tile.width,h*(i ? .405:.8)/tile.height));
      ctx.fillStyle=pattern;
      ctx.fillRect(0,0,w,h*.79);
    }
    birds(w,h,performance.now()/1000,night,px);
    // Mirror the actual sky in moving horizontal strips below the bank.
    ctx.globalAlpha=1;
    const lake=h*.795+py*4;
    landscape(w,h);
    ctx.globalAlpha=.83+.17*night;
    ctx.drawImage(shore,px*13-15,py*4,w+30,h);
    ctx.globalAlpha=1;
    // Lamps get brighter at dusk and share the shoreline's reflection.
    for (const fraction of [.11,.38,.67,.88]) {
      const x=fraction*(w+30)+px*13-15, y=lake-h*.116;
      ctx.strokeStyle='#182530';
      ctx.lineWidth=1.6;
      ctx.beginPath();
      ctx.moveTo(x,lake-3);
      ctx.lineTo(x,y+6);
      ctx.lineTo(x+9,y);
      ctx.stroke();
      const power=clamp((Math.abs(hour-12.25)-4.7)/1.3);
      ctx.globalAlpha=power;
      const lamp=ctx.createRadialGradient(x+9,y,0,x+9,y,13);
      lamp.addColorStop(0,'#ffda79');
      lamp.addColorStop(1,'#ffad3300');
      disc(x+9,y,13,lamp);
      disc(x+9,y,2,'#fffad0');
      ctx.globalAlpha=1;
    }
    const sy=canvas.height/h;
    const base=Math.floor(lake*sy)-reflection.height;
    reflection.getContext('2d').drawImage(canvas,0,-base);
    for(let y=0;y<h-lake;y+=1.5) {
      const ripple=Math.sin(y*4+seconds*1.9)+Math.sin(y*1.3-seconds);
      const dx=ripple*(.65+y*.082)+Math.sin(y*.58-seconds*2.1)*2;
      ctx.drawImage(reflection,0,(lake-4-y*1.32+ripple)*sy-base,canvas.width,2*sy,
        dx-16+px*y*.035,lake+y,w+32,2);
    }
    ctx.fillStyle='#11233855';
    ctx.fillRect(0,lake,w,h-lake);
    wavelets(w,h-lake,lake,seconds,night);
    const margin=Math.min(w*.055,48);
    ctx.drawImage(leaves,view.x*margin-margin,py*15-16,w+2*margin,h+32);
    ctx.globalAlpha=1;
    canvas.classList.add('ready');
  }
  let timer, visible = true;
  function refresh() {
    clearTimeout(timer);
    if (!visible || document.hidden) return;
    draw();
    timer=setTimeout(refresh,reduced.matches ? 30000 : 50);
  }
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    refresh();
  }).observe(canvas);
  new ResizeObserver(refresh).observe(canvas);
  document.addEventListener('visibilitychange',refresh);
  reduced.addEventListener('change',refresh);
  refresh();
})();
