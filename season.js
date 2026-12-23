'use strict';
/* Jahreszeit nach dem Datum des Besuchers: Dezember bis Februar Winter, März bis Mai Frühling,
   Juni bis August Sommer, September bis November Herbst.
   Zum Anschauen hinter die Adresse schreiben: ?jahreszeit=sommer (oder winter, fruehling, herbst) */
(() => {
  const NAMES = ['winter', 'fruehling', 'sommer', 'herbst'];
  const wish = new URLSearchParams(location.search).get('jahreszeit');
  const season = NAMES.includes(wish) ? wish : NAMES[Math.floor(((new Date().getMonth() + 1) % 12) / 3)];
  document.documentElement.dataset.season = season;

  const LOOK = {
    winter: { colors: ['#ffffff', '#e6f1fa'], size: [1.2, 4.2], fall: [28, 85], sway: 22, per: 9000 },
    fruehling: { colors: ['#f7c6d6', '#fbe3ea', '#f2a9c1'], size: [3.5, 7], fall: [22, 48], sway: 40, per: 26000 },
    sommer: { colors: ['#ffd36b', '#fff0b8'], size: [1, 2.4], fall: [-16, -5], sway: 26, per: 24000 },
    herbst: { colors: ['#d9822b', '#b5482a', '#e0a93b', '#8c5a2b'], size: [5, 10], fall: [34, 70], sway: 60, per: 26000 },
  }[season];
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  canvas.className = 'weather'; canvas.setAttribute('aria-hidden', 'true'); document.body.append(canvas);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const between = (a, b) => a + Math.random() * (b - a);
  let W = 0, H = 0, bits = [], last = 0, frame = 0, scroll = scrollY;

  const bit = () => { const near = Math.random(); return { x: Math.random() * W, y: Math.random() * H, r: LOOK.size[0] + near * (LOOK.size[1] - LOOK.size[0]), v: LOOK.fall[0] + near * (LOOK.fall[1] - LOOK.fall[0]), near, phase: between(0, 6.3), turn: between(-1.4, 1.4), color: LOOK.colors[Math.floor(Math.random() * LOOK.colors.length)] }; };
  function size() {
    if (innerWidth === W && Math.abs(innerHeight - H) < 120 && bits.length) return; // Adressleiste am Handy
    W = innerWidth; H = innerHeight; const d = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = W * d; canvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    bits = Array.from({ length: Math.min(190, Math.round(W * H / LOOK.per)) }, bit);
  }
  function step(t) {
    const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    const moved = Math.max(-60, Math.min(60, scrollY - scroll)); scroll = scrollY;
    ctx.clearRect(0, 0, W, H);
    for (const b of bits) {
      b.y += b.v * dt - moved * (.08 + b.near * .22); // beim Scrollen ziehen nahe Flocken schneller vorbei
      b.x += Math.sin(t / 1000 * .7 + b.phase) * LOOK.sway * dt * (.4 + b.near);
      if (b.y > H + 12) { b.y = -12; b.x = Math.random() * W; } else if (b.y < -12) { b.y = H + 12; b.x = Math.random() * W; }
      if (b.x > W + 12) b.x = -12; else if (b.x < -12) b.x = W + 12;
      ctx.fillStyle = b.color; ctx.globalAlpha = season === 'sommer' ? .25 + .5 * Math.abs(Math.sin(t / 1400 + b.phase)) : .3 + b.near * .5;
      ctx.beginPath();
      if (season === 'winter' || season === 'sommer') ctx.arc(b.x, b.y, b.r, 0, 7);
      else { const a = b.phase + t / 1000 * b.turn, w = b.r * (.35 + .65 * Math.abs(Math.cos(t / 900 + b.phase))); // Blatt trudelt
        const c = Math.cos(a), s = Math.sin(a), p = (x, y) => [b.x + x * c - y * s, b.y + x * s + y * c];
        ctx.moveTo(...p(-b.r, 0)); ctx.quadraticCurveTo(...p(0, -w), ...p(b.r, 0)); ctx.quadraticCurveTo(...p(0, w), ...p(-b.r, 0)); }
      ctx.fill();
    }
    frame = requestAnimationFrame(step);
  }
  function run() { cancelAnimationFrame(frame); canvas.hidden = calm.matches; if (calm.matches || document.hidden) return; size(); last = performance.now(); frame = requestAnimationFrame(step); }
  addEventListener('resize', size); document.addEventListener('visibilitychange', run); calm.addEventListener('change', run);
  run();
})();
