/* Hoppa hage — lyssna och hoppa till rätt ruta. Barn 4–7 år.
   Kotten säger ett tal, barnet trycker rutan, Kotten hoppar dit.
   Ingen förlust: fel ruta vickar vänligt, lyser efter två försök och rundan kan alltid spelas klart. */
'use strict';

// Skolappar's snippet (kotten.js from skolappar.org): rounds for a teacher's class mode
const report = (name, value) => window.skolappar?.event(name, value);

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
const DPR = Math.min(window.devicePixelRatio || 1, 2);
let W = 0, H = 0, LAY = {};

const COL = {
  ink: '#3f3126', dim: '#6f6455',
  chalk: '#fdf8ec', chalkSoft: 'rgba(253,248,236,0.55)',
  asf1: '#8b95a2', asf2: '#6d7885', asf3: '#5b6572',
  grass1: '#8ab56a', grass2: '#5f8a49',
  sun: '#ffd166', star: '#ffcf4a', starEdge: '#d99a1f',
  play: '#7fc47c', playD: '#4f9a52', cream: '#fff8ec',
  wood: '#c98a4f', woodD: '#8f5a29'
};

/* Hagens tio rutor, nedifrån och upp: 1, 2, 3, 4|5, 6, 7|8, 9, månen 10. */
const COURSE = [
  { n: 1, col: 1, row: 0 },
  { n: 2, col: 1, row: 1 },
  { n: 3, col: 1, row: 2 },
  { n: 4, col: 0, row: 3 },
  { n: 5, col: 2, row: 3 },
  { n: 6, col: 1, row: 4 },
  { n: 7, col: 0, row: 5 },
  { n: 8, col: 2, row: 5 },
  { n: 9, col: 1, row: 6 },
  { n: 10, col: 1, row: 7, moon: true }
];
const OFFS = { 0: -0.535, 1: 0, 2: 0.535 };
const ORD = { 1: 'ettan', 2: 'tvåan', 3: 'trean', 4: 'fyran', 5: 'femman', 6: 'sexan', 7: 'sjuan', 8: 'åttan', 9: 'nian', 10: 'tian' };
const TALSAG = {
  1: 'Hoppa till ettan', 2: 'Hoppa till tvåan', 3: 'Hoppa till trean', 4: 'Hoppa till fyran',
  5: 'Hoppa till femman', 6: 'Hoppa till sexan', 7: 'Hoppa till sjuan', 8: 'Hoppa till åttan',
  9: 'Hoppa till nian', 10: 'Hoppa till tian'
};

const ROUNDS = [
  { nums: [3], say: 'Hoppa till trean' },
  { nums: [6], say: 'Hoppa till sexan' },
  { nums: [9], say: 'Hoppa till nian' },
  { nums: [2], say: 'Hoppa till tvåan' },
  { nums: [2, 5], say: 'Hoppa till tvåan, sedan femman' },
  { nums: [4, 8], say: 'Hoppa till fyran, sedan åttan' }
];

const G = {
  mode: 'intro',        // intro | spel | fest
  round: 0, step: 0, target: 3,
  at: 1,                // rutan Kotten står i
  hop: null, landT: 0, shake: null,
  stars: 0, misses: 0, hint: false, lock: false,
  forsta: 0, felNu: false,   // sentences hopped without a wrong square (for the round's result)
  wait: 0, said1: false, said2: false,
  t: 0, festHops: 0, msg: '', msgT: 0,
  queue: [], confetti: []
};

let audioCtx = null;
function unlockAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}
function tone(f, dur, vol, type, slide, delay) {
  if (!audioCtx) return;
  const t0 = audioCtx.currentTime + (delay || 0);
  try {
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(60, slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.16, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) {}
}
function say(text, nu) {
  if (window.__rost && window.__rost(text, !!nu)) return;
}
function pling() { tone(880, 0.14, 0.13, 'sine', 1240); tone(1320, 0.18, 0.09, 'sine', 1600, 0.07); }
function knuff() { tone(300, 0.13, 0.11, 'triangle', 200); }
function hoppLjud() { tone(420, 0.16, 0.10, 'sine', 720); }
function landLjud() { tone(190, 0.10, 0.09, 'sine', 140); }
function festLjud() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 0.10, 'sine', f * 1.01, i * 0.11)); }

/* ---------- layout ---------- */
function layout() {
  W = Math.max(300, window.innerWidth);
  H = Math.max(320, window.innerHeight);
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';
  const land = W > H;
  const topPad = land ? Math.max(56, H * 0.095) : Math.max(76, H * 0.115);
  const botPad = Math.max(24, H * 0.040);
  const avail = H - topPad - botPad;
  let s = avail / (8 + 7 * 0.10);
  s = Math.min(s, W * 0.22);
  s = Math.max(38, s);
  const gap = s * 0.10;
  const baseY = H - botPad - s * 0.5;
  const cx = W * 0.5;
  LAY = { land, topPad, botPad, s, gap, baseY, cx, avail };
  LAY.sq = COURSE.map(c => ({
    n: c.n, moon: !!c.moon,
    x: cx + OFFS[c.col] * s,
    y: baseY - c.row * (s + gap),
    s: s
  }));
  LAY.byN = {};
  LAY.sq.forEach(q => { LAY.byN[q.n] = q; });

  // startsidan: en mindre hage högst upp, så titel och knapp får plats under
  const si = s * 0.60, gi = si * 0.10;
  const baseYi = H * (land ? 0.585 : 0.585) - si * 0.5;
  LAY.sI = si;
  LAY.sqI = COURSE.map(c => ({
    n: c.n, moon: !!c.moon,
    x: cx + OFFS[c.col] * si,
    y: baseYi - c.row * (si + gi),
    s: si
  }));
  LAY.kWidth = s * 0.71;           // Kotten är 0,62 rutor hög
  const spR = Math.max(27, Math.min(s * 0.46, 40));
  LAY.speaker = { x: Math.max(84 + spR, W * 0.075), y: topPad * 0.52, r: spR };   // till höger om Kottens hörn (80 × 80)
  LAY.stars = { x: W - Math.max(26, W * 0.045), y: topPad * 0.52, r: Math.max(11, Math.min(s * 0.20, 18)) };
  if (G.mode === 'intro') LAY.startBtn = null;
  if (G.hop) { G.hop.from = sqCenter(G.hop.fromN); G.hop.to = sqCenter(G.hop.toN); }
}

function sqCenter(n) {
  const q = LAY.byN[n];
  return { x: q.x, y: q.y };
}
function feetAt(n, dx) {
  const q = LAY.byN[n];
  return { x: q.x + (dx == null ? q.s * 0.22 : dx), y: q.y + q.s * 0.46 };
}

/* ---------- spel ---------- */
function schedule(fn, delay) { G.queue.push({ t: delay, fn: fn }); }

function startRound(r) {
  G.round = r;
  G.step = 0;
  G.target = ROUNDS[r].nums[0];
  G.misses = 0; G.hint = false; G.lock = false; G.felNu = false;
  G.wait = 0; G.said1 = false; G.said2 = false;
  G.hop = null; G.shake = null;
  G.msg = ROUNDS[r].say; G.msgT = 3.2;
  say(ROUNDS[r].say);
}

function startGame() {
  G.mode = 'spel';
  G.stars = 0; G.festHops = 0; G.confetti = [];
  G.at = 1; G.queue = []; G.forsta = 0;
  report('round_start');   // a round = one game of the six sentences
  startRound(0);
}

function hopTo(n, done) {
  if (G.hop) return;
  const from = sqCenter(G.at), to = sqCenter(n);
  G.hop = { fromN: G.at, toN: n, from: from, to: to, t: 0, dur: 0.46 + Math.min(0.22, Math.abs(n - G.at) * 0.02), done: done };
  G.at = n;
  hoppLjud();
}

function currentAsk() {
  const R = ROUNDS[G.round];
  return G.step === 0 ? R.say : TALSAG[G.target];
}

function tryHop(n) {
  if (G.mode === 'fest') {
    if (G.hop) return;
    G.festHops++;
    hopTo(n, () => {
      G.at = n;
      say(ORD[n]);
      if (G.festHops % 5 === 0) festLjud();
    });
    return;
  }
  if (G.mode !== 'spel' || G.hop || G.lock) return;

  if (n === G.target) {
    const sista = G.step >= ROUNDS[G.round].nums.length - 1;
    G.hint = false; G.misses = 0; G.wait = 0;
    pling();
    hopTo(n, () => {
      landLjud();
      if (!sista) {
        G.step++;
        G.target = ROUNDS[G.round].nums[G.step];
        G.wait = 0; G.said1 = false; G.said2 = false; G.misses = 0;
        G.msg = ROUNDS[G.round].say; G.msgT = 3.2;
      } else {
        G.stars = Math.min(6, G.stars + 1);
        G.lock = true;
        if (!G.felNu) G.forsta++;
        if (G.round >= ROUNDS.length - 1) report('round_done', Math.round(100 * G.forsta / ROUNDS.length));
        G.msg = 'Bra hoppat!'; G.msgT = 2.4;
        say('Bra hoppat!');
        festLjud();
        schedule(() => {
          if (G.mode !== 'spel') return;
          if (G.round >= ROUNDS.length - 1) tillFest();
          else startRound(G.round + 1);
        }, 1.15);
      }
    });
    return;
  }

  // fel ruta
  knuff();
  G.shake = { n: n, t: 0.45 };
  G.misses++;
  G.felNu = true;
  report('hint');
  G.wait = 0; G.said1 = false; G.said2 = false;
  if (G.misses >= 2) {
    if (!G.hint) {
      G.hint = true;
      say('Här är den!');
    }
  } else {
    say('Inte den. Leta vidare.');
    schedule(() => {
      if (G.mode === 'spel' && !G.hop) say(currentAsk());
    }, 1.6);
  }
}

function tillFest() {
  G.mode = 'fest';
  G.hop = null; G.shake = null; G.queue = [];
  G.msg = 'Bra jobbat!'; G.msgT = 4;
  say('Nu hoppar vi fritt!');
  festLjud();
  for (let i = 0; i < 26; i++) {
    G.confetti.push({
      x: W * (0.1 + Math.random() * 0.8), y: -20 - Math.random() * H * 0.3,
      vx: (Math.random() - 0.5) * 40, vy: 60 + Math.random() * 90,
      r: 4 + Math.random() * 6, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 6,
      col: ['#ffcf4a', '#e07a3c', '#7fc47c', '#5aa9dd', '#f2a0c0'][i % 5]
    });
  }
}

function update(dt) {
  G.t += dt;
  if (G.msgT > 0) G.msgT = Math.max(0, G.msgT - dt);

  for (let i = G.queue.length - 1; i >= 0; i--) {
    G.queue[i].t -= dt;
    if (G.queue[i].t <= 0) { const f = G.queue[i].fn; G.queue.splice(i, 1); try { f(); } catch (e) {} }
  }

  if (G.hop) {
    G.hop.t += dt;
    if (G.hop.t >= G.hop.dur) {
      const f = G.hop.done;
      G.hop = null; G.landT = 0.20;
      if (f) f();
    }
  }
  if (G.landT > 0) G.landT = Math.max(0, G.landT - dt);
  if (G.shake && (G.shake.t -= dt) <= 0) G.shake = null;

  if (G.mode === 'spel' && !G.hop && !G.lock) {
    G.wait += dt;
    const par = ROUNDS[G.round].nums.length > 1 && G.step === 1;
    if (par) {
      if (G.wait > 4.5 && !G.said1) { G.said1 = true; say('Och sedan?'); }
      if (G.wait > 8.5 && !G.said2) { G.said2 = true; G.hint = true; report('hint'); say(TALSAG[G.target]); }
    } else {
      if (G.wait > 7 && !G.said1) { G.said1 = true; say(ROUNDS[G.round].say); }
      if (G.wait > 13 && !G.said2) { G.said2 = true; G.hint = true; report('hint'); say('Här är den!'); }
    }
  }

  if (G.mode === 'fest') {
    G.confetti.forEach(c => {
      c.vy += 60 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
      if (c.y > H + 20) { c.y = -20; c.x = W * (0.1 + Math.random() * 0.8); c.vy = 60 + Math.random() * 90; }
    });
  }
}

/* ---------- ritning ---------- */
function rr(x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
function text(str, x, y, size, col, weight) {
  ctx.font = (weight || 800) + ' ' + Math.round(size) + 'px "Trebuchet MS", ui-rounded, system-ui, sans-serif';
  ctx.fillStyle = col || COL.chalk;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function measure(str, size, weight) {
  ctx.font = (weight || 800) + ' ' + Math.round(size) + 'px "Trebuchet MS", ui-rounded, system-ui, sans-serif';
  return ctx.measureText(str).width;
}

function drawGround() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COL.asf1); g.addColorStop(1, COL.asf3);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // gräs längs kanterna
  ctx.fillStyle = COL.grass1;
  ctx.fillRect(0, 0, W * 0.035, H);
  ctx.fillRect(W * 0.965, 0, W * 0.035, H);
  ctx.fillRect(0, H - H * 0.022, W, H * 0.022);
  ctx.fillStyle = COL.grass2;
  ctx.fillRect(0, H - H * 0.022, W, H * 0.008);
  // kritfläckar i asfalten (deterministiska)
  ctx.fillStyle = 'rgba(255,255,255,0.055)';
  for (let i = 0; i < 46; i++) {
    const x = ((i * 197) % 997) / 997 * W;
    const y = ((i * 383 + 71) % 991) / 991 * H;
    const r = 1.5 + ((i * 37) % 5);
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
  }
  // kritsol uppe till vänster om det finns plats
  const sx = LAY.land ? W * 0.13 : W * 0.13, sy = LAY.land ? H * 0.17 : H * 0.20;
  const sr = Math.min(W, H) * 0.045;
  if (W > 560) {
    ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 6.283); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 6.283;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * (sr + 6), sy + Math.sin(a) * (sr + 6));
      ctx.lineTo(sx + Math.cos(a) * (sr + 16), sy + Math.sin(a) * (sr + 16));
      ctx.stroke();
    }
  }
  drawChalkDecor();
}

/* kritteckningar vid sidan av hagen: blommor, stjärnor och en hoppsten */
function drawChalkDecor() {
  const s = LAY.s, cx = LAY.cx;
  const room = W / 2 - s * 1.25;
  if (room < 46) return;
  const spots = [
    { dx: -2.05, row: 1.15, kind: 'flower', col: 'rgba(242,160,192,0.55)' },
    { dx: 2.10, row: 2.35, kind: 'star', col: 'rgba(255,207,74,0.50)' },
    { dx: -2.15, row: 4.15, kind: 'flower', col: 'rgba(255,248,236,0.50)' },
    { dx: 2.05, row: 5.35, kind: 'flower', col: 'rgba(255,207,74,0.45)' },
    { dx: -2.00, row: 6.30, kind: 'star', col: 'rgba(255,248,236,0.45)' },
    { dx: 2.15, row: 0.55, kind: 'stone', col: 'rgba(255,248,236,0.65)' }
  ];
  spots.forEach(p => {
    const x = cx + p.dx * s;
    const y = LAY.baseY - p.row * (s + LAY.gap);
    if (x < W * 0.10 || x > W * 0.90) return;
    if (p.kind === 'flower') {
      const r = s * 0.15;
      ctx.fillStyle = p.col;
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * 6.283 - 1.57;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 1.1, r * 0.78, r * 0.62, a, 0, 6.283);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,207,74,0.75)';
      ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 6.283); ctx.fill();
    } else if (p.kind === 'star') {
      ctx.save();
      ctx.strokeStyle = p.col; ctx.lineWidth = Math.max(2, s * 0.035); ctx.lineJoin = 'round';
      starPath(x, y, s * 0.20); ctx.stroke();
      ctx.restore();
    } else {
      // en hoppsten ritad i krita
      ctx.save();
      ctx.strokeStyle = p.col; ctx.lineWidth = Math.max(2.5, s * 0.04);
      ctx.beginPath();
      ctx.ellipse(x, y, s * 0.22, s * 0.16, -0.3, 0, 6.283);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x - s * 0.06, y - s * 0.05, s * 0.07, s * 0.05, -0.3, 0, 6.283);
      ctx.stroke();
      ctx.restore();
    }
  });
  // grästuvor i kanterna
  if (W > 620) {
    ctx.strokeStyle = 'rgba(70,110,55,0.55)';
    ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const gx = (i % 2 ? W * 0.982 : W * 0.018);
      const gy = H * (0.10 + (i * 0.073) % 0.80);
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.quadraticCurveTo(gx + k * 5, gy - 8, gx + k * 9, gy - 15);
        ctx.stroke();
      }
    }
  }
}

function drawSquare(q, hot) {
  const s = q.s;
  let x = q.x, y = q.y;
  if (G.shake && G.shake.n === q.n) x += Math.sin(G.shake.t * 55) * s * 0.06;

  ctx.save();
  if (q.moon) {
    ctx.beginPath(); ctx.arc(x, y, s * 0.52, 0, 6.283);
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fill();
    ctx.strokeStyle = COL.chalk; ctx.lineWidth = Math.max(3, s * 0.045); ctx.stroke();
  } else {
    rr(x - s / 2, y - s / 2, s, s, s * 0.10);
    ctx.fillStyle = 'rgba(255,255,255,0.055)'; ctx.fill();
    ctx.strokeStyle = COL.chalk; ctx.lineWidth = Math.max(3, s * 0.045); ctx.stroke();
  }
  // numret, lite till vänster så Kotten får plats
  const numX = q.n === G.at ? x - s * 0.13 : x;
  text(String(q.n), numX, y - s * 0.02, s * 0.44, COL.chalk, 800);
  ctx.restore();

  if (hot) {
    const pu = 0.5 + 0.5 * Math.sin(G.t * 5.4);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,207,74,' + (0.45 + 0.4 * pu) + ')';
    ctx.lineWidth = Math.max(4, s * 0.075);
    if (q.moon) { ctx.beginPath(); ctx.arc(x, y, s * 0.56 + 3, 0, 6.283); ctx.stroke(); }
    else { rr(x - s / 2 - 3, y - s / 2 - 3, s + 6, s + 6, s * 0.13); ctx.stroke(); }
    ctx.restore();
  }
}

function drawKottenQ(q, w, wave) {
  const f = { x: q.x + q.s * 0.22, y: q.y + q.s * 0.46 };
  ctx.save();
  ctx.fillStyle = 'rgba(30,25,20,0.22)';
  ctx.beginPath();
  ctx.ellipse(f.x, f.y + 1, w * 0.30, w * 0.09, 0, 0, 6.283);
  ctx.fill();
  ctx.restore();
  KOTTEN.drawAtFeet(ctx, f.x, f.y, w, { wave: wave ? 1 : 0 });
}

function drawKottenAt(n, squash) {
  const q = LAY.byN[n];
  const w = LAY.kWidth * (1 + (squash || 0) * 0.12);
  drawKottenQ(q, w, false);
}

function drawCourse() {
  // startlinje under ruta 1
  const q1 = LAY.byN[1];
  const s = LAY.s;
  ctx.save();
  ctx.strokeStyle = COL.chalkSoft; ctx.lineWidth = Math.max(3, s * 0.045);
  ctx.beginPath();
  ctx.moveTo(q1.x - s * 0.95, q1.y + s * 0.62);
  ctx.lineTo(q1.x + s * 0.95, q1.y + s * 0.62);
  ctx.stroke();
  ctx.restore();

  LAY.sq.forEach(q => drawSquare(q, G.mode === 'spel' && G.hint && q.n === G.target));

  // Kotten: på rutan, eller i luften mellan två rutor
  if (G.hop) {
    const t = Math.min(1, G.hop.t / G.hop.dur);
    const e = t;
    const x = G.hop.from.x + (G.hop.to.x - G.hop.from.x) * e;
    const y = G.hop.from.y + (G.hop.to.y - G.hop.from.y) * e - Math.sin(Math.PI * t) * LAY.s * 0.85;
    const w = LAY.kWidth;
    ctx.save();
    ctx.fillStyle = 'rgba(30,25,20,0.18)';
    const q = LAY.byN[G.hop.toN];
    ctx.beginPath(); ctx.ellipse(x, q.y + q.s * 0.46, w * 0.26, w * 0.08, 0, 0, 6.283); ctx.fill();
    ctx.restore();
    KOTTEN.drawAtFeet(ctx, x + LAY.s * 0.22, y + LAY.s * 0.46, w, {});
  } else {
    const squash = G.landT > 0 ? Math.sin((G.landT / 0.20) * Math.PI) : 0;
    drawKottenAt(G.at, -squash);
  }
}

function starPath(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rr2 = i % 2 ? r * 0.46 : r;
    const px = x + Math.cos(a) * rr2, py = y + Math.sin(a) * rr2;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawHud() {
  // stjärnrad uppe till höger
  const st = LAY.stars, r = st.r;
  const gap = r * 2.35;
  for (let i = 0; i < 6; i++) {
    const x = st.x - (5 - i) * gap;
    starPath(x, st.y, r);
    if (i < G.stars) { ctx.fillStyle = COL.star; ctx.fill(); ctx.strokeStyle = COL.starEdge; }
    else { ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fill(); ctx.strokeStyle = 'rgba(253,248,236,0.55)'; }
    ctx.lineWidth = Math.max(1.5, r * 0.16);
    ctx.stroke();
  }

  // högtalarknapp uppe till vänster: säg meningen igen
  const sp = LAY.speaker;
  ctx.save();
  ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r, 0, 6.283);
  ctx.fillStyle = 'rgba(255,248,236,0.92)'; ctx.fill();
  ctx.strokeStyle = 'rgba(63,49,38,0.18)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = COL.ink;
  const k = sp.r * 0.42;
  ctx.beginPath();
  ctx.moveTo(sp.x - k * 0.9, sp.y - k * 0.34);
  ctx.lineTo(sp.x - k * 0.42, sp.y - k * 0.34);
  ctx.lineTo(sp.x + k * 0.08, sp.y - k * 0.85);
  ctx.lineTo(sp.x + k * 0.08, sp.y + k * 0.85);
  ctx.lineTo(sp.x - k * 0.42, sp.y + k * 0.34);
  ctx.lineTo(sp.x - k * 0.9, sp.y + k * 0.34);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = COL.ink; ctx.lineWidth = Math.max(2, sp.r * 0.09); ctx.lineCap = 'round';
  for (let i = 1; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(sp.x + k * 0.18, sp.y, k * (0.34 + i * 0.30), -0.85, 0.85);
    ctx.stroke();
  }
  ctx.restore();

  // meningen som sägs, mellan högtalaren och stjärnorna
  if (G.msg && G.msgT > 0) {
    const gap = r * 2.35;
    const starsLeft = st.x - 5 * gap - r;
    const left = sp.x + sp.r + 8, right = starsLeft - 8;
    const room = right - left;
    let size = Math.max(13, Math.min(LAY.s * 0.30, 26));
    while (size > 11 && measure(G.msg, size) + size * 1.2 > room) size -= 1;
    const w = measure(G.msg, size) + size * 1.2;
    if (w <= room && room > 60) {
      const x = left + room / 2;
      const y = st.y;
      ctx.fillStyle = 'rgba(255,248,236,0.92)';
      rr(x - w / 2, y - size * 0.95, w, size * 1.9, size);
      ctx.fill();
      text(G.msg, x, y, size, COL.ink, 700);
    }
  }
}

function drawIntro() {
  drawGround();
  LAY.sqI.forEach(q => drawSquare(q, false));
  drawKottenQ(LAY.sqI[0], LAY.sI * 0.71, true);

  const s = Math.max(15, Math.min(W, H) * 0.036);
  const r = Math.max(24, Math.min(W, H) * 0.075);
  const cy = H - r - s * 1.35 - 16;
  const titleY = (H * 0.585 + (cy - r)) / 2 - s * 0.2;
  text('Hoppa hage', W / 2, titleY, s * 2.1, COL.cream, 800);
  ctx.save();
  ctx.shadowColor = 'rgba(30,35,42,0.55)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 2;
  text('Lyssna och hoppa till rätt ruta', W / 2, titleY + s * 1.55, s * 0.88, 'rgba(255,248,236,0.92)', 600);
  ctx.restore();

  // BÖRJA
  const cx = W / 2;
  const pu = 1 + 0.035 * Math.sin(G.t * 6.2);
  ctx.save();
  ctx.shadowColor = 'rgba(20,30,20,0.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.beginPath(); ctx.arc(cx, cy, r * pu, 0, 6.283);
  ctx.fillStyle = COL.play; ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.26, cy - r * 0.36);
  ctx.lineTo(cx + r * 0.40, cy);
  ctx.lineTo(cx - r * 0.26, cy + r * 0.36);
  ctx.closePath(); ctx.fillStyle = COL.cream; ctx.fill();
  const lw = measure('Börja', s * 0.8) + s * 1.1;
  ctx.fillStyle = 'rgba(255,248,236,0.92)';
  rr(W / 2 - lw / 2, cy + r * 1.05, lw, s * 1.15, s * 0.58);
  ctx.fill();
  text('Börja', W / 2, cy + r * 1.05 + s * 0.57, s * 0.78, COL.ink, 700);
  G.startBtn = { x: cx, y: cy, r: r * 1.18 };
}

function drawSpel() {
  drawGround();
  drawCourse();
  drawHud();
}

function drawFest() {
  drawGround();
  drawCourse();
  // konfetti
  G.confetti.forEach(c => {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.fillStyle = c.col;
    ctx.fillRect(-c.r, -c.r * 0.6, c.r * 2, c.r * 1.2);
    ctx.restore();
  });
  // pill
  const size = Math.max(15, Math.min(W, H) * 0.045);
  const t = 'Bra jobbat!';
  const w = measure(t, size) + size * 2.2;
  ctx.fillStyle = 'rgba(255,248,236,0.95)';
  rr(W / 2 - w / 2, LAY.topPad * 0.16, w, size * 2, size);
  ctx.fill();
  text(t, W / 2, LAY.topPad * 0.16 + size, size, COL.ink, 800);

  // igen-knapp nere till vänster
  const r = Math.max(36, Math.min(W, H) * 0.062);
  const cx = Math.max(r + 18, W * 0.10), cy = H - LAY.botPad - r - 14;
  const pu = 1 + 0.035 * Math.sin(G.t * 6.2);
  ctx.save();
  ctx.shadowColor = 'rgba(20,30,20,0.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  ctx.beginPath(); ctx.arc(cx, cy, r * pu, 0, 6.283);
  ctx.fillStyle = COL.play; ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.46, -0.6, 4.2);
  ctx.strokeStyle = COL.cream; ctx.lineWidth = r * 0.17; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath();
  const ax = cx + Math.cos(-0.6) * r * 0.46, ay = cy + Math.sin(-0.6) * r * 0.46;
  ctx.moveTo(ax - r * 0.16, ay - r * 0.20);
  ctx.lineTo(ax + r * 0.06, ay + r * 0.10);
  ctx.lineTo(ax - r * 0.28, ay + r * 0.14);
  ctx.closePath(); ctx.fillStyle = COL.cream; ctx.fill();
  G.igenBtn = { x: cx, y: cy, r: r * 1.2 };
}

function draw() {
  try {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (G.mode === 'intro') drawIntro();
    else if (G.mode === 'fest') drawFest();
    else drawSpel();
  } catch (e) {
    (window.__errs = window.__errs || []).push(String(e && e.message));
  }
}

/* ---------- inmatning ---------- */
function pos(e) {
  const r = cv.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function squareAt(p) {
  let best = null, bd = 1e9;
  LAY.sq.forEach(q => {
    const half = q.s * (q.moon ? 0.55 : 0.52);
    const dx = Math.abs(p.x - q.x), dy = Math.abs(p.y - q.y);
    if (dx < half && dy < half) {
      const d = Math.hypot(dx, dy);
      if (d < bd) { bd = d; best = q; }
    }
  });
  return best;
}
function near(p, b) { return b && Math.hypot(p.x - b.x, p.y - b.y) < b.r; }

cv.addEventListener('pointerdown', (e) => {
  unlockAudio();
  e.preventDefault();
  const p = pos(e);
  if (G.mode === 'intro') {
    if (near(p, G.startBtn)) { G.startBtn = null; startGame(); }
    return;
  }
  if (G.mode === 'fest') {
    if (near(p, G.igenBtn)) { G.igenBtn = null; startGame(); return; }
    const q = squareAt(p);
    if (q) tryHop(q.n);
    return;
  }
  // spel: högtalaren upprepar, rutorna hoppas
  if (near(p, { x: LAY.speaker.x, y: LAY.speaker.y, r: LAY.speaker.r * 1.25 })) {
    G.msg = currentAsk(); G.msgT = 3;
    say(currentAsk(), true);
    return;
  }
  const q = squareAt(p);
  if (q) tryHop(q.n);
}, { passive: false });

window.addEventListener('resize', layout);
window.addEventListener('orientationchange', () => setTimeout(layout, 250));

/* ---------- loop ---------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

layout();
requestAnimationFrame(frame);

/* ---------- testkrok ---------- */
window.__hh = {
  state: () => ({
    mode: G.mode, round: G.round, step: G.step, target: G.target, at: G.at,
    stars: G.stars, misses: G.misses, hint: G.hint, hop: !!G.hop, lock: G.lock,
    msg: G.msg, queue: G.queue.length,
    squares: LAY.sq.map(q => ({ n: q.n, x: Math.round(q.x), y: Math.round(q.y), s: Math.round(q.s) }))
  }),
  start: () => startGame(),
  tap: (n) => { tryHop(n); return G.target; },
  tick: (n) => { for (let i = 0; i < (n || 30); i++) update(0.033); return G.mode; },
  fest: () => tillFest(),
  layout: () => layout(),
  rects: () => ({
    W, H, s: LAY.s, land: LAY.land,
    start: G.startBtn ? { x: Math.round(G.startBtn.x), y: Math.round(G.startBtn.y), r: Math.round(G.startBtn.r) } : null,
    speaker: { x: Math.round(LAY.speaker.x), y: Math.round(LAY.speaker.y), r: Math.round(LAY.speaker.r) },
    stars: { x: Math.round(LAY.stars.x), y: Math.round(LAY.stars.y) },
    kotten: LAY.byN[G.at] ? { x: Math.round(LAY.byN[G.at].x), y: Math.round(LAY.byN[G.at].y + LAY.s * 0.46), w: Math.round(LAY.kWidth) } : null
  })
};
