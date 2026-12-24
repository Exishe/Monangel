const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (a, b, v) => Math.min(b, Math.max(a, v));
const lenis = !still && matchMedia('(hover: hover) and (pointer: fine)').matches ? new Lenis({ autoRaf: true, lerp: .13 }) : null; // a mouse wheel glides; touch screens already do
const jump = (y) => lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo({ top: y, behavior: 'instant' });
const ride = (y) => still ? jump(y) : lenis ? lenis.scrollTo(y, { duration: 1.1, easing: (t) => 1 - (1 - t) ** 4 }) : scrollTo({ top: y, behavior: 'smooth' });
let W = innerWidth; const resized = []; // a phone's address bar sliding away is not a new screen size
addEventListener('resize', () => { if (innerWidth === W && matchMedia('(pointer: coarse)').matches) return; W = innerWidth; resized.forEach((f) => f()); });

/* ---------- the clothing rail: pieces hang on hangers, swing, push each other and turn to face you ---------- */
const FAR = -50, GAP = 6; // FAR: how far a piece turns away on a crowded rail; GAP in garment units, a picture is 200 units wide
const foot = (a) => 184 * Math.cos(a * Math.PI / 180);
function face(fr, a, drape = 0) { fr.style.transform = `perspective(4200px) rotateY(${a.toFixed(2)}deg) skewX(${drape.toFixed(2)}deg)`; }
class Rail {
  constructor(el) {
    this.el = el; this.stage = $('.stage', el); this.cap = $('.cap p', el);
    this.p = $$('.pc', el).map((b, i) => { b.tabIndex = i ? -1 : 0; return { b, sw: $('.sw', b), fr: $('.fr', b), tg: $('.tg', b), h: +b.style.getPropertyValue('--h'), x: 0, tx: 0, v: 0, a: FAR, ta: FAR, va: 0, s: 0, vs: 0, t: 0, vt: 0 }; });
    this.dots = document.createElement('div'); this.dots.className = 'dots'; this.dots.ariaHidden = true; this.dots.innerHTML = '<i></i>'.repeat(this.p.length); $('.cap', el).after(this.dots);
    this.on = null; this.drag = -1; this.free = 0; this.raf = 0; this.auto = !still; this.shown = 0; this.g = null;
    const st = this.stage;
    st.addEventListener('pointerdown', (e) => this.down(e)); st.addEventListener('pointermove', (e) => this.move(e));
    st.addEventListener('pointerup', (e) => this.up(e)); st.addEventListener('pointercancel', (e) => this.up(e, true));
    st.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !this.g && !this.slim) this.pick(null); });
    st.addEventListener('dragstart', (e) => e.preventDefault());
    st.addEventListener('keydown', (e) => {
      const to = { ArrowRight: (this.on ?? -1) + 1, ArrowLeft: (this.on ?? 1) - 1, Home: 0, End: this.p.length - 1 }[e.key];
      if (to === undefined) return; e.preventDefault(); this.auto = false; const i = clamp(0, this.p.length - 1, to); this.pick(i); this.p[i].b.focus({ preventScroll: true });
    });
    this.p.forEach((p, i) => {
      p.b.addEventListener('click', (e) => { if (e.detail === 0) { this.auto = false; this.pick(i); show(this, i); } });
      p.b.addEventListener('focus', () => { if (!this.g && p.b.matches(':focus-visible')) { this.auto = false; this.pick(i); } });
    });
    st.addEventListener('click', () => { const i = this.hit; this.hit = -1; if (i >= 0) show(this, i); });
    $$('.st', el).forEach((b) => b.addEventListener('click', () => { this.auto = false; const n = this.p.length; this.pick(((this.on ?? (+b.dataset.d < 0 ? 0 : -1)) + +b.dataset.d + n) % n); }));
    new ResizeObserver(() => this.fit()).observe(st);
    new IntersectionObserver(([o]) => { this.seen = o.isIntersecting; if (o.isIntersecting) this.wake(); }, { threshold: .45 }).observe(st);
    new IntersectionObserver(([o]) => { this.near = o.isIntersecting; el.classList.toggle('live', this.near); if (this.near) this.kick(); }, { rootMargin: '30% 0px' }).observe(st);
  }
  fit() {
    const st = this.stage; st.style.height = ''; const w = st.clientWidth, H = st.clientHeight; if (!w) return;
    const tall = Math.max(...this.p.map((p) => p.h)), n = this.p.length, room = (r) => (w - 24) / ((n - 1) * (foot(r) + GAP) + foot(0) + GAP), u = (H - 14) / tall;
    this.r = room(-24) >= u * .86 ? -24 : FAR; // enough room: they hang nearly face on
    this.slim = room(FAR) < u * (w < 700 ? .98 : .55); this.u = this.slim ? Math.min(u, w * (w < 600 ? .86 : .5) / 200) : Math.min(u, room(this.r)); this.w = w; st.style.height = `${tall * this.u + 14}px`;
    this.el.style.setProperty('--u', this.u + 'px'); this.el.classList.toggle('slim', this.slim); if (this.on === null) this.on = this.slim ? 0 : this.p.length >> 1;
    this.aim(); if (!this.set) { this.set = true; for (const p of this.p) { p.x = p.tx; p.a = p.ta; } } this.p.forEach((p, i) => this.paint(i)); this.say(); this.kick();
  }
  slide(away) { // the whole row glides in along the rail from the right, and back out
    if (still || this.away === away) return; this.away = away; this.soft = performance.now() + 1500; if (!away && this.u) this.p.forEach((p, i) => { p.x = Math.max(p.x, p.tx + this.w * 1.05 + i * 90); p.v = Math.min(p.v, 0); }); if (!this.u) return; this.aim(); this.kick();
  }
  aim(shift = 0) {
    const f = this.p.map((p, i) => ((foot(i === this.on ? 0 : this.r)) + GAP) * this.u), n = f.length;
    if (this.slim) { const c = this.on ?? 0, x = []; x[c] = this.w / 2; for (let i = c + 1; i < n; i++) x[i] = x[i - 1] + (f[i - 1] + f[i]) / 2; for (let i = c - 1; i >= 0; i--) x[i] = x[i + 1] - (f[i + 1] + f[i]) / 2; 
      if (this.w > 380 * this.u) { const l = x[0] - f[0] / 2, r = x[n - 1] + f[n - 1] / 2, by = r - l < this.w ? (this.w - r - l) / 2 : l > 0 ? -l : r < this.w ? this.w - r : 0; shift += by; } // several fit: no empty end
      this.p.forEach((p, i) => { p.tx = x[i] + shift; }); }
    else { let c = (this.w - f.reduce((a, b) => a + b, 0)) / 2; this.p.forEach((p, i) => { p.tx = c + f[i] / 2; c += f[i]; }); }
    this.p.forEach((p, i) => { p.ta = i === this.on ? 0 : this.r; if (this.away) p.tx = this.w * 1.2 + i * 150 * this.u; });
  }
  say() { const p = this.p[this.on]; this.cap.ariaLive = this.auto ? 'off' : 'polite'; this.cap.innerHTML = p ? `<b>${p.b.dataset.n}</b><span>${this.slim ? p.b.dataset.m : p.b.dataset.m.replace('<br>', ', ').replace(', Կ', ', կ')}</span>` : ''; [...this.dots.children].forEach((d, i) => d.classList.toggle('on', i === this.on)); this.p.forEach((p, i) => p.b.classList.toggle('on', i === this.on)); }
  nudge(i, v) { if (!still && this.p[i]) this.p[i].vs += v; }
  pick(i) {
    if (i === null || i === this.on) return; // one piece always faces you
    const old = this.on; this.on = i;
    if (i !== null) { this.nudge(i - 1, -30); this.nudge(i + 1, 30); this.p.forEach((p, k) => { p.b.tabIndex = k === i ? 0 : -1; }); }
    if (old !== null) { this.nudge(old - 1, 14); this.nudge(old + 1, -14); }
    this.p.forEach((p, k) => { p.b.classList.toggle('on', k === i); }); this.say(); this.aim(); this.kick();
  }
  wake() { // a hand brushes along the rail, then the pieces turn one after another until somebody touches them
    if (still || !this.u) return; if (!this.brushed) { this.brushed = true; this.p.forEach((_, i) => setTimeout(() => { this.nudge(i, 46 - i * 2.5); this.kick(); }, 120 + i * 55)); }
    clearTimeout(this.t); const next = () => { if (!this.auto || !this.seen || on || this.shown >= this.p.length) return; if (!this.away && ++this.shown) this.pick(this.on === null ? 0 : (this.on + 1) % this.p.length); this.t = setTimeout(next, 3000); };
    this.t = setTimeout(next, this.on === null ? 1100 : 3000);
  }
  paint(i) {
    const p = this.p[i]; p.b.style.transform = `translate(${(p.x - 100 * this.u).toFixed(2)}px,0)`; p.sw.style.transform = `rotate(${p.s.toFixed(3)}deg)`;
    const d = clamp(-4, 4, -p.vs * .018); if (p.a !== p.pa || d !== p.d) { face(p.fr, p.a, d); p.pa = p.a; p.d = d; } // the cloth lags a little behind the hanger
    if (p.tg) p.tg.style.transform = `rotate(${(-9 + p.t).toFixed(2)}deg)`;
  }
  kick() {
    if (still) { this.p.forEach((p, i) => { p.x = p.tx; p.a = p.ta; this.paint(i); }); return; }
    if (!this.raf) { this.el.classList.add('run'); this.last = 0; this.raf = requestAnimationFrame((t) => this.step(t)); }
  }
  step(now) {
    if (!this.near) { this.raf = 0; this.el.classList.remove('run'); this.p.forEach((p, i) => { p.x = p.tx; p.a = p.ta; p.s = p.vs = p.v = p.va = p.t = p.vt = 0; this.paint(i); }); return; } // off the screen: rest
    const P = this.p, n = P.length, u = this.u, dt = (this.last ? Math.min(.034, (now - this.last) / 1000) : 1 / 60) / 2; this.last = now; let busy = this.drag >= 0 || now < this.free;
    for (let k = 0; k < 2; k++) {
      const slow = this.away || now < this.soft; P.forEach((p, i) => {
        const before = p.v, back = now > this.free, k1 = slow ? 34 : 130, d1 = slow ? 11 : 19.6;
        if (i !== this.drag) { p.v += (-(back ? k1 : 0) * (p.x - p.tx) - (back ? d1 : 3.2) * before) * dt; p.x += p.v * dt; }
        const acc = clamp(-6000, 6000, (p.v - before) / dt);
        p.va += (-150 * (p.a - p.ta) - 19.1 * p.va) * dt; p.a += p.va * dt;
        p.vs += (-24 * p.s - 2.1 * p.vs - acc * .0045) * dt; p.s = clamp(-12, 12, p.s + p.vs * dt);
        p.vt += (-46 * (p.t - p.s * .6) - 3.4 * p.vt - p.vs * .9) * dt; p.t = clamp(-30, 30, p.t + p.vt * dt);
      });
      for (let z = 0; z < 2; z++) for (let i = 0; i < n - 1; i++) {
        const a = P[i], b = P[i + 1], over = ((foot(a.a) + foot(b.a)) / 2 + 4) * u - (b.x - a.x); if (over <= 0) continue;
        if (i === this.drag) b.x += over; else if (i + 1 === this.drag) a.x -= over; else { a.x -= over / 2; b.x += over / 2; }
        if (a.v > b.v) { const m = (a.v + b.v) / 2; if (i !== this.drag) a.v = m; if (i + 1 !== this.drag) b.v = m; }
      }
      if (!this.slim && !slow) { const l = foot(P[0].a) / 2 * u, r = this.w - foot(P[n - 1].a) / 2 * u; if (P[0].x < l) { P[0].x = l; P[0].v = Math.abs(P[0].v) * .3; } if (P[n - 1].x > r) { P[n - 1].x = r; P[n - 1].v = -Math.abs(P[n - 1].v) * .3; } }
    }
    P.forEach((p, i) => {
      if (Math.abs(p.v) > .4 || now > this.free && Math.abs(p.x - p.tx) > .25 || Math.abs(p.a - p.ta) > .05 || Math.abs(p.va) > .05 || Math.abs(p.s) > .02 || Math.abs(p.vs) > .05 || Math.abs(p.t) > .05 || Math.abs(p.vt) > .08) busy = true;
      this.paint(i);
    });
    if (busy) this.raf = requestAnimationFrame((t) => this.step(t));
    else { this.raf = 0; this.el.classList.remove('run'); P.forEach((p, i) => { p.x = p.tx; p.a = p.ta; p.s = p.vs = p.v = p.va = p.t = p.vt = 0; this.paint(i); }); }
  }
  at(e) { const r = this.stage.getBoundingClientRect(), x = (e.clientX - r.left) * this.w / r.width; let best = null, d = 1e9; this.p.forEach((p, i) => { const q = Math.abs(x - p.x); if (q < (foot(p.a) / 2 + 8) * this.u && q < d) { best = i; d = q; } }); return best; }
  down(e) { if (e.button) return; this.hit = -1; this.g = { i: this.at(e), x: e.clientX, y: e.clientY, lx: e.clientX, lt: e.timeStamp, v: 0, k: e.pointerType }; }
  move(e) {
    const g = this.g;
    if (!g) {
      if (e.pointerType !== 'mouse' || this.slim || on) return; const h = this.at(e), c = this.p[this.on];
      if (c && h !== this.on) { const r = this.stage.getBoundingClientRect(); if (Math.abs(e.clientX - r.left - c.x) < 100 * this.u) return; }
      if (h !== null) { this.auto = false; this.pick(h); } return;
    }
    const dx = e.clientX - g.x;
    if (!g.m && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - g.y)) { g.m = true; this.auto = false; this.stage.setPointerCapture(e.pointerId); if (!this.slim && g.i !== null) { this.drag = g.i; g.o = e.clientX - this.p[g.i].x; } }
    if (!g.m) return;
    g.v = g.v * .6 + (e.clientX - g.lx) / Math.max(1, e.timeStamp - g.lt) * .4; g.lx = e.clientX; g.lt = e.timeStamp;
    if (this.drag >= 0) { const p = this.p[this.drag]; p.v = g.v * 1000; p.x = e.clientX - g.o; this.free = performance.now() + 900; this.kick(); }
    else if (this.slim) { this.aim(dx); this.p.forEach((p) => { const v = g.v * 1000; p.vs -= clamp(-9, 9, (v - p.v) * .0045); p.v = v; p.x = p.tx; }); this.free = performance.now() + 60; this.kick(); } // the row stays under the finger
  }
  up(e, cancel) {
    const g = this.g; if (!g) return; this.g = null;
    if (this.drag >= 0) { this.drag = -1; this.free = performance.now() + 700; return this.kick(); }
    if (g.m && this.slim) { const dx = e.clientX - g.x, far = -(dx + g.v * 160) / (150 * this.u), s = Math.abs(dx) > 40 || Math.abs(g.v) > .45 ? Math.sign(-dx) * Math.max(1, Math.round(Math.abs(far))) : 0; this.free = 0; this.pick(clamp(0, this.p.length - 1, this.on + s)); this.aim(); this.p.forEach((_, i) => this.nudge(i, clamp(-30, 30, -g.v * 22))); return this.kick(); }
    if (cancel || g.m || g.i === null) return; this.auto = false;
    if (g.k !== 'mouse' && this.on !== g.i) this.pick(g.i); else this.hit = g.i;
  }
}

/* ---------- a piece comes off the rail and opens close up ---------- */
const flat = matchMedia('(orientation: portrait) and (max-width: 1100px)'), box = $('.look1'), dp = $('.dp'), dfr = $('.fr', dp); let on = null, ang = 0, busy = false;
function fill(r, i) {
  const p = r.p[i], wide = !flat.matches, u = wide ? Math.min((innerHeight - 70) / p.h, innerWidth * .5 / 200, 4) : Math.min((innerHeight - 190) / p.h, innerWidth * .94 / 200);
  dfr.src = p.fr.src; dfr.width = 720; dfr.height = p.h * 3.6; $('small', box).textContent = `${i + 1} / ${r.p.length}`;
  dp.style.cssText = `width:${200 * u}px;height:${p.h * u}px;--u:${u}px`; $('h2', box).textContent = p.b.dataset.n; $('.dt p', box).innerHTML = p.b.dataset.m; ang = 0; face(dfr, 0); return p;
}
function flight(p, back) { // from the place on the rail to the middle of the screen, a little lift on the way
  const a = p.b.getBoundingClientRect(), b = dp.getBoundingClientRect(), s = a.width / b.width, x = a.left - b.left, y = a.top - b.top;
  const k = [{ transform: `translate(${x}px,${y}px) scale(${s})` }, { transform: `translate(${x * .82}px,${y * .8 - 46}px) scale(${s * 1.04})`, offset: .22 }, { transform: 'none' }];
  return dp.animate(back ? [k[2], { transform: k[1].transform, offset: .78 }, k[0]] : k, { duration: still ? 0 : back ? 560 : 680, easing: 'cubic-bezier(.22,.85,.3,1)' }).finished;
}
async function show(r, i) { if (on || busy) return; on = { r, i }; const p = fill(r, i); lenis?.stop(); box.showModal(); box.classList.add('up'); p.b.classList.add('off'); r.nudge(i - 1, 40); r.nudge(i + 1, -40); r.kick(); await flight(p); if (!still) sway(5); }
function sway(d) { dp.animate([0, -d, d * .55, -d * .25, 0].map((a) => ({ transform: `rotate(${a}deg)` })), { duration: 1300, easing: 'ease-in-out' }); }
async function shut(now) {
  if (!on || busy) return; busy = true; const { r, i } = on, p = r.p[i]; ang = 0; face(dfr, 0); box.classList.remove('up');
  if (!now && p.b.offsetParent) await flight(p, true);
  box.close(); lenis?.start(); p.b.classList.remove('off'); r.nudge(i, 26); r.nudge(i - 1, -20); r.nudge(i + 1, 20); r.kick(); on = null; busy = false; if (!now) p.b.focus({ preventScroll: true });
}
function turnTo(d) { if (!on || busy) return; const { r } = on, n = r.p.length, i = (on.i + d + n) % n; r.p[on.i].b.classList.remove('off'); r.pick(i); on.i = i; fill(r, i).b.classList.add('off'); if (!still) dp.animate([{ transform: `translateX(${d * 90}px) rotate(${-d * 7}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.22,.85,.3,1)' }).finished.then(() => sway(3)); }
box.addEventListener('cancel', (e) => { e.preventDefault(); shut(); }); $('.cl', box).addEventListener('click', () => shut()); $('.pv', box).addEventListener('click', () => turnTo(-1)); $('.nx', box).addEventListener('click', () => turnTo(1));
box.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); turnTo(d); } });
box.addEventListener('click', (e) => { if (e.target === box || e.target.classList.contains('dv')) shut(); });
let hold = null; dp.addEventListener('pointerdown', (e) => { hold = { x: e.clientX, a: ang }; dp.setPointerCapture(e.pointerId); }); dp.addEventListener('dragstart', (e) => e.preventDefault());
dp.addEventListener('pointermove', (e) => { if (hold) { ang = clamp(-62, 62, hold.a + (e.clientX - hold.x) * .45); face(dfr, ang); } });
const let_go = () => { if (!hold) return; hold = null; const o = { a: ang }; gsap.to(o, { a: 0, duration: still ? 0 : .9, ease: 'elastic.out(1,.6)', onUpdate() { if (!hold && on) { ang = o.a; face(dfr, ang); } } }); };
dp.addEventListener('pointerup', let_go); dp.addEventListener('pointercancel', let_go);
const rails = $$('.rail').map((r) => new Rail(r));

/* ---------- home: the white first screen. The logo lifts and fades away, the rail draws itself, the tops glide in ---------- */
const door = $('.door'), hero = $('.hero'), room = $('.room'), dn = $('.down'), bar = $('.room .bar'), rest = $$('.room h2, .room .cap, .room .dots'), hearts = $$('.hero .h'), pin = $('.pin');
let want = 0, cur = -1, run = 0, way = 1, there = false; const SOFT = lenis ? 45 : 90; const measure = () => { there = !!door.offsetParent; if (there) way = door.offsetHeight - pin.offsetHeight; }; const part = (a, b, v) => { const t = clamp(0, 1, (v - a) / (b - a)); return t * t * (3 - 2 * t); };
function draw(p) {
  const o = part(0, .46, p); hero.style.transform = `translate3d(0,${(-o * 15).toFixed(2)}vh,0) scale(${(1 - o * .1).toFixed(4)})`; hero.style.opacity = 1 - part(.08, .44, p); hero.style.visibility = o >= 1 ? 'hidden' : '';
  dn.style.opacity = 1 - part(0, .12, p); dn.style.visibility = p > .12 ? 'hidden' : '';
  bar.style.transform = `scaleX(${part(.3, .56, p).toFixed(4)})`; const c = part(.6, .85, p); for (const e of rest) e.style.opacity = c; room.inert = p < .6; room.style.opacity = part(.14, .3, p); rails[0].slide(p < .54);
}
function walk(now) { if (now === true) measure(); want = still || !there ? 1 : clamp(0, 1, scrollY / way); if (!now && want === cur) return; if (still) return; if (now === true || cur < 0) { cur = want; draw(cur); } else if (!run) run = requestAnimationFrame(ease1); }
let lt = 0; function ease1(t) { const dt = lt ? Math.min(50, t - lt) : 16; lt = t; cur += (want - cur) * (1 - Math.exp(-dt / SOFT)); if (Math.abs(want - cur) < .0008) cur = want; draw(cur); run = cur === want ? (lt = 0) : requestAnimationFrame(ease1); }
addEventListener('scroll', () => walk(), { passive: true }); resized.push(() => walk(true));
dn.addEventListener('click', () => { if (lenis) lenis.scrollTo(way, { duration: 1.6, easing: (t) => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2 }); else gsap.to({ y: scrollY }, { y: way, duration: still ? 0 : 1.4, ease: 'power2.inOut', onUpdate() { jump(this.targets()[0].y); } }); });
if (!still) { // once, when the page opens: the line under the name is drawn and the hearts pop up
  const ln = $('.hero .ln'), n = ln.getTotalLength(); gsap.fromTo(ln, { strokeDasharray: n, strokeDashoffset: n }, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut', delay: .2, onComplete: () => ln.removeAttribute('style') });
  hearts.forEach((h, i) => h.animate([{ scale: 0 }, { scale: 1.25, offset: .7 }, { scale: 1 }], { duration: 520, delay: 700 + i * 90, fill: 'backwards', easing: 'ease-out' }));
  const low = rails[1]; low.slide(true); new IntersectionObserver(([o], me) => { if (o.isIntersecting) { low.slide(false); me.disconnect(); } }, { threshold: .3 }).observe(low.stage);
}

/* ---------- home: tops and trousers on two rows that move on their own ---------- */
const mix = $('.mix'), ROWS = JSON.parse($('#rows').textContent); // picture, its height in pixels, name, code
const at = { up: { v: 0, i: 0, y: 0 }, lo: { v: 0, i: 0, y: 166 } }, K = 3.6;
for (const r in ROWS) ROWS[r].forEach((p) => { const m = new Image(720, p[1]); m.loading = 'lazy'; m.decoding = 'async'; m.alt = ''; p.el = m; $(`[data-row=${r}]`).append(m); });
let split = 200;
let M = null; function measureMix() {
  const w = mix.clientWidth, small = flat.matches, head = $('.mh'), top = small ? head.offsetTop + head.offsetHeight - 2 : Math.min(34, innerHeight * .04); if (!w) return;
  const text = head.offsetLeft + head.offsetWidth + 28, h = (small ? $('.now').offsetTop : mix.clientHeight - 24) - top - 12, u = Math.min(h / 520, small ? w * .8 / 200 : (w - text - 12) / 528), gap = (small ? 172 : 180) * u;
  M = { small, top, u, gap, cx: small ? w / 2 : Math.max(w * .6, text + gap + 84 * u) }; split = top + 200 * u; for (const [k, v] of [['--au', top + 116 * u - 25], ['--ad', top + 350 * u - 25], ['--ax', 92 * u], ['--cx', M.cx]]) mix.style.setProperty(k, `${v}px`); lay();
}
function lay() {
  if (!M) return; const { small, top, u, gap, cx } = M;
  for (const r in ROWS) ROWS[r].forEach((p, i) => {
    const n = ROWS[r].length; let d = ((i - at[r].v) % n + n) % n; if (d > n / 2) d -= n; const far = Math.abs(d), hide = far > 1.75;
    if (far < 3.2 && !p.got && mix.classList.contains('live')) { p.got = true; p.el.src = `/img/${p[0]}.webp`; } if (hide !== p.hide) { p.hide = hide; p.el.style.visibility = hide ? 'hidden' : ''; } if (hide) return;
    const k = Math.min(far, 1), s = u / K * (1 - k * (r === 'up' ? .16 : .3)), z = k < .5 ? 1 : 0;
    p.el.style.transform = `translate3d(${(cx + d * gap - 360 * s).toFixed(2)}px,${(top + at[r].y * u + (r === 'lo' ? k * 74 * u : 0)).toFixed(2)}px,0) scale(${s.toFixed(4)})`;
    p.el.style.opacity = (clamp(0, 1, 1.75 - far) * (1 - .45 * k)).toFixed(3); if (z !== p.z) { p.z = z; p.el.style.zIndex = z; }
  });
}
const now = (r) => ROWS[r][((at[r].i % ROWS[r].length) + ROWS[r].length) % ROWS[r].length];
function say() { $('.now').innerHTML = ['up', 'lo'].map((r) => `<b>${now(r)[2]}</b><span>${now(r)[3] && 'Կոդը՝ ' + now(r)[3]}</span>`).join(''); }
function go(r, i) { at[r].i = i; say(); gsap.to(at[r], { v: i, duration: still ? 0 : .75, ease: 'back.out(1.25)', overwrite: true, onUpdate: lay, onComplete: lay }); }
$$('.ar').forEach((b) => b.addEventListener('click', () => go(b.dataset.r, at[b.dataset.r].i + +b.dataset.d)));
let grab = null;
mix.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = e.clientY - mix.getBoundingClientRect().top < split ? 'up' : 'lo'; grab = { r, x: e.clientX, v: at[r].v, t: e.timeStamp }; gsap.killTweensOf(at[r]); });
addEventListener('pointermove', (e) => { if (grab) { at[grab.r].v = grab.v - (e.clientX - grab.x) / Math.max(150, M.gap); lay(); } });
const drop = (e) => {
  if (!grab) return; const dx = e.clientX - grab.x, flick = Math.abs(dx) > 18 && Math.abs(dx) / (e.timeStamp - grab.t + 1) > .35; let i = Math.round(at[grab.r].v);
  if (flick && i === Math.round(grab.v)) i -= Math.sign(dx); go(grab.r, i); grab = null;
};
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
say(); new ResizeObserver(measureMix).observe(mix); document.fonts.ready.then(measureMix);
new IntersectionObserver(([o]) => { mix.classList.toggle('live', o.isIntersecting); if (o.isIntersecting) lay(); }, { rootMargin: '60% 0px' }).observe(mix);

/* ---------- collections: the outfits further down lie folded together and open up when you reach them ---------- */
if (!still) { const open = new IntersectionObserver((list) => list.forEach((o) => { if (o.isIntersecting) { o.target.classList.remove('fold'); open.unobserve(o.target); } }), { threshold: .35 }); $$('.lay').forEach((l) => { l.classList.add('fold'); open.observe(l); }); }

/* ---------- the menu: a highlight glides between the items, one panel slides and resizes to fit ---------- */
const nav = $('.nav'), pan = $('.pan'), trig = $$('.menu button'), dur = still ? 0 : .42, ease = 'power3.out'; let opened = null, leave;
function glide(hl, el) { // the highlight appears where it is needed first, after that it slides
  if (!el) return void gsap.to(hl, { opacity: 0, duration: dur / 2, overwrite: true });
  const to = { x: el.offsetLeft, y: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight };
  if (+gsap.getProperty(hl, 'opacity') < .05) gsap.set(hl, to); gsap.to(hl, { ...to, opacity: 1, duration: dur, ease, overwrite: true });
}
function menu(k, focus) {
  clearTimeout(leave); if (k === opened) return; const names = trig.map((b) => b.dataset.m), was = opened, d = Math.sign(names.indexOf(k) - names.indexOf(was)) || 1; opened = k;
  trig.forEach((b) => b.setAttribute('aria-expanded', b.dataset.m === k)); glide($('.menu .hl'), trig.find((b) => b.dataset.m === k)); gsap.set($('.hl', pan), { opacity: 0 });
  $$('.in', pan).forEach((p) => {
    const me = p.dataset.p === k; p.inert = !me;
    if (me) { gsap.set(p, { visibility: 'visible' }); gsap.fromTo(p, { xPercent: was ? 100 * d : 0, opacity: was ? 0 : 1 }, { xPercent: 0, opacity: 1, duration: dur, ease, overwrite: true }); }
    else if (p.dataset.p === was && k) gsap.to(p, { xPercent: -100 * d, opacity: 0, duration: dur, ease, overwrite: true, onComplete: () => gsap.set(p, { visibility: 'hidden' }) });
    else if (k) gsap.set(p, { visibility: 'hidden', overwrite: true });
  });
  if (!k) return void gsap.to(pan, { autoAlpha: 0, scale: .95, duration: dur / 2, overwrite: true });
  const p = $(`[data-p=${k}]`, pan), b = trig.find((t) => t.dataset.m === k), n = nav.getBoundingClientRect(), r = b.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
  const to = { left: clamp(8, n.width - w - 8, r.left - n.left + r.width / 2 - w / 2), top: r.bottom - n.top + 8, width: w, height: h };
  if (!was) gsap.set(pan, { ...to, scale: .95 }); gsap.to(pan, { ...to, autoAlpha: 1, scale: 1, duration: dur, ease, overwrite: true }); if (focus) $('a', p).focus();
}
trig.forEach((b) => {
  let by = ''; b.addEventListener('pointerdown', (e) => { by = e.pointerType; }); b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') menu(b.dataset.m); });
  b.addEventListener('click', (e) => { if (e.detail && by === 'mouse') { menu(null); visit(`/${b.dataset.m}`); } else menu(opened === b.dataset.m ? null : b.dataset.m, !e.detail); });
});
nav.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') leave = setTimeout(() => menu(null), 160); }); nav.addEventListener('pointerenter', () => clearTimeout(leave));
nav.addEventListener('keydown', (e) => { if (e.key === 'Escape' && opened) { const b = trig.find((t) => t.dataset.m === opened); menu(null); b.focus(); } });
nav.addEventListener('focusout', (e) => { if (opened && e.relatedTarget && !nav.contains(e.relatedTarget)) menu(null); });
document.addEventListener('pointerdown', (e) => { if (!nav.contains(e.target)) menu(null); }); resized.push(() => menu(null));
pan.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') glide($('.hl', pan), e.target.closest('.in a')); }); pan.addEventListener('click', (e) => { if (e.target.closest('a[href^="/"]')) menu(null); });

/* ---------- the snowflake: snow and New Year lights, only from December to February ---------- */
const frost = $('.frost'); let snow = false, winter = null;
async function weather(yes, from) {
  if (yes === snow) return; snow = yes; frost.setAttribute('aria-pressed', yes); sessionStorage.winter = yes ? '1' : '';
  try { winter ??= await import(frost.dataset.src); if (snow === yes) yes ? winter.start(from) : winter.stop(); } catch { snow = false; frost.setAttribute('aria-pressed', false); }
}
if ([11, 0, 1].includes(new Date().getMonth())) { frost.addEventListener('click', () => { menu(null); weather(!snow, frost); }); if (sessionStorage.winter) weather(true); } else frost.hidden = true;

/* ---------- pages: /, /clothes, /clothes#tops, /collections, /visit. Moving between them fades instead of loading again ---------- */
history.scrollRestoration = 'manual';
const pageOf = (u) => $(`[data-page="${u.pathname.replace(/\.html$|\/$/g, '').slice(1).replace(/^index$/, '') || 'main'}"]`);
const places = new Map(JSON.parse(sessionStorage.places ?? '[]')); let page = $('[data-page]:not([hidden])'), key = history.state?.k ?? Date.now(); history.replaceState({ k: key }, '');
const keep = () => places.set(key, scrollY); addEventListener('pagehide', () => { keep(); sessionStorage.places = JSON.stringify([...places].slice(-30)); });
const spot = () => { const s = location.hash && document.getElementById(location.hash.slice(1)); return s && page.contains(s) ? s.getBoundingClientRect().top + scrollY : 0; };
function turn(next, y) {
  $$('[data-page]').forEach((p) => { p.hidden = p !== next; }); page = next; document.title = page.dataset.title; document.body.dataset.at = page.dataset.page;
  trig.forEach((b) => b.toggleAttribute('data-here', b.dataset.m === page.dataset.page)); lenis?.resize(); jump(y ?? spot()); walk(true); measureMix();
}
function route(y, quiet) {
  const next = pageOf(location) ?? page; if (on) shut(true); if (next === page) return y === undefined ? ride(spot()) : jump(y);
  const go = () => { turn(next, y); page.focus({ preventScroll: true }); };
  if (still || quiet || !document.startViewTransition) go(); else { const t = document.startViewTransition(go); t.ready.catch(() => {}); t.finished.catch(() => {}); } // skipped, for example when the phone is turned: the page still changes
}
function visit(to) { const u = new URL(to, location); keep(); if (u.href !== location.href) { key = Date.now(); history.pushState({ k: key }, '', u); } route(); }
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="/"]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !pageOf(a)) return; e.preventDefault(); visit(a.href);
});
addEventListener('popstate', (e) => { keep(); key = e.state?.k ?? Date.now(); if (!e.state) history.replaceState({ k: key }, ''); route(places.get(key), e.hasUAVisualTransition); });
turn(page, places.get(key));
// once the page is up, get the home pictures ready so nothing stutters while they glide in
addEventListener('load', () => { if (page.dataset.page === 'main') $$('.room .fr, .low .fr').forEach((m) => { m.loading = 'eager'; m.decode().catch(() => {}); }); });
