'use strict';
const $ = (id) => document.getElementById(id);
const root = document.documentElement;
for (const a of document.querySelectorAll('[data-download]')) a.href = DOWNLOAD_LINK;

/* ---------- Sprache ---------- */
const texts = [...document.querySelectorAll('[data-en]')].map((e) => ({ e, de: e.textContent, en: e.dataset.en }));
const attrs = [[$('bus'), 'aria-label', 'enLabel'], [document.querySelector('.editor img'), 'alt', 'enAlt']].map(([e, a, k]) => ({ e, a, de: e.getAttribute(a), en: e.dataset[k] }));
let lang = 'de', painted = 0;
function setLang(l) {
  lang = l; root.lang = l;
  for (const t of texts) t.e.textContent = t[l];
  for (const t of attrs) t.e.setAttribute(t.a, t[l]);
  $('lang').textContent = l === 'de' ? 'English' : 'Deutsch'; $('lang').lang = l === 'de' ? 'en' : 'de';
  sign();
}
const store = { get: () => { try { return localStorage.getItem('lang'); } catch { return null; } }, set: (l) => { try { localStorage.setItem('lang', l); } catch { /* privates Fenster */ } } };
function sign() { $('sign').textContent = painted ? '193 Essen Hbf' : lang === 'de' ? 'Leerfahrt' : 'Not in service'; }
$('lang').onclick = () => { setLang(lang === 'de' ? 'en' : 'de'); store.set(lang); };

/* ---------- Bus vorbereiten ---------- */
const WHEELS = [314, 867, 1421], JOINT = 702, R = 44, GROUND = 299, B = 1670;
const axle = (x) => `<g class="w" data-x="${x}"><circle cx="${x}" cy="${GROUND - R}" r="${R}" fill="#16191b"/><circle cx="${x}" cy="${GROUND - R}" r="28" fill="#c9d1d5"/><circle cx="${x}" cy="${GROUND - R}" r="20" fill="#7d888e"/>${[...Array(8)].map((_, i) => `<circle cx="${x + 23.5 * Math.cos(i * Math.PI / 4)}" cy="${GROUND - R + 23.5 * Math.sin(i * Math.PI / 4)}" r="2.6" fill="#4d5960"/>`).join('')}<circle cx="${x}" cy="${GROUND - R}" r="10" fill="#16191b"/></g>`;
document.querySelector('#rear .axle').innerHTML = axle(WHEELS[0]); document.querySelector('#front .axle').innerHTML = axle(WHEELS[1]) + axle(WHEELS[2]);
const wheels = [...document.querySelectorAll('.w')], folds = [...document.querySelectorAll('.fold')];
const zig = $('zig'), sweeps = [$('sweepA'), $('sweepB')], thins = [$('thinA'), $('thinB')];
// Die Grundfarbe wird von vorne nach hinten gemalt, der Streifen dann von hinten nach vorne
{ let d = 'M1720 20', up = false; for (let x = 1670; x >= -60; x -= 56) { d += `L${x} ${up ? 0 : 290}`; up = !up; } zig.setAttribute('d', d); }
const lines = new Map([zig, ...sweeps, ...thins].map((p) => [p, p.getTotalLength()]));
function draw(p, k) { const L = lines.get(p); p.style.strokeDasharray = `${L} ${L + 200}`; p.style.strokeDashoffset = L * (1 - k); p.style.visibility = k > 0 ? 'visible' : 'hidden'; }
const STARS = [[582, 212, 15], [558, 226, 7], [1196, 260, 8], [1336, 260, 11]]; // x, y, Größe

/* ---------- Ablauf ---------- */
const clamp = (x) => Math.min(1, Math.max(0, x)), part = (p, a, b) => clamp((p - a) / (b - a)), ease = (t) => t * t * (3 - 2 * t);
const CAPS = [[.30, .40], [.42, .57], [.59, .70], [.72, .81], [.84, 2]];
let W = 0, H = 0, bw = 0, k = 1, far = 0, small = false;
function size() {
  W = $('stage').clientWidth; H = $('stage').clientHeight;
  small = W < 820; bw = small ? Math.min(W * 1.9, H * 1.5) : Math.min(W * .9, 1280, H * 2); k = bw / B; far = Math.max(W, H) * 1.45 + W * .5;
  $('bus').setAttribute('width', bw); $('bus').setAttribute('height', bw * 320 / B);
  $('road').setAttribute('viewBox', `0 0 ${W} ${H}`);
}
const level = () => H * (small ? .5 : .6);
/** Höhe der Straße: kommt von oben herunter und läuft dann waagerecht aus. */
const street = (x) => level() - H * 1.15 * (1 - ease(clamp(x / (far * .86))));

function paint(p) {
  const color = part(p, .41, .57), stripe = ease(part(p, .59, .70)), text = part(p, .72, .77), light = part(p, .82, .84);
  draw(zig, color);
  sweeps.forEach((s, i) => draw(s, part(stripe, i * .4, .4 + i * .6))); thins.forEach((s, i) => draw(s, part(ease(part(p, .61, .71)), i * .4, .4 + i * .6)));
  const brush = color > 0 && color < 1 ? [zig, color] : stripe > 0 && stripe < 1 ? (stripe < .4 ? [sweeps[0], stripe / .4] : [sweeps[1], (stripe - .4) / .6]) : null;
  $('cursor').style.visibility = brush ? 'inherit' : 'hidden';
  if (brush) { const q = brush[0].getPointAtLength(lines.get(brush[0]) * brush[1]); $('cursor').setAttribute('transform', `translate(${q.x} ${q.y}) scale(${brush[0] === zig ? 1 : .3})`); }
  $('decal').style.opacity = text; $('decal').setAttribute('transform', `translate(0 ${(1 - ease(text)) * 14})`);
  [...$('stars').children].forEach((s, i) => { const t = part(p, .75 + i * .012, .78 + i * .012), z = t * (1 + .6 * Math.sin(t * Math.PI)); s.setAttribute('transform', `translate(${STARS[i][0]} ${STARS[i][1]}) scale(${Math.max(.001, STARS[i][2] * z)})`); });
  $('light').setAttribute('opacity', light);
  if ((light > 0) !== !!painted) { painted = light > 0 ? 1 : 0; sign(); }
}

/** Knickt den Bus im Gelenk, der Faltenbalg verteilt den Winkel auf seine Falten. */
function bend(deg) {
  $('rear').setAttribute('transform', `rotate(${deg} ${JOINT} ${GROUND})`);
  folds.forEach((f, i) => f.setAttribute('transform', `rotate(${deg * (1 - i / (folds.length - 1))} ${JOINT} ${GROUND})`));
}

function render(p) {
  const out = part(p, .02, .13);
  $('intro').style.opacity = 1 - out; $('intro').style.transform = `scale(${1 + out * .18}) translateY(${-out * 40}px)`; $('intro').style.visibility = out >= 1 ? 'hidden' : 'visible';
  $('bar').classList.toggle('on', out > .8);
  // Der Bus fährt nach rechts, die Kamera fährt mit
  const t = part(p, .10, .40), go = 1 - (1 - t) ** 2, pan = ease(part(p, .42, .57)) - ease(part(p, .59, .70));
  // Am Handy ist der Bus breiter als der Bildschirm, die Kamera folgt dann dem Pinsel
  const home = small ? W * .93 - bw + pan * (bw - W * .86) : (W - bw) / 2;
  const x = go * far, screen = -bw * 1.15 + (home + bw * 1.15) * ease(clamp(go * 1.25)), cam = x - screen;
  const mid = x + WHEELS[1] * k, front = x + WHEELS[2] * k, y1 = street(mid), a = Math.atan2(street(front) - y1, front - mid);
  // Der hintere Wagen hängt am Gelenk und richtet sich nach seiner eigenen Achse
  const jx = mid - (WHEELS[1] - JOINT) * k * Math.cos(a), jy = y1 - (WHEELS[1] - JOINT) * k * Math.sin(a), arm = (JOINT - WHEELS[0]) * k;
  let a2 = a; for (let i = 0; i < 5; i++) a2 = Math.asin(Math.max(-.9, Math.min(.9, (jy - street(jx - arm * Math.cos(a2))) / arm)));
  bend((a2 - a) * 180 / Math.PI);
  const bus = $('bus');
  bus.style.visibility = p > .1 ? 'visible' : 'hidden';
  bus.style.transform = `translate(${mid - cam}px,${y1}px) rotate(${a}rad) translate(${-WHEELS[1] * k}px,${-GROUND * k}px)`;
  for (let i = 0; i < 3; i++) wheels[i].setAttribute('transform', `rotate(${(x / k / R) * 180 / Math.PI} ${WHEELS[i]} ${GROUND - R})`);
  let d = '', low = ''; const gap = Math.max(26, 170 * k * .4);
  for (let i = 0; i <= 60; i++) { const sx = i / 60 * (W + 40) - 20, y = street(sx + cam); d += `${i ? 'L' : 'M'}${sx.toFixed(1)} ${y.toFixed(1)}`; low += `${i ? 'L' : 'M'}${sx.toFixed(1)} ${(y + gap).toFixed(1)}`; }
  $('road').style.opacity = part(p, .07, .13);
  $('edge').setAttribute('d', d); $('ground').setAttribute('d', `${d}L${W + 20} ${H + 20}L-20 ${H + 20}z`); $('dash').setAttribute('d', low); $('dash').style.strokeDashoffset = cam;
  paint(p);
  [...$('captions').children].forEach((e, i) => { const [s, f] = CAPS[i], o = part(p, s, s + .02) * (1 - part(p, f - .015, f)); e.style.opacity = o; e.style.visibility = o > .02 ? 'visible' : 'hidden'; e.style.transform = `translateY(${(1 - part(p, s, s + .03)) * 24}px)`; });
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
let now = 0, frame = 0;
const goal = () => { const r = $('show').getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)); };
function tick() { // folgt dem Scrollen leicht verzögert, damit auch ein Mausrad flüssig wirkt
  const g = goal(); now += (g - now) * .16; if (Math.abs(g - now) < .0004) now = g;
  render(now); frame = now === g ? 0 : requestAnimationFrame(tick);
}
const wake = () => { $('bar').classList.toggle('solid', $('show').getBoundingClientRect().bottom < innerHeight * .9 || root.classList.contains('still')); if (!calm.matches && !frame) frame = requestAnimationFrame(tick); };
function setup() {
  root.classList.toggle('still', calm.matches);
  if (calm.matches) { cancelAnimationFrame(frame); frame = 0; for (const e of [$('bus'), $('intro'), ...$('captions').children]) e.removeAttribute('style'); paint(1); bend(0); $('bar').classList.add('on'); } else { size(); now = goal(); render(now); }
  wake();
}
setLang(store.get() === 'en' || (!store.get() && !/^de/i.test(navigator.language)) ? 'en' : 'de');
addEventListener('scroll', wake, { passive: true }); addEventListener('resize', setup); calm.addEventListener('change', setup);
setup();
