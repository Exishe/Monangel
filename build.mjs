// Turns src/ into the finished website in dist/. No packages needed: node build.mjs
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const store = JSON.parse(read('src/store.json')), LOGO = read('src/logo.svg').trim(), NAME = read('src/name.svg').trim();
const { SITE_URL, VERCEL_ENV, VERCEL_URL, VERCEL_PROJECT_PRODUCTION_URL } = process.env, onVercel = VERCEL_ENV === 'production' ? VERCEL_PROJECT_PRODUCTION_URL : VERCEL_URL;
const host = SITE_URL ?? (onVercel ? `https://${onVercel}` : ''); // the full address, for the picture shown when somebody shares a link
const PUBLIC = process.env.PUBLIC_LAUNCH === 'yes'; // until then search engines are asked to stay away

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const product = (k) => { const p = store.products.find((x) => x.picture === k); if (!p) throw new Error(`No product with the picture "${k}" in store.json`); return p; };
function size(name) { // width and height, read from the picture itself
  const b = readFileSync(new URL(`static/img/${name}.webp`, import.meta.url));
  if (b.toString('latin1', 12, 16) !== 'VP8X') throw new Error(`${name}.webp needs a transparent background`);
  return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
}
const img = (n, { cls = '', lazy = true } = {}) => { const [w, h] = size(n); return `<img${cls ? ` class="${cls}"` : ''} src="/img/${n}.webp" width="${w}" height="${h}" alt=""${lazy ? ' loading="lazy" decoding="sync"' : ''}>`; };
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const LEFT = icon('M15 4 7 12l8 8'), RIGHT = icon('M9 4l8 8-8 8'), DOWN = icon('M5 9l7 7 7-7');
const facts = (p, sep = '<br>') => [p.size && `Չափսը՝ ${esc(p.size)}`, p.code && `${sep === '<br>' || !p.size ? 'Կ' : 'կ'}ոդը՝ ${esc(p.code)}`].filter(Boolean).join(sep);
const lines = (...t) => t.map((x) => `<span class="l">${x}</span>`).join(' ');

function piece(k) {
  const p = product(k), h = (size(k)[1] / 3.6).toFixed(1), tag = p.code ? `<i class="tg" aria-hidden="true"><b>${esc(p.code)}</b></i>` : '';
  return `<button class="pc" type="button" data-n="${esc(p.name)}" data-m="${facts(p)}" aria-label="${esc(p.name)}" style="--h:${h}"><span class="sw">${img(k, { cls: 'fr' })}${tag}</span></button>`;
}
const rail = (keys, label) => `<div class="rail" role="group" aria-label="${label}"><div class="stage"><i class="bar"></i>${keys.map(piece).join('')}</div>
<div class="cap"><button type="button" class="st" data-d="-1" aria-label="Նախորդը">${LEFT}</button><p></p><button type="button" class="st" data-d="1" aria-label="Հաջորդը">${RIGHT}</button></div></div>`;

const tel = (t) => `+374${t.replace(/\D/g, '').slice(1)}`;
function menu() {
  const clothes = store.categories.map((c) => `<a href="/clothes#${c.key}">${img(`${c.picture}_f`)}<b>${c.title}</b></a>`).join('');
  const groups = store.collections.map((c) => `<a href="/collections#${c.key}">${img(`${c.picture}_f`)}<b>${c.title}</b></a>`).join('');
  const visit = store.shops.map((s) => `<div class="sp"><b>${s.address}</b><span>${s.hours}</span><a href="tel:${tel(s.phones[0])}">${s.phones[0]}</a></div>`).join('');
  const panel = (k, cls, body, all) => `<div class="in ${cls}" data-p="${k}">${body}<a class="all" href="/${k}">${all}</a></div>`;
  const tabs = [['clothes', 'Հագուստ'], ['collections', 'Հավաքածու'], ['visit', 'Խանութները']];
  return `<nav class="nav" aria-label="Գլխավոր ընտրացանկ"><a class="home" href="/" aria-label="Monangel, գլխավոր էջ">${NAME}</a><div class="menu"><i class="hl"></i>${tabs.map(([k, t]) => `<button type="button" data-m="${k}" aria-expanded="false" aria-controls="pan">${t}${DOWN}</button>`).join('')}</div><button class="frost" type="button" data-src="${winter}" aria-pressed="false" aria-label="Ձյուն և տոնական լույսեր" title="Ձյուն և տոնական լույսեր">${icon('M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9.2 3.4 12 6l2.8-2.6M9.2 20.6 12 18l2.8 2.6M3.2 10.7 6.8 9.6 6 6M20.8 13.3l-3.6 1.1.8 3.6M6 18l.8-3.6-3.6-1.1M18 6l-.8 3.6 3.6 1.1')}</button>
<div class="pan" id="pan"><i class="hl"></i>${panel('clothes', 'g4', clothes, 'Տեսնել ամբողջ հագուստը')}${panel('collections', 'g3', groups, 'Տեսնել ամբողջ հավաքածուն')}${panel('visit', '', visit, 'Տեսնել խանութները')}</div></nav>`;
}
const shops = store.shops.map((s) => `<address class="shop"><h3>${s.address}</h3><p>Երևան, ${s.hours}</p><p class="tel">${s.phones.map((t) => `<a href="tel:${tel(t)}">${t}</a>`).join('')}</p>
<p><a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(s.map)}" rel="noopener" target="_blank">Քարտեզ</a><a href="https://www.instagram.com/${s.instagram}/" rel="noopener" target="_blank">Instagram</a></p></address>`).join('');
const footer = `<footer>${NAME}<div class="shops">${shops}</div></footer>`;

const arrow = (r, d, label, cls) => `<button class="ar ${cls}" type="button" data-r="${r}" data-d="${d}" aria-label="${label}">${d < 0 ? LEFT : RIGHT}</button>`;
const home = `<h1 class="sr">Monangel, կանացի հագուստի խանութ Երևանում</h1>
<section class="door"><div class="pin"><div class="hero">${LOGO}</div><button class="down" type="button" aria-label="Տեսնել հագուստը">${icon('M4 8l8 8 8-8')}</button>
<div class="room"><h2>Բաճկոններ և բլուզներ</h2>${rail(store.homeRails.tops, 'Բաճկոններ և բլուզներ')}</div></div></section>
<section class="low"><h2>Տաբատներ և շորտեր</h2>${rail(store.homeRails.bottoms, 'Տաբատներ և շորտեր')}<p class="more"><a href="/clothes">Տեսնել ամբողջ հագուստը</a></p></section>
<section class="mix" role="group" aria-label="Հագուստ հավաքել"><div class="mh"><h2>Ի՞նչն ինչի հետ հագնել</h2><p>${lines('Թերթեք վերևինն ու ներքևինը առանձին։', 'Տեսեք, թե որոնք են իրար սազում։')}</p></div>
<div class="rowx lo" data-row="lo"></div><div class="rowx up" data-row="up"></div>${arrow('up', -1, 'Նախորդ վերնահագուստը', 'u')}${arrow('up', 1, 'Հաջորդ վերնահագուստը', 'u n')}${arrow('lo', -1, 'Նախորդ տաբատը', 'd')}${arrow('lo', 1, 'Հաջորդ տաբատը', 'd n')}<p class="now" aria-live="polite"></p></section>`;
const clothes = `<header class="ch"><h1>Հագուստ</h1><p>${lines('Սեղմեք հագուստի վրա, կտեսնեք մոտիկից։', 'Խանութում ասեք կոդը, կգտնենք։')}</p><div class="tabs">${store.categories.map((c) => `<a href="/clothes#${c.key}">${c.title}</a>`).join('')}</div></header>
${store.categories.map((c) => `<section class="shelf ${c.key}" id="${c.key}"><h2>${c.title}</h2>${rail(store.products.filter((p) => p.category === c.key).map((p) => p.picture), c.title)}</section>`).join('')}
<p class="after">${lines('Տեսականին հաճախ է փոխվում։', 'Մնացածը կտեսնեք <a href="/visit">խանութներում</a>։')}</p>`;
const outfit = (s) => `<article class="set"><div class="lay ${s.tint} n${s.pieces.length}${s.pieces.length > 1 && !['sport', 'trousers'].includes(product(s.pieces.at(-1)).category) ? ' tops2' : ''}">${s.pieces.map((k) => img(`${k}_f`)).join('')}</div><h3>${s.title}</h3><p>${facts(product(s.pieces[0]))}</p></article>`;
const collections = `<header class="ch"><h1>Ձմեռային հավաքածու</h1><p>${lines('Ինչ որ հիմա կա մեր խանութներում։')}</p><div class="tabs">${store.collections.map((c) => `<a href="/collections#${c.key}">${c.title}</a>`).join('')}</div></header>
${store.collections.map((c) => `<section class="group" id="${c.key}"><h2>${c.title}</h2><div class="sets">${c.sets.map(outfit).join('')}</div></section>`).join('')}
<p class="after">${lines('Նկարում մի բան է, հագին՝ ուրիշ։', 'Եկեք, փորձեք։')}</p>`;
const visit = `<header class="ch vt"><div><h1>Սպասում ենք ձեզ</h1><p>${lines('Երևանում երկու խանութ ունենք։', 'Եկեք, հանգիստ նայեք ու փորձեք։', 'Հարց ունե՞ք, զանգահարեք։')}</p></div>${['navyzip_t_f', 'whitetrim_f', 'brownzip_t_f'].map((k) => img(k)).join('')}</header>
<section class="vs"><div class="shops">${shops}</div></section>`;

const about = 'Կանացի հագուստ Երևանում՝ բաճկոններ, բլուզներ, տաբատներ ու տաք կոմպլեկտներ։ Երկու խանութ՝ Խորենացի 28/4 և Րաֆֆու 39/14։';
const PAGES = [['main', 'Monangel, կանացի հագուստ Երևանում', home, true, about], ['clothes', 'Հագուստ, Monangel', clothes, true, 'Բաճկոններ, բլուզներ, տաբատներ և շորտեր՝ կոդերով ու չափսերով։'], ['collections', 'Ձմեռային հավաքածու, Monangel', collections, true, 'Ձմեռային հավաքածուն՝ տաք, սպորտային, դասական և ամենօրյա հագուստ։'], ['visit', 'Խանութները, Monangel', visit, false, about]];
const keys = [...store.categories, ...store.collections].map((c) => c.key); if (new Set(keys).size < keys.length) throw new Error('Two groups in store.json have the same key'); // links would open the wrong one
const pick = (...cats) => store.products.filter((p) => cats.includes(p.category)).map((p) => [`${p.picture}_f`, size(`${p.picture}_f`)[1], p.name, p.code]);
const rows = JSON.stringify({ up: pick('jackets', 'hoodies', 'vests', 'tops'), lo: pick('sport', 'trousers') }).replace(/</g, '\\u003c');

rmSync('dist', { recursive: true, force: true }); mkdirSync('dist'); cpSync('static', 'dist', { recursive: true });
const asset = (from, to) => { const t = read(from); writeFileSync(`dist/${to}`, t); return `/${to}?v=${createHash('sha256').update(t).digest('hex').slice(0, 10)}`; };
const css = asset('src/site.css', 'site.css'), js = asset('src/site.js', 'site.js'), winter = asset('src/winter.js', 'winter.js');
for (const [id, title, , , text] of PAGES) {
  const path = id === 'main' ? '/' : `/${id}`;
  const html = `<!DOCTYPE html>
<html lang="hy"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><meta name="description" content="${text}">${PUBLIC ? '' : '<meta name="robots" content="noindex, nofollow">'}
<meta name="theme-color" content="#ffffff"><meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${text}">${host ? `<meta property="og:image" content="${host}/share.png"><meta property="og:url" content="${host}${path}"><link rel="canonical" href="${host}${path}">` : ''}
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icon.png">
<link rel="preload" href="/fonts/yerevan.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${css}">
<script src="/js/gsap.min.js" defer></script><script src="/js/lenis.min.js" defer></script><script src="${js}" defer></script></head><body data-at="${id}">
${menu()}
${PAGES.map(([k, t, body, foot]) => `<div class="page" data-page="${k}" data-title="${t}" tabindex="-1"${k === id ? '' : ' hidden'}>\n<main>${body}</main>\n${foot ? footer : ''}\n</div>`).join('\n')}
<dialog class="look1" aria-labelledby="dn"><div class="dv"><div class="dp"><img class="fr" alt=""></div></div><div class="dt"><h2 id="dn"></h2><p></p><small></small></div><button type="button" class="st pv" aria-label="Նախորդը">${LEFT}</button><button type="button" class="st nx" aria-label="Հաջորդը">${RIGHT}</button><button type="button" class="st cl" aria-label="Փակել">${icon('M5 5l14 14M19 5 5 19')}</button></dialog>
<script type="application/json" id="rows">${rows}</script></body></html>
`;
  writeFileSync(`dist/${id === 'main' ? 'index' : id}.html`, html);
}
writeFileSync('dist/404.html', `<!DOCTYPE html><html lang="hy"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Էջը չկա, Monangel</title><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="${css}"></head><body class="lost"><a href="/" aria-label="Monangel, գլխավոր էջ">${NAME}</a><h1>Այս էջը չկա</h1><p><a href="/">Բացել գլխավոր էջը</a></p></body></html>\n`);
console.log(`Built ${PAGES.length} pages, ${store.products.length} pieces of clothing.`);
