// Snow and New Year lights. Loaded only when somebody presses the snowflake in the menu.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, SVG = 'http://www.w3.org/2000/svg';
const rnd = (a, b) => a + Math.random() * (b - a), look = document.querySelector('.look1');

/* ---------- lights: a wire in soft waves, warm bulbs and the red hearts of the logo ---------- */
const HEART = 'M0 42C-30 18-50 0-50-22C-50-40-37-48-25-48C-12-48-4-40 0-29C4-40 12-48 25-48C37-48 50-40 50-22C50 0 30 18 0 42Z';
const svg = (cls, w, h, body) => `<svg class="${cls}" xmlns="${SVG}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
function wire(w, span, sag, k, id) { // k: size of a bulb
  const n = Math.max(2, Math.round(w / span)), s = w / n, h = Math.ceil(sag + 24 * k), glow = ['', '', '']; let d = 'M0 1', bulbs = '', i = 0;
  for (let a = 0; a < n; a++) {
    d += `Q${((a + .5) * s).toFixed(1)} ${2 * sag} ${((a + 1) * s).toFixed(1)} 1`;
    for (const t of [.14, .38, .62, .86]) {
      const x = (a + t) * s, y = 1 + 4 * t * (1 - t) * (sag - .5), heart = i % 5 === 2, turn = ((t - .5) * -22).toFixed(1);
      const at = `transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn}) scale(${k})"`;
      bulbs += `<g ${at}><path d="M-1.6-.5h3.2V4h-3.2z" fill="#3d4a3c"/>${heart ? `<path d="${HEART}" transform="translate(0 10) scale(.13)" fill="#c4182b"/>` : '<path d="M0 3.4C3.4 5 4 8.4 2.9 11 2.1 13 .9 14.4 0 15-.9 14.4-2.1 13-2.9 11-4 8.4-3.4 5 0 3.4Z" fill="#f4b942" stroke="#d99a22" stroke-width=".5"/>'}</g>`;
      glow[i++ % 3] += `<g ${at}><circle cy="9.5" r="13" fill="url(#${id}${heart ? 'r' : 'g'})"/>${heart ? '' : '<ellipse cy="9" rx="1.7" ry="3.2" fill="#fff6d8"/>'}</g>`;
    }
  }
  const grad = (n, c) => `<radialGradient id="${id}${n}"><stop offset="0" stop-color="${c}" stop-opacity=".62"/><stop offset=".45" stop-color="${c}" stop-opacity=".2"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  return svg('', w, h, `<defs>${grad('g', '#ffb62e')}${grad('r', '#ff3b4e')}</defs><path d="${d}" fill="none" stroke="#3d4a3c" stroke-width="1.3"/>${bulbs}`) + glow.map((g, j) => svg(`gl g${j}`, w, h, g)).join('');
}
let lamps = [], watch = null;
function hang() {
  const top = document.createElement('div'); top.className = 'lamps top'; document.body.append(top); lamps = [top];
  for (const bar of document.querySelectorAll('.bar')) { const l = document.createElement('span'); l.className = 'lamps'; bar.append(l); lamps.push(l); }
  lamps.forEach((l) => { l.ariaHidden = true; });
  watch = new ResizeObserver((all) => all.forEach(({ target: l }) => { // drawn again when a page opens or the width changes
    const w = l.clientWidth; if (!w || w === l.w) return; l.w = w; const i = lamps.indexOf(l), big = innerWidth > 2200 && innerHeight > 1100 ? 1.5 : 1;
    l.innerHTML = i ? wire(w, 128 * big, 11 * big, .74 * big, `w${i}`) : wire(w, (w < 700 ? 130 : 210) * big, (w < 700 ? 13 : 19) * big, big, 'w0');
  }));
  lamps.forEach((l) => watch.observe(l));
}

/* ---------- snow: pale blue, so it shows on a white page. Every flake is a small picture that the graphics chip moves ---------- */
let sky = null, W = 0, H = 0, flakes = [], raf = 0, last = 0, seen = 0, slow = 0, most = 130;
const ARM = [[[-17, 8]], [[-12, 6], [-20, 7]]].map((v) => [0, 60, 120, 180, 240, 300].map((t) => `<path transform="rotate(${t})" d="M0 0V-28${v.map(([y, l]) => `M${-l} ${y - l * .8}L0 ${y}L${l} ${y - l * .8}`).join('')}"/>`).join(''));
const place = (f, y) => { f.x = rnd(-20, W + 20); f.y = y; f.vx = 0; f.vy = f.fall; return f; };
function make() {
  const z = Math.random() ** 1.6, crystal = Math.random() < .34, big = Math.min(1.7, Math.max(1, W / 1900)), r = (crystal ? 4.5 + z * 6 : 2.2 + z * 4) * big, el = document.createElement('i'); // z: how near the flake is
  if (crystal) el.innerHTML = `<svg xmlns="${SVG}" viewBox="-32 -32 64 64">${ARM[Math.random() * 2 | 0]}</svg>`; else el.className = 'dot';
  el.style.cssText = `width:${(r * 2).toFixed(1)}px;height:${(r * 2).toFixed(1)}px;margin:${(-r).toFixed(1)}px;opacity:${(.5 + z * .45).toFixed(2)};transform:translate(0,-40px)`; sky.append(el);
  return { el, z, crystal, fall: (34 + z * 52) * big, p: rnd(0, 6.3), w: rnd(.5, 1.1), sway: rnd(8, 24), turn: rnd(-.7, .7), rot: rnd(0, 6.3) };
}
function fit() {
  if (!sky) return; const w = sky.clientWidth, h = sky.clientHeight; if (!w || w === W && h === H) return; const first = !W; W = w; H = h;
  const n = Math.round(Math.min(most, Math.max(26, w * h / 8800)) * (still ? .6 : 1)); trim(n);
  while (flakes.length < n) flakes.push(place(make(), first && !still ? rnd(-H * .7, -20) : rnd(0, H)));
  if (still) paint(0);
}
function trim(n) { flakes.splice(n).forEach((f) => f.el.remove()); }
function paint(dt) {
  const y = scrollY, slip = Math.max(-60, Math.min(60, y - seen)), k = Math.min(1, dt * 1.7); seen = y;
  for (const f of flakes) {
    f.p += f.w * dt; f.vx += (Math.cos(f.p) * f.sway - f.vx) * k; f.vy += (f.fall - f.vy) * k; f.x += f.vx * dt; f.y += f.vy * dt - slip * (.12 + f.z * .3); // near flakes pass by faster when you scroll
    if (f.y > H + 14) place(f, -14); else if (f.y < -H) place(f, H); if (f.crystal) f.rot += f.turn * dt;
    if (f.y > -20 || !f.hid) f.el.style.transform = `translate3d(${f.x.toFixed(1)}px,${f.y.toFixed(1)}px,0)${f.crystal ? ` rotate(${f.rot.toFixed(2)}rad)` : ''}`; f.hid = f.y <= -20;
  }
}
function step(now) {
  const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now;
  slow = Math.max(0, slow + (dt > .024 ? 1 : -.25)); if (slow > 8 && flakes.length > 16) { slow = 0; most = Math.ceil(flakes.length * .7); trim(most); } // a slow phone gets fewer flakes
  if (!look?.open) paint(dt); raf = requestAnimationFrame(step);
}
let gone = 0;
function clear() { clearTimeout(gone); cancelAnimationFrame(raf); raf = last = W = H = 0; removeEventListener('resize', fit); sky?.remove(); sky = null; flakes = []; }

export function start(from) { // from: the button, the first flakes fly out of it
  clear(); sky = document.createElement('div'); sky.className = 'snow'; sky.ariaHidden = true; document.body.append(sky); seen = scrollY; fit(); addEventListener('resize', fit);
  if (!still) {
    if (from) { const r = from.getBoundingClientRect(); flakes.slice(0, 16).forEach((f, i) => { const a = i / 16 * 6.28; f.x = r.left + r.width / 2; f.y = r.top + r.height / 2; f.vx = Math.cos(a) * rnd(90, 260); f.vy = Math.sin(a) * rnd(60, 220); }); }
    raf = requestAnimationFrame(step);
  }
  if (!lamps.length) hang(); requestAnimationFrame(() => document.body.classList.add('winter'));
}
let off = 0;
export function stop() {
  document.body.classList.remove('winter'); gone = setTimeout(clear, still ? 0 : 800);
  watch?.disconnect(); const old = lamps; lamps = []; clearTimeout(off); off = setTimeout(() => old.forEach((l) => l.remove()), still ? 0 : 700);
}
