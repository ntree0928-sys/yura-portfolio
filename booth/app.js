// Yura's Photo Booth
// 새 부스 추가: BOOTHS 에 한 덩어리를 더하고 img/thumb_이름.jpg (2:3 세로)를 넣으면 첫 화면 카드가 자동으로 생깁니다.
// 새 효과 추가: 부스의 fx 에 한 줄을 더하세요. 아래 항목을 자유롭게 섞을 수 있습니다.
//   hat 모자 · rain 떨어지는 것 [시트, 비율, 크기] · magnet 몸에 달라붙는 정도 0~1 · rate 초당 개수
//   say 배경에 가득 반복할 글자 · palm 손바닥 뽑기 · pile 배경 채우기 · big 크게 날리기 · orbit 머리 주위 돌기 · crown 머리 뒤 부채 · blue 청사진
import {FaceLandmarker, HandLandmarker, ImageSegmenter} from './lib/vision.js';
const $ = i => document.getElementById(i), {PI, min, max, abs, hypot, random, floor, round, sin, cos} = Math;
const rr = (a, b) => a + random() * (b - a), pick = a => a[floor(random() * a.length)], clamp = (v, a, b) => max(a, min(b, v));

// 소품 시트: [장 수, 한 장의 픽셀 크기]
const SHEETS = {note: [12, 320], coin: [6, 160], pouch: [5, 384], plan: [12, 512], tool: [4, 256], sheep: [9, 512], helmet: [9, 512], model: [5, 512]};
const HATS = {sheep: {ext: 2.2, off: .25, k: .56}, helmet: {ext: 2.05, off: .45, k: .5}};
const MONEY = [['note', 6, .92], ['coin', 3, .34], ['pouch', 2, .6]], DRAW = [['plan', 5, .95], ['tool', 2, .7], ['foam', 6, .07]];
const BOOTHS = {
  bok: {
    name: '새해 복', tag: 'NEW', gate: '복 받을 준비 됐어요?', bg: '#23694a', accent: '#f6c9cf', back: 'note', item: 'pouch', itemK: 2.1,
    items: ['재물복', '인연복', '잠복', '먹을복', '합격복'], foot: '2027 새해 복 많이 받으세요',
    fx: [
      {name: '복 달라붙기', rain: MONEY, magnet: .9, rate: 20, help: '가만히 있으면 복이 달라붙고, 고개를 세게 흔들면 우수수 떨어져요'},
      {name: '양털 모자', hat: 'sheep'},
      {name: '올해의 복 뽑기', palm: 1, help: '손바닥을 활짝 펴면 올해의 복이 나와요. 주먹을 쥐었다 펴면 다시 뽑아요'},
      {name: '돈방석', pile: 'note', help: '배경이 돈으로 꽉 찰 때까지 잠깐 기다려 주세요'},
      {name: '달러 부채', crown: 'note'},
      {name: '동전 샤워', rain: [['coin', 1, .36]], magnet: .5, rate: 26},
      {name: '복주머니 회전', orbit: 'pouch', orbitK: .56},
      {name: '왕달러', big: 'note'},
      {name: '복 풀세트', hat: 'sheep', rain: MONEY, magnet: .8, rate: 14, palm: 1, pile: 'note', help: '전부 한꺼번에! 손바닥을 펴면 뽑기도 돼요'}
    ]
  },
  arch: {
    name: '건축과 생존', tag: 'NEW', gate: '마감까지 살아남기', bg: '#1d4fc4', accent: '#ffce1f', back: 'plan', item: 'model', itemK: 2.7,
    items: ['새벽 3시의 박공집', '어긋난 유리탑', '아치 파빌리온', '빙글빙글 계단탑', '루버 타워'], foot: '건축과 생존 기록 2027',
    fx: [
      {name: '도면 폭탄', rain: DRAW, magnet: .75, rate: 18, help: '도면이 몸에 달라붙어요. 고개를 세게 흔들면 떨어져요'},
      {name: '안전안전안전', hat: 'helmet', say: '안전'},
      {name: '모형 뽑기', palm: 1, help: '손바닥을 활짝 펴면 모형이 나와요. 주먹을 쥐었다 펴면 다시 뽑아요'},
      {name: '도면에 파묻히기', pile: 'plan', help: '배경이 도면으로 꽉 찰 때까지 잠깐 기다려 주세요'},
      {name: '청사진', blue: 1},
      {name: '스티로폼 눈', rain: [['foam', 1, .08]], magnet: .75, rate: 60, help: '스티로폼 가루가 몸에 쌓여요. 고개를 흔들면 떨어져요'},
      {name: '모형 회전', orbit: 'model', orbitK: .74},
      {name: '왕도면', big: 'plan'},
      {name: '마감 풀세트', hat: 'helmet', rain: DRAW, magnet: .7, rate: 14, palm: 1, pile: 'plan', help: '전부 한꺼번에! 손바닥을 펴면 뽑기도 돼요'}
    ]
  }
};
const DF = '"Pretendard Variable",-apple-system,"Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif', TF = DF;

// ---------- 이미지
const IMG = {}, imgReady = Promise.all(Object.keys(SHEETS).map(async k => { const i = new Image(); i.src = `img/${k}.webp`; await i.decode(); IMG[k] = i; }));
const cell = (k, i) => { const [n, s] = SHEETS[k], c = min(n, 6); return [(i % c) * s, floor(i / c) * s, s]; };
function sprite(c, k, i, x, y, size, rot = 0) {
  if (k === 'foam') { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, size / 2, 0, 7); c.fill(); c.fillStyle = 'rgba(90,100,120,.22)'; c.beginPath(); c.arc(x + size * .1, y + size * .14, size * .3, 0, 7); c.fill(); return; }
  if (!IMG[k]) return; const [sx, sy, s] = cell(k, i);
  if (rot) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(IMG[k], sx, sy, s, s, -size / 2, -size / 2, size, size); c.restore(); }
  else c.drawImage(IMG[k], sx, sy, s, s, x - size / 2, y - size / 2, size, size);
}

// ---------- 첫 화면 카드
const cards = Object.entries(BOOTHS).map(([k, b]) => `<button class="card" data-go="${k}" style="--k:${b.bg}"><img src="img/thumb_${k}.jpg" alt="">${b.tag ? `<b>${b.tag}</b>` : ''}<span class="pill">${b.name}</span></button>`);
cards.push(`<div class="card soon">${$('i-star').innerHTML}곧 열려요</div>`); while (cards.length % 3 || cards.length < 9) cards.push('<div class="card none"></div>'); $('grid').innerHTML = cards.join('');

// ---------- 추적 모델
const FILES = [['lib/vision_wasm_internal.wasm', 9502124], ['lib/hand_landmarker.json', 10425490], ['lib/face_landmarker.json', 5011478], ['lib/selfie_segmenter.json', 332730]]; // json 은 구글 MediaPipe 모델을 글자로 담은 것
let bufsP, models, face, hand, seg;
const nap = (ms = 40) => new Promise(r => setTimeout(r, ms));
let pct = 0; const progress = p => { pct = p; $('bar').firstElementChild.style.transform = `translateX(${(p * .85 - 1) * 100}%)`; if (waitStep === 'load') $('ws').textContent = p < 1 ? `효과 내려받는 중 ${round(p * 100)}%` : '받은 효과를 펼치는 중'; };
const getFiles = () => bufsP ||= (async () => {
  const total = FILES.reduce((a, f) => a + f[1], 0); let got = 0;
  return await Promise.all(FILES.map(async ([u]) => {
    const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status);
    const rd = r.body.getReader(), parts = []; let n = 0;
    for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); n += value.length; got += value.length; progress(min(1, got / total)); }
    const b = new Uint8Array(n); let o = 0; for (const p of parts) { b.set(p, o); o += p.length; }
    if (!u.endsWith('.json')) return b; const t = atob(JSON.parse(new TextDecoder().decode(b)).base64), m = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) m[i] = t.charCodeAt(i); return m;
  }));
})().catch(e => { bufsP = null; throw e; });
// 준비하는 동안은 화면이 잠깐씩 굳는다. 단계마다 쉬어서 대기 화면이 계속 움직이게 한다
const loadModels = () => models ||= (async () => {
  const bufs = await getFiles();
  const fs = {wasmLoaderPath: new URL('lib/vision_wasm_internal.js', document.baseURI).href, wasmBinaryPath: new URL('lib/vision_wasm_internal.wasm', document.baseURI).href};
  const make = async (C, b, o) => { for (const delegate of ['GPU', 'CPU']) try { return await C.createFromOptions(fs, {baseOptions: {modelAssetBuffer: b.slice(), delegate}, runningMode: 'VIDEO', ...o}); } catch (e) { if (delegate === 'CPU') throw e; } };
  const step = (n, t) => { $('bar').firstElementChild.style.transform = `translateX(${(.85 + n * .05 - 1) * 100}%)`; $('ws').textContent = t; return nap(60); }, [c, x] = mk(256, 256); x.fillRect(0, 0, 256, 256);
  await step(0, '얼굴 찾는 법 익히는 중'); face = await make(FaceLandmarker, bufs[2], {numFaces: 2}); await nap(); face.detectForVideo(c, 1);
  await step(1, '손바닥 알아보는 중'); hand = await make(HandLandmarker, bufs[1], {numHands: 2}); await nap(); hand.detectForVideo(c, 1);
  await step(2, '소품 꺼내는 중'); seg = await make(ImageSegmenter, bufs[3], {outputConfidenceMasks: true, outputCategoryMask: false}); await nap(); seg.segmentForVideo(c, 1).close?.(); bufsP = null; await step(3, '다 됐어요');
})().catch(e => { models = null; throw e; });
let waitStep = '', slowT;
function waiting(step, title, sub) { waitStep = step; clearTimeout(slowT); const w = $('wait'); if (!step) { w.classList.add('bye'); setTimeout(() => { if (!waitStep) w.hidden = true; }, 380); return; } w.hidden = false; w.classList.remove('bye'); $('wt').textContent = title; $('ws').textContent = sub; $('bar').hidden = step !== 'load'; if (step === 'load') { progress(pct); slowT = setTimeout(() => { $('wt').textContent = '조금만 더 기다려 주세요'; }, 14000); } }

// ---------- 무대. 좌표는 모두 W x H 기준이고, 작은 칸에는 줄여서 그린다
const cv = $('cv'), cx = cv.getContext('2d');
function mk(w, h, o) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', o)]; }
let live = false, W = 810, H = 1080, B, key, src, isPhoto = false, stream, run = 0, busy = false, S = [], cur = 0, gridOn = true, mode = 'one';
const A = {size: 1, x: 0, y: 0, zoom: 1};
const [base, bx] = mk(W, H), [person, px] = mk(W, H), [det, dx] = mk(480, 360), [sc, sx] = mk(256, 256), [mc, mx] = mk(256, 256), [bp, bpx] = mk(270, 360, {willReadFrequently: true});
const MASK = new Float32Array(65536), mimg = mx.createImageData(256, 256); mimg.data.fill(255);
const bodyAt = (x, y) => { const i = floor(x / W * 256), j = floor(y / H * 256); return i < 0 || j < 0 || i > 255 || j > 255 ? 0 : MASK[j * 256 + i]; };
let faces = [], hands = [], lucky = null, tick = 0, last = 0, hasMask = false;
const PQ = .5; // 배경 더미는 반 크기로 쌓아 둔다
const fresh = e => ({e, parts: [], fx: [], spawn: 0, bigT: 0, fill: 0, t: 0, born: new Map(), pile: null});
function size(portrait) {
  [W, H] = portrait ? [810, 1080] : [1200, 900]; for (const c of [cv, base, person]) { c.width = W; c.height = H; }
  det.width = bp.width = portrait ? 360 : 480; det.height = bp.height = portrait ? 480 : 360; $('stage').style.setProperty('--ar', W / H);
  for (const c of document.querySelectorAll('.tile canvas')) { c.width = portrait ? 300 : 400; c.height = portrait ? 400 : 300; }
}
function reset() { faces = []; hands = []; hasMask = false; MASK.fill(0); S = B.fx.map(fresh); }

function track(t) {
  dx.drawImage(base, 0, 0, det.width, det.height);
  const fr = face.detectForVideo(det, t).faceLandmarks.map(l => {
    const p = i => [l[i].x * W, l[i].y * H], a = p(234), b = p(454), top = p(10), chin = p(152), nose = p(1);
    const w = hypot(b[0] - a[0], b[1] - a[1]), h = hypot(chin[0] - top[0], chin[1] - top[1]);
    return {x: (top[0] + chin[0]) / 2, y: (top[1] + chin[1]) / 2, tx: top[0], ty: top[1], w: max(w, h * .68), h, roll: Math.atan2(chin[0] - top[0], chin[1] - top[1]) * -1, yaw: ((nose[0] - a[0]) / ((b[0] - a[0]) || 1) - .5) * 1.9, seen: t, vx: 0, vy: 0};
  });
  const nx = [];
  for (const f of fr) {
    const o = faces.filter(o => !nx.includes(o)).sort((p, q) => hypot(p.x - f.x, p.y - f.y) - hypot(q.x - f.x, q.y - f.y))[0];
    if (o && hypot(o.x - f.x, o.y - f.y) < f.w * 1.4) { const dt = max(.012, (t - o.seen) / 1000); f.vx = (f.x - o.x) / dt; f.vy = (f.y - o.y) / dt; for (const k in f) o[k] = k === 'seen' ? t : o[k] + (f[k] - o[k]) * .6; nx.push(o); } else nx.push(f);
  }
  faces = nx.concat(faces.filter(o => !nx.includes(o) && t - o.seen < 350));
  if (tick % 2) readHands(hand.detectForVideo(det, t).landmarks, t); else {
    sx.drawImage(base, 0, 0, 256, 256); const r = seg.segmentForVideo(sc, t), m = r.confidenceMasks[0].getAsFloat32Array(), k = hasMask ? .6 : 1, d = mimg.data;
    for (let i = 0; i < 65536; i++) { const v = MASK[i] += (m[i] - MASK[i]) * k, q = clamp((v - .3) / .42, 0, 1); d[i * 4 + 3] = q * q * (3 - 2 * q) * 255; }
    mx.putImageData(mimg, 0, 0); hasMask = true; r.close?.();
  }
}
function readHands(ls, t) {
  const nx = [];
  for (const l of ls) {
    const p = i => [l[i].x * W, l[i].y * H], d = (a, b) => hypot(p(a)[0] - p(b)[0], p(a)[1] - p(b)[1]), s = d(0, 9), pc = [0, 5, 9, 13, 17].map(p);
    const x = pc.reduce((a, q) => a + q[0], 0) / 5, y = pc.reduce((a, q) => a + q[1], 0) / 5, s2 = max(s, d(5, 17) * 1.15);
    const open = [[8, 6], [12, 10], [16, 14], [20, 18]].filter(([a, b]) => d(a, 0) > d(b, 0) * 1.12).length >= 3, up = clamp((p(0)[1] - p(9)[1]) / s2, 0, 1);
    let o = hands.find(o => !nx.includes(o) && hypot(o.x - x, o.y - y) < s2 * 2.2);
    if (o) { const dt = max(.02, (t - o.seen) / 1000); o.vx = (x - o.x) / dt; o.vy = (y - o.y) / dt; o.x += (x - o.x) * .6; o.y += (y - o.y) * .6; o.s += (s2 - o.s) * .4; o.up += (up - o.up) * .3; } else o = {x, y, s: s2, up, vx: 0, vy: 0, o: 0, c: 0, item: -1, born: 0};
    const dt = o.seen ? min(.2, (t - o.seen) / 1000) : 0; if (open) { o.o += dt; o.c = 0; } else { o.c += dt; o.o = 0; } o.seen = t; nx.push(o);
    if (open && o.o > .3 && o.item < 0) { let i; do i = floor(random() * 5); while (B.items[i] === lucky); o.item = i; o.born = t; lucky = B.items[i]; }
    if (o.c > .22) o.item = -1;
  }
  hands = nx.concat(hands.filter(o => !nx.includes(o) && t - o.seen < 400));
}
const burst = (s, x, y, k) => { for (let i = 0; i < 26; i++) { const a = rr(0, 6.28), v = rr(1.5, 5) * k; s.fx.push({x, y, vx: cos(a) * v, vy: sin(a) * v - k, r: rr(.03, .075) * k, c: pick(['#fff', B.accent, B.bg, '#ffb7c8']), t: rr(.5, 1)}); } };

// ---------- 떨어지고 달라붙기
const main = () => faces[0] || {x: W / 2, y: H * .4, tx: W / 2, ty: H * .27, w: W * .3, h: W * .4, roll: 0, vx: 0, vy: 0};
const nearFace = (x, y, k = 1) => faces.some(f => ((x - f.x) / (f.w * .68 * k)) ** 2 + ((y - f.y + f.h * .1) / (f.h * .78 * k)) ** 2 < 1);
function target() { for (let i = 0; i < 40; i++) { const x = rr(.03, .97) * W, y = rr(.12, .97) * H; if (bodyAt(x, y) > .75 && !nearFace(x, y, 1.12) && !hands.some(h => hypot(h.x - x, h.y - y) < h.s * 1.2)) return [x, y]; } }
const side = s => { let x; for (let i = 0; i < 12; i++) { x = rr(-.05, 1.05) * W; if (!faces.some(o => abs(o.x - x) < o.w * .55 + s * .4)) break; } return x; };
function addRain(q, big) {
  const e = q.e, f = main(); let r = e.rain?.[0]; if (!big) { let n = random() * e.rain.reduce((a, r) => a + r[1], 0); for (const c of e.rain) if ((n -= c[1]) < 0) { r = c; break; } }
  const k = big ? e.big : r[0], n = SHEETS[k]?.[0] || 1, s = f.w * A.size * (big ? rr(1.7, 2.7) : r[2] * rr(.8, 1.15)), to = !big && hasMask && random() < e.magnet && target();
  q.parts.push({k, i: floor(random() * n), x: to ? clamp(to[0] + rr(-.5, .5) * W, 0, W) : side(s), y: -s, vx: rr(-60, 60), vy: rr(60, 200), r: k === 'pouch' ? rr(-.4, .4) : rr(-3, 3), vr: rr(-1.6, 1.6), s, to, st: 0, a: 0, ph: rr(0, 6), big});
}
function letGo(p, vx, vy) { p.st = 0; p.to = null; p.free = 1; p.vx = vx + rr(-160, 160); p.vy = vy - rr(40, 260); p.vr = rr(-6, 6); }
function step(q, dt, t, small) {
  const e = q.e, f = main(); q.t += dt;
  if (e.rain && q.parts.length < (small ? 70 : 230)) { q.spawn += dt * e.rate * (small ? .7 : 1); while (q.spawn > 1) { addRain(q); q.spawn--; } }
  if (e.big && !q.warm) { q.warm = 1; for (let i = 0; i < 4; i++) { addRain(q, 1); q.parts[i].y = rr(.05, .7) * H; } }
  if (e.big && (q.bigT += dt) > .3) { q.bigT = 0; addRain(q, 1); }
  const shake = faces.find(o => abs(o.vx) > o.w * 6.5); let stuck = 0;
  for (const p of q.parts) {
    if (p.st) {
      stuck++; const o = p.f && faces.includes(p.f) ? p.f : null; if (o) { p.x = o.x + p.ox * o.w; p.y = o.y + p.oy * o.w; }
      p.a += dt; if (shake) { letGo(p, shake.vx * .5, -120); continue; }
      const h = hands.find(h => hypot(h.vx, h.vy) > f.w * 5 && hypot(h.x - p.x, h.y - p.y) < f.w * .55); if (h) { letGo(p, h.vx * .5, h.vy * .4); continue; }
      if (bodyAt(p.x, p.y) < .3 || nearFace(p.x, p.y, .85)) { if ((p.off = (p.off || 0) + dt) > .25) letGo(p, 0, 120); } else p.off = 0;
      continue;
    }
    if (p.to) {
      const ax = p.to[0] - p.x, ay = p.to[1] - p.y, d = hypot(ax, ay) || 1; p.vx += (ax / d * 1500 - p.vx * 2.2) * dt; p.vy += (ay / d * 1500 - p.vy * 1.6) * dt; p.life = (p.life || 0) + dt;
      if (d < max(26, hypot(p.vx, p.vy) * dt * 1.2) || p.life > 2.6) {
        if (bodyAt(p.x, p.y) > .5 && !nearFace(p.x, p.y)) { p.st = 1; p.a = 0; p.f = faces.slice().sort((a, b) => hypot(a.x - p.x, a.y - p.y) - hypot(b.x - p.x, b.y - p.y))[0]; if (p.f) { p.ox = (p.x - p.f.x) / p.f.w; p.oy = (p.y - p.f.y) / p.f.w; } p.to = null; continue; } p.to = null;
      }
    } else { p.vy += ((p.free ? 1500 : 420) - p.vy * (p.free ? 1.2 : 1.6)) * dt; p.vx += sin(t / 400 + p.ph) * 260 * dt - p.vx * .6 * dt; }
    for (const o of faces) { const ex = p.x - o.x, ey = p.y - o.y, R = o.w * .62 + p.s * (p.big ? .1 : .42); if (abs(ex) < R && ey > -o.h * .9 - p.s * .4 && ey < o.h * .62 + p.s * .3) p.vx += (ex < 0 ? -1 : 1) * 5200 * (1 - abs(ex) / R) * dt; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; if (p.big) p.x = clamp(p.x, p.s * .12, W - p.s * .12);
  }
  q.parts = q.parts.filter(p => p.y < H + p.s); if (stuck > (small ? 45 : e.rate > 50 ? 170 : 95)) letGo(q.parts.find(p => p.st), 0, 0);
  for (const s of q.fx) { s.vy += 1400 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt; } q.fx = q.fx.filter(s => s.t > 0);
  if (e.pile && q.fill < 1.12) {
    q.pile ||= mk(round(W * PQ), round(H * PQ)); const pl = q.pile[1], from = q.fill; q.fill += dt / 3.5; const n = round((q.fill - from) * 620); pl.setTransform(PQ, 0, 0, PQ, 0, 0);
    for (let i = 0; i < n; i++) { const s = rr(.2, .29) * max(W, H) * A.size; sprite(pl, e.pile, floor(random() * SHEETS[e.pile][0]), rr(-.05, 1.05) * W, H * (1.05 - q.fill) + rr(-.02, .2) * H, s, rr(0, 6.28)); }
    pl.globalCompositeOperation = 'source-atop'; pl.fillStyle = `rgba(20,10,20,${.35 * dt})`; pl.fillRect(0, 0, W, H); pl.globalCompositeOperation = 'source-over';
  }
}

// ---------- 그리기
function grab() {
  const sw = src.videoWidth || src.width, sh = src.videoHeight || src.height; if (!sw) return false;
  const k = max(W / sw, H / sh) * A.zoom, w = sw * k, h = sh * k; bx.save(); if (!isPhoto) { bx.translate(W, 0); bx.scale(-1, 1); } bx.drawImage(src, (W - w) / 2, (H - h) * .42, w, h); bx.restore(); return true;
}
function cutPerson() { px.globalCompositeOperation = 'copy'; px.drawImage(base, 0, 0); px.globalCompositeOperation = 'destination-in'; px.imageSmoothingQuality = 'high'; px.drawImage(mc, 0, 0, W, H); px.globalCompositeOperation = 'source-over'; }
function blueprint() {
  const w = bp.width, h = bp.height; bpx.drawImage(base, 0, 0, w, h); const im = bpx.getImageData(0, 0, w, h), d = im.data, g = new Float32Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, a = min(x + 1, w - 1), b = max(x - 1, 0), n = min(y + 1, h - 1) * w, m = max(y - 1, 0) * w, e = hypot(g[y * w + a] - g[y * w + b], g[n + x] - g[m + x]), v = clamp((e - 9) / 42, 0, 1) * .95 + g[i] / 255 * .22; d[i * 4] = 24 + 231 * v; d[i * 4 + 1] = 70 + 185 * v; d[i * 4 + 2] = 178 + 77 * v; }
  bpx.putImageData(im, 0, 0);
}
function pill(c, txt, x, y, s) { c.font = `700 ${s}px ${DF}`; const w = c.measureText(txt).width + s * 1.3; x = clamp(x, w / 2 + 8, W - w / 2 - 8); y = clamp(y, s, H - s); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x - w / 2, y - s * .85, w, s * 1.7, s); c.fill(); c.fillStyle = B.bg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y + s * .04); }
const shade = (c, b, y) => { c.shadowColor = b ? 'rgba(0,0,0,.35)' : 'transparent'; c.shadowBlur = b; c.shadowOffsetY = y; };
function draw(c, q, t, small) {
  const e = q.e, k = c.canvas.width / W, sh = !small, ox = A.x * W * .5, oy = -A.y * H * .5; c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingQuality = small ? 'low' : 'medium';
  if (e.blue) return drawBlue(c, t); c.drawImage(base, 0, 0);
  const orb = e.orbit && faces.length ? faces.flatMap(f => [0, 1, 2, 3, 4].map(i => { const a = t / 900 + i * PI * .4, z = sin(a); return {i, z, x: f.x + ox + cos(a) * f.w * 1.3, y: f.ty - f.h * .16 + oy + z * f.h * .15, s: f.w * e.orbitK * A.size * (1 + z * .22)}; })).sort((a, b) => a.z - b.z) : [];
  if (hasMask && (e.pile || e.crown || e.say || orb.length)) {
    if (e.say) wall(c, e.say, t);
    if (e.pile && q.pile) c.drawImage(q.pile[0], 0, 0, W, H);
    if (e.crown) for (const f of faces) for (const i of [-5, 5, -4, 4, -3, 3, -2, 2, -1, 1, 0]) { const a = i * .33 + f.roll + sin(t / 500 + i) * .03, R = f.w * 1.12; c.save(); c.translate(f.x + ox + sin(a) * R, f.y + oy - cos(a) * R * 1.05); c.rotate(a - PI / 2); shade(c, sh ? 8 : 0, 3); sprite(c, e.crown, i % 3 ? 0 : 4, 0, 0, f.w * 1.5 * A.size); c.restore(); }
    for (const o of orb) if (o.z < 0) sprite(c, e.orbit, o.i, o.x, o.y, o.s); c.drawImage(person, 0, 0);
  }
  for (const p of q.parts) if (p.st) { const pop = p.a < .22 ? 1 + .28 * sin(p.a / .22 * PI) : 1; shade(c, sh && p.k !== 'foam' ? 7 : 0, 4); sprite(c, p.k, p.i, p.x, p.y, p.s * pop, p.r); } shade(c, 0, 0);
  if (e.hat && IMG[e.hat]) for (const f of faces) {
    const h = HATS[e.hat], z = SHEETS[e.hat][1], unit = f.w * h.k * 1.12 * A.size, s = unit * h.ext * 2, [ax, ay] = cell(e.hat, clamp(4 + round(f.yaw / .2), 0, 8));
    c.save(); c.translate(f.tx + ox, f.ty + oy); c.rotate(f.roll); c.drawImage(IMG[e.hat], ax, ay, z, z, -s / 2, -s / 2 - h.off * unit + f.h * .02, s, s); c.restore();
  }
  for (const p of q.parts) if (!p.st) sprite(c, p.k, p.i, p.x, p.y, p.s, p.r);
  for (const o of orb) if (o.z >= 0) { shade(c, sh ? 10 : 0, 5); sprite(c, e.orbit, o.i, o.x, o.y, o.s); } shade(c, 0, 0);
  if (e.palm) {
    const on = hands.filter(h => h.item >= 0);
    for (const h of on) {
      if (q.born.get(h) !== h.born) { if (q.born.size > 8) q.born.clear(); q.born.set(h, h.born); if (!small) burst(q, h.x, h.y - h.s * .5, h.s); }
      const a = (t - h.born) / 1000, z = a < .5 ? 1 - Math.pow(2, -9 * a) * cos(a * 15) : 1, s = h.s * B.itemK * z * A.size, x = h.x + ox, y = h.y + oy - s * (.12 + .3 * (1 - h.up)) + sin(t / 420) * h.s * .03;
      shade(c, sh ? 18 : 0, 8); sprite(c, B.item, h.item, x, y, s, sin(t / 700) * .04); shade(c, 0, 0); if (a > .25) pill(c, B.items[h.item], x, y + s * .5 + H * .022, H * .034);
    }
    if (small && !on.length && !e.hat) sprite(c, B.item, floor(t / 1100) % 5, W * .5, H * .68, min(W, H) * .5, sin(t / 300) * .06);
  }
  for (const s of q.fx) { c.globalAlpha = clamp(s.t * 2, 0, 1); c.fillStyle = s.c; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill(); } c.globalAlpha = 1;
  if (!small) mark(c);
}
// 안전 노랑 바탕에 글자를 줄마다 반대로 흘려보낸다
function wall(c, word, t) {
  const u = H / 9, line = (word + ' ').repeat(3).trim().replaceAll(' ', ''); c.fillStyle = '#ffce1f'; c.fillRect(0, 0, W, H); c.fillStyle = '#17171a'; c.font = `900 ${u * .98}px ${DF}`; c.textAlign = 'left'; c.textBaseline = 'middle'; const w = c.measureText(line).width;
  for (let i = 0; i < 9; i++) { const d = (t / 26 * (i % 2 ? 1 : -1) + i * w * .17) % w; for (let x = d - w; x < W; x += w) if (x + w > 0) c.fillText(line, x, u * (i + .54)); }
}
const mark = c => { c.font = `500 ${H * .017}px ${TF}`; c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.fillStyle = 'rgba(255,255,255,.85)'; c.fillText("Yura's Photo Booth", W - H * .018, H - H * .018); };
function drawBlue(c, t) {
  c.drawImage(bp, 0, 0, W, H); c.strokeStyle = 'rgba(255,255,255,.17)'; c.lineWidth = 1.5; c.beginPath(); for (let x = 0; x < W; x += H / 24) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = 0; y < H; y += H / 24) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
  c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 3; const m = H * .025, u = H * .021; c.strokeRect(m, m, W - m * 2, H - m * 2); c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = `700 ${u}px ${TF}`;
  const dim = (x1, y1, x2, y2, s, v) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); for (const [x, y] of [[x1, y1], [x2, y2]]) { c.moveTo(x - u * .5, y + u * .5); c.lineTo(x + u * .5, y - u * .5); } c.stroke(); c.save(); c.translate((x1 + x2) / 2, (y1 + y2) / 2); if (v) c.rotate(PI / 2); const z = c.measureText(s).width + u; c.fillStyle = '#1846b2'; c.fillRect(-z / 2, -u * .8, z, u * 1.6); c.fillStyle = '#fff'; c.fillText(s, 0, 0); c.restore(); };
  for (const f of faces) { const w = f.w * .56, y = f.ty - f.h * .42, x = f.x + f.w * .95; dim(f.x - w, y, f.x + w, y, '얼굴 폭 = 1모듈'); dim(x, f.ty, x, f.y + f.h / 2, '천장고 충분함', 1); c.setLineDash([16, 6, 3, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(f.x, y - u * 3); c.lineTo(f.x, H - m); c.stroke(); c.setLineDash([]); c.lineWidth = 3; }
  const w = H * .3, h = H * .085, x = W - m - w, y = H - m - h; c.fillStyle = 'rgba(24,70,178,.9)'; c.fillRect(x, y, w, h); c.strokeRect(x, y, w, h); c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = `700 ${u * 1.15}px ${TF}`; c.fillText('인물 정면도  S=1:1', x + u * .6, y + h * .32); c.font = `500 ${u * .8}px ${TF}`; c.fillText("Yura's Photo Booth  최종_진짜최종", x + u * .6, y + h * .7);
}
const behind = e => e.pile || e.crown || e.orbit || e.say;
let tc = [], turn = 0;
function loop(id) {
  if (id !== run) return; requestAnimationFrame(() => loop(id)); const t = performance.now(); if (t - last < 15) return; last = t; if (!grab()) return;
  if (live) { tick++; try { track(t); } catch (e) { if (tick < 5) console.warn(e); } }
  const go = (q, c, small) => { const dt = min(small ? .12 : .05, (t - (q.last || t - 16)) / 1000); q.last = t; step(q, dt, t, small); if (q.e.blue) blueprint(); draw(c, q, t, small); };
  const raw = c => { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(base, 0, 0, c.canvas.width, c.canvas.height); };
  if (gridOn) { if (live) { const L = [0, 1, 2].map(() => turn++ % S.length); if (hasMask && L.some(i => behind(S[i].e))) cutPerson(); for (const i of L) go(S[i], tc[i], true); } else tc.forEach(raw); }
  else if (live) { const e = S[cur].e; if (hasMask && behind(e)) cutPerson(); go(S[cur], cx, false); } else raw(cx);
}

// ---------- 화면 이동
const show = id => { for (const s of ['home', 'booth']) $(s).hidden = s !== id; scrollTo(0, 0); };
function stop() { run++; stopRec(); stream?.getTracks().forEach(t => t.stop()); stream = null; src = null; live = false; }
const flag = v => { try { if (v === undefined) return sessionStorage.getItem('cam'); v ? sessionStorage.setItem('cam', v) : sessionStorage.removeItem('cam'); } catch (e) {} };
let wantCam = false;
function open(k) {
  key = k; B = BOOTHS[k]; stop(); lucky = null; cur = 0; busy = false; 
  $('bname').textContent = "Yura's Photo Booth : " + B.name; $('gt').textContent = B.gate; $('help').hidden = $('count').hidden = true; waitStep = ''; $('wait').hidden = true; $('shot').disabled = $('flip').disabled = true;
  $('tiles').innerHTML = B.fx.map((e, i) => `<div class="tile"><canvas></canvas><span class="pill">${e.name}</span><button data-i="${i}" aria-label="${e.name}"></button>${e.help ? `<button class="q" data-q="${i}" aria-label="${e.name} 설명">?</button>` : ''}</div>`).join(''); tc = [...document.querySelectorAll('.tile canvas')].map(c => c.getContext('2d'));
  size(innerHeight > innerWidth); reset(); tuneReset(); toGrid(true); $('gate').hidden = false; gateMsg(flag() === k ? '카메라가 허용됐어요. 한 번만 더 눌러 주세요' : '카메라를 켜면 바로 시작돼요'); flag('');
  tray(); show('booth'); getFiles().catch(() => {}); if (wantCam) { wantCam = false; $('cam').onclick(); }
}
function toGrid(g) { gridOn = g; $('tiles').hidden = !g; $('stage').hidden = g; $('flip').setAttribute('aria-pressed', g); $('help').hidden = true; [...$('tiles').children].forEach((x, i) => x.toggleAttribute('data-on', i === cur)); const e = B.fx[cur]; $('hint').hidden = g || !e.help; $('hint').textContent = e.help || ''; clearTimeout(toGrid.t); toGrid.t = setTimeout(() => { $('hint').hidden = true; }, 4500); }
function choose(i) { cur = i; S[i] = fresh(B.fx[i]); toGrid(false); }
$('tiles').onclick = e => { const d = e.target.dataset; if (d.q) { const s = B.fx[d.q].help, h = $('help'); h.hidden = !h.hidden && h.textContent === s; h.textContent = s; } else if (d.i && live) choose(+d.i); };
$('help').onclick = () => { $('help').hidden = true; }; $('flip').onclick = () => { if (!busy && rec?.state !== 'recording') gridOn ? choose(cur) : toGrid(true); };
function gateMsg(m, off) { $('gm').textContent = m; $('cam').disabled = !!off; }
const WHY = {
  NotAllowedError: '카메라 권한이 막혀 있어요. 사파리나 크롬에서 열고, 주소창 옆 설정에서 카메라를 허용해 주세요', NotFoundError: '카메라를 찾지 못했어요. 사진으로 해보세요', NotReadableError: '다른 앱이 카메라를 쓰고 있어요. 그 앱을 끄고 다시 눌러 주세요',
  EncodingError: '이 사진은 열 수 없어요. 다른 사진을 골라 주세요', TimeoutError: '카메라 화면이 안 들어와요. 새로고침하고 다시 눌러 주세요'
};
// 화면부터 보여 주고, 소품과 추적은 준비되는 대로 얹는다
async function begin(getSrc, photo) {
  const k0 = key; gateMsg('', true); photo ? waiting('cam', '사진을 여는 중이에요', '') : waiting('cam', '카메라를 켜는 중이에요', '허용할지 물어보면 허용을 눌러 주세요'); let s;
  try { s = await getSrc(); } catch (e) { console.warn(e); stop(); $('gate').hidden = false; waitStep = ''; $('wait').hidden = true; gateMsg(`${WHY[e.name] || '카메라를 켜지 못했어요. 새로고침하고 다시 눌러 주세요'} (${e.name || '오류'})`); return; }
  if ($('booth').hidden || key !== k0) { stop(); return; }
  flag(''); if (photo) { stream?.getTracks().forEach(t => t.stop()); stream = null; } src = s; isPhoto = !!photo; size((s.videoHeight || s.height) > (s.videoWidth || s.width)); reset(); gateMsg(''); $('gate').hidden = true; const id = ++run; live = false; loop(id);
  if (!seg) waiting('load', '곧 시작해요', '효과를 준비하는 중'); await nap(80);
  try { document.fonts.load(`900 40px "Pretendard Variable"`, '안전').catch(() => {}); await Promise.all([loadModels(), imgReady]); if (id !== run) return; live = true; waiting(''); $('shot').disabled = $('flip').disabled = false; }
  catch (e) { console.warn(e); if (id === run) { stop(); waitStep = ''; $('wait').hidden = true; $('gate').hidden = false; gateMsg(`효과를 불러오지 못했어요. 인터넷을 확인하고 다시 눌러 주세요 (${String(e.message || e).slice(0, 60)})`); } }
}
$('cam').onclick = () => begin(async () => {
  if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotAllowedError');
  flag(key); const ask = v => navigator.mediaDevices.getUserMedia({audio: false, video: v});
  try { stream = await ask({facingMode: 'user', width: {ideal: 1280}, height: {ideal: 960}}); } catch (e) { if (e.name !== 'OverconstrainedError') throw e; stream = await ask(true); }
  const v = $('vid') || document.body.appendChild(Object.assign(document.createElement('video'), {id: 'vid'})); v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none';
  for (const a of ['playsinline', 'muted', 'autoplay']) v.setAttribute(a, ''); v.muted = true; v.srcObject = stream; v.play().catch(() => {});
  for (let i = 0; i < 80 && !(v.videoWidth && v.readyState > 1); i++) await wait(100); if (!v.videoWidth) throw new DOMException('', 'TimeoutError'); return v;
});
for (const i of document.querySelectorAll('.file')) i.onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f && !busy) begin(async () => { const im = new Image(); im.src = URL.createObjectURL(f); await im.decode(); const k = min(1, 1600 / max(im.naturalWidth, im.naturalHeight)), [c, x] = mk(round(im.naturalWidth * k), round(im.naturalHeight * k)); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(im.src); return c; }, true); };
for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => { wantCam = true; location.hash === '#' + b.dataset.go ? route() : location.hash = b.dataset.go; };
for (const b of document.querySelectorAll('[data-home]')) b.onclick = () => { history.replaceState(null, '', '#home'); route(); };
function route() { const k = location.hash.slice(1); if (BOOTHS[k]) open(k); else { stop(); show('home'); } }
addEventListener('hashchange', route);

// ---------- 조절
const AD = {size: ['a-size', v => v / 100, v => v + '%'], y: ['a-y', v => v / 100, v => v], x: ['a-x', v => v / 100, v => v], zoom: ['a-zoom', v => v / 100, v => (v / 100).toFixed(1) + '배']};
function tuneSync() { for (const k in AD) { const [i, f, s] = AD[k], v = +$(i).value; A[k] = f(v); $(i).nextElementSibling.textContent = s(v); } }
function tuneReset() { for (const k in AD) $(AD[k][0]).value = $(AD[k][0]).defaultValue; tuneSync(); }
$('adj').oninput = tuneSync; $('a-reset').onclick = tuneReset; $('tune').onclick = () => { const h = $('adj').hidden = !$('adj').hidden; $('tune').setAttribute('aria-pressed', !h); };
$('modes').onclick = e => { const m = e.target.closest('[data-m]')?.dataset.m; if (!m || busy || rec?.state === 'recording') return; if (m === 'video' && !recType) return; mode = m; for (const b of $('modes').children) b.setAttribute('aria-pressed', b.dataset.m === m); };

// ---------- 찍기
const wait = ms => new Promise(r => setTimeout(r, ms)), reel = []; // 찍은 것들. 페이지를 닫으면 사라진다
async function snap(id) {
  const n = $('count'); n.hidden = false; for (let i = 0; i < 4; i++) { [...n.children].forEach((x, k) => x.classList.toggle('on', k === i)); await wait(i < 3 ? 800 : 160); if (id !== run) { n.hidden = true; return null; } }
  const [c, x] = mk(W, H); x.drawImage(cv, 0, 0); const f = faces[0]; $('flash').className = ''; void $('flash').offsetWidth; $('flash').className = 'on'; setTimeout(() => { $('count').hidden = true; }, 200); return {c, face: f && {x: f.x, y: f.y, w: f.w}};
}
const jpg = c => new Promise(r => c.toBlob(r, 'image/jpeg', .93));
const thumb = c => { const [m, y] = mk(116, 116), q = min(c.width, c.height); y.drawImage(c, (c.width - q) / 2, (c.height - q) / 2, q, q, 0, 0, 116, 116); return m.toDataURL('image/jpeg', .8); };
$('shot').onclick = async () => {
  if (mode === 'video') { if (gridOn) choose(cur); return rec?.state === 'recording' ? stopRec() : startRec(); }
  if (busy) return; busy = true; $('shot').disabled = true; if (gridOn) choose(cur); const id = run, got = [];
  for (let i = 0; i < (mode === 'four' ? 4 : 1); i++) { const s = await snap(id); if (!s) { busy = false; return; } got.push(s); if (mode === 'four') { $('hint').hidden = false; $('hint').textContent = `${i + 1} / 4`; } await wait(450); }
  $('hint').hidden = true; busy = false; $('shot').disabled = false;
  if (got.length === 1) add({blob: await jpg(got[0].c), th: thumb(got[0].c), name: 'photo.jpg'}); else { const it = {shots: got, booth: key, lucky, name: 'fourcut.jpg', th: thumb(got[0].c), tag: 'four'}; await strip(it); add(it); peek(it); }
};
function add(it) { it.url = URL.createObjectURL(it.blob); reel.unshift(it); tray(); }
function tray() { const t = $('tray'); t.innerHTML = reel.length ? '' : '<p>찍은 사진과 영상이 여기에 모여요</p>'; reel.forEach((it, i) => { const b = document.createElement('button'); b.style.backgroundImage = `url(${it.th})`; if (it.tag) b.innerHTML = $('i-' + it.tag).innerHTML; b.setAttribute('aria-label', `${reel.length - i}번째로 찍은 ${{four: '네 컷', video: '영상'}[it.tag] || '사진'} 보기`); b.onclick = () => peek(it); t.append(b); }); }

// ---------- 영상
const recType = self.MediaRecorder && cv.captureStream && ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
if (!recType) document.querySelector('[data-m=video]').hidden = true;
let rec, recT;
function stopRec() { clearInterval(recT); if (rec?.state === 'recording') rec.stop(); $('shot').classList.remove('rec'); $('timer').hidden = true; }
function startRec() {
  const ch = [], r = rec = new MediaRecorder(cv.captureStream(30), {mimeType: recType, videoBitsPerSecond: 7e6}); r.ondataavailable = e => e.data.size && ch.push(e.data);
  r.onstop = () => { const type = recType.split(';')[0]; if (ch.length) add({blob: new Blob(ch, {type}), th: thumb(cv), tag: 'video', video: true, name: 'video.' + (type.includes('mp4') ? 'mp4' : 'webm')}); };
  r.start(500); let s = 0; const b = $('timer'); b.textContent = '0:00'; b.hidden = false; $('hint').hidden = true; $('shot').classList.add('rec'); recT = setInterval(() => { b.textContent = '0:' + String(++s).padStart(2, '0'); if (s >= 20) stopRec(); }, 1000);
}

// ---------- 증서와 한 장 만들기
const day = () => { const d = new Date(); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}`; };
function card(c, X, Y, w, item) {
  const h = w * .6, s = w / 1000, B = BOOTHS[item.booth], arch = item.booth === 'arch', nm = $('name').value.trim() || '○○○', it = item.lucky || (arch ? '무사 생존' : '온갖 복');
  c.save(); c.translate(X, Y); c.scale(s, s); c.beginPath(); c.roundRect(0, 0, 1000, 600, 30); c.clip(); c.fillStyle = arch ? '#fdfbf2' : '#f8f7ee'; c.fillRect(0, 0, 1000, 600);
  c.globalAlpha = .09; for (let i = 0; i < 9; i++) sprite(c, B.back, i, 120 + (i % 5) * 200, 210 + floor(i / 5) * 230, 270, i); c.globalAlpha = 1;
  c.fillStyle = arch ? '#0f2f80' : '#174a34'; c.fillRect(0, 0, 1000, 118); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = `800 56px ${DF}`; c.fillText(arch ? '건축과 생존 면허증' : '새해 복 수령증', 44, 62);
  c.textAlign = 'right'; c.font = `700 24px ${TF}`; c.fillText(arch ? '평생 유효' : '2027년 한정', 956, 62);
  const W = item.shots[0].c.width, H = item.shots[0].c.height; c.save(); c.beginPath(); c.roundRect(44, 156, 262, 336, 16); c.clip(); c.fillStyle = B.accent; c.fillRect(44, 156, 262, 336);
  const p = item.shots[0], f = p.face || {x: W / 2, y: H * .45, w: W * .25}, cw = min(f.w * 2.5, W, H * .78), ch = cw * 336 / 262, ox = clamp(f.x - cw / 2, 0, W - cw), oy = clamp(f.y - ch * .56, 0, H - ch); c.drawImage(p.c, ox, oy, cw, ch, 44, 156, 262, 336); c.restore();
  const rows = arch ? [['성명', nm], ['면허 종류', '제1종 밤샘 보통'], ['보유 모형', it], ['조건', '마감 전날에는 꼭 잘 것']] : [['받는 분', nm], ['올해의 복', it], ['유효 기간', '2027. 1. 1 ~ 12. 31'], ['주의', '나눌수록 커질 수 있음']];
  c.textAlign = 'left'; rows.forEach(([a, b], i) => { const y = 186 + i * 82; c.fillStyle = B.bg; c.font = `700 23px ${TF}`; c.fillText(a, 346, y); c.fillStyle = '#17171a'; c.font = `700 ${i ? 31 : 40}px ${TF}`; c.fillText(b, 474, y); c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(346, y + 40, 608, 2); });
  c.fillStyle = '#17171a'; c.font = `500 23px ${TF}`; c.fillText(`발급일 ${day()}`, 44, 542); c.fillText("Yura's Photo Booth", 474, 542);
  c.translate(860, 520); c.rotate(-.16); c.strokeStyle = c.fillStyle = '#d4231c'; c.lineWidth = 6; c.globalAlpha = .88; c.beginPath(); c.roundRect(-56, -56, 112, 112, 14); c.stroke(); c.textAlign = 'center'; c.font = `800 42px ${DF}`; c.fillText(arch ? '생존' : '복복', 0, -20); c.fillText(arch ? '확인' : '복복', 0, 26); c.restore(); return h;
}
async function strip(it) {
  await Promise.all([document.fonts.load(`800 40px "Pretendard Variable"`, '건축과생존 새해복수령증면허 많이받으세요기록 성명종류보유모형조건 ' + $('name').value)]).catch(() => {});
  const w0 = it.shots[0].c.width, h0 = it.shots[0].c.height, P = 40, G = 20, FW = 1080, cw = (FW - P * 2 - G) / 2, ch = cw * h0 / w0, cardH = (FW - P * 2) * .6, [c, x] = mk(FW, round(P + ch * 2 + G * 2 + cardH + 104)), Z = BOOTHS[it.booth];
  x.fillStyle = Z.bg; x.fillRect(0, 0, c.width, c.height);
  it.shots.forEach((s, i) => { const X = P + (i % 2) * (cw + G), Y = P + floor(i / 2) * (ch + G); x.save(); x.beginPath(); x.roundRect(X, Y, cw, ch, 14); x.clip(); x.drawImage(s.c, X, Y, cw, ch); x.restore(); });
  card(x, P, P + ch * 2 + G * 2, FW - P * 2, it); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = `800 36px ${DF}`; x.fillText(Z.foot, FW / 2, c.height - 50); it.blob = await jpg(c);
}

// ---------- 크게 보기와 저장
let now;
function peek(it) { now = it; const m = document.createElement(it.video ? 'video' : 'img'); m.src = it.url; if (it.video) { m.controls = m.loop = m.playsInline = m.muted = m.autoplay = true; } else m.alt = '찍은 사진'; $('media').replaceChildren(m); $('nm').hidden = !it.shots; $('pt').textContent = it.video ? '영상' : it.shots ? '네 컷' : '사진'; $('msg').textContent = it.video ? '' : '저장이 안 되면 사진을 길게 눌러 저장하세요'; if (!$('pop').open) $('pop').showModal(); }
let nt; const redo = async it => { await strip(it); URL.revokeObjectURL(it.url); it.url = URL.createObjectURL(it.blob); if (now === it) $('media').firstChild.src = it.url; };
$('name').oninput = () => { clearTimeout(nt); nt = setTimeout(() => redo(now), 250); };
$('shut').onclick = () => $('pop').close(); $('pop').onclose = () => $('media').replaceChildren(); $('del').onclick = () => { reel.splice(reel.indexOf(now), 1); URL.revokeObjectURL(now.url); $('pop').close(); tray(); };
let dl = null; self.claude?.use?.('downloads').then(d => dl = d).catch(() => {});
$('save').onclick = async () => {
  const {blob} = now, name = 'yura-photobooth-' + now.name;
  try {
    if (dl) await dl.save({filename: name, data: blob});
    else { const f = new File([blob], name, {type: blob.type}); if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({files: [f]})) await navigator.share({files: [f]}); else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); } }
    $('msg').textContent = '저장했어요';
  } catch (e) { if (e.name !== 'AbortError') $('msg').textContent = now.video ? '저장하지 못했어요. 다시 눌러 주세요' : '저장하지 못했어요. 사진을 길게 눌러 저장하세요'; }
};
route();
