// Yura's Photo Booth
// 새 부스 추가: BOOTHS 에 한 덩어리를 더하고 img/thumb_이름.jpg (2:3 세로)를 넣으면 첫 화면 카드가 자동으로 생깁니다.
// 새 효과 추가: 부스의 fx 에 한 줄을 더하세요. 아래 항목을 자유롭게 섞을 수 있습니다.
//   hat 모자 · rain 떨어지는 것 [시트, 비율, 크기] · magnet 몸에 달라붙는 정도 0~1 · rate 초당 개수
//   arms 팔이 여섯 개 · redo 빨간 펜 도면 현수막 · tape 줄자와 클립보드 · save 복붙하다가 저장 안 하면 다 날아감 · pink 아이소핑크에 갇힌 나를 손으로 깎아 꺼내기 · master 거장과 시상식 · night 마감 직전 작업실과 졸린 눈 · say 뒤에서 세 번 튀어나올 글자 · merry 회전목양 · pile 배경 채우기 · big 크게 날리기 · orbit 머리 주위 돌기 · crown 머리 뒤 부채 · blue 청사진
import {FaceLandmarker, HandLandmarker, ImageSegmenter} from './lib/vision.js';
const $ = i => document.getElementById(i), {PI, min, max, abs, hypot, random, floor, round, sin, cos} = Math;
const rr = (a, b) => a + random() * (b - a), pick = a => a[floor(random() * a.length)], clamp = (v, a, b) => max(a, min(b, v));

// 소품 시트: [장 수, 한 장의 픽셀 크기]
const SHEETS = {can26: [1, 251], can27: [1, 234], pool: [1, 468], flame: [1, 200], wing: [1, 1472], lambkin: [1, 553], note: [12, 320], coin: [6, 160], pouch: [5, 384], plan: [12, 512], tool: [4, 256], lamb: [1, 1056], feather: [3, 200], spark: [8, 128], helmet: [9, 512], model: [5, 512], stack: [1, 768], desk: [1, 768], clock: [1, 384], master: [5, 640], trophy: [2, 512], dhat: [1, 800], tape: [1, 640], hammer: [1, 640], ruler: [1, 640], arm: [4, 512], pen: [1, 512], laptop: [1, 768]};
const HATS = {lamb: {wrap: 1}, lambcap: {hood: 1}, helmet: {ext: 2.05, off: .45, k: .5}, dhat: {photo: 1.39}, cap: {ext: 2.25, off: .35, k: .5}};
const MONEY = [['note', 6, .92], ['coin', 3, .34], ['pouch', 2, .6]], DRAW = [['plan', 5, .95], ['tool', 2, .7], ['foam', 6, .07]];
const BOOTHS = {
  bok: {
    name: 'Angel of Sheep 2027ver.', card: 'Angel of Sheep', tag: 'NEW', year: '2027', gate: 'Happy New Year', bg: '#4aa3a9', accent: '#85ced1', img: ['wing', 'lambkin', 'lambcap', 'lining', 'lambie', 'hug', 'hughead', 'hopper', 'heart', 'feather', 'spark', 'can26', 'can27', 'pool', 'flame'],
    items: ['lucky money', 'true love', 'good sleep', 'dream job', 'glow up', 'travel', 'good news', 'sweet life', '777'], foot: 'Happy New Year with Angel of Sheep',
    fx: [
      {name: 'angel', angel: 1, help: '어깨까지 나오게 조금 멀리서 찍으면 날개가 활짝 보여요'},
      {name: 'me core', me: 1, help: '갖고 싶은 단어에 손가락을 대 보세요. 요정이 날아와 곁에 머물러요'},
      {name: 'angel sheep', hat: 'lambcap', plume: 1, help: '하얀 깃털이 천천히 내려와요. 고개를 도리도리 흔들면 깃털이 위에서 하늘하늘 쏟아져요'},
      {name: 'six seven', six: 1, help: '두 손바닥을 위로 펴고 번갈아 들어 보세요. 6이랑 7이 손에 올라타고 아기 양이 건너다녀요'},
      {name: '회전목양', merry: 1, help: '빙글빙글 도는 양을 손가락으로 톡 누르면 멈추면서 올해의 복을 알려줘요. 화면을 눌러도 돼요'},
      {name: 'little lamb', pet: 1, help: '아기 양이랑 같이 찍어요. 고개를 돌려 양을 바라보면 작은 레이스 하트가 내려와요'},
      {name: 'hug me', hug: 1, help: '양을 안듯이 두 손을 가슴 앞에 모아 보세요. 아기 양이 품에 폭 안겨요. 안 되면 화면을 톡!'},
      {name: 'last candle', candle: 1, help: '입술을 오므리고 후~ 불어 보세요. 불꽃이 2027로 날아가요. 안 되면 화면을 톡!'}
    ]
  },
  arch: {
    name: '건축과 생존', soon: 1, gate: '마감까지 살아남기', bg: '#1d4fc4', accent: '#ffce1f', img: ['plan', 'tool', 'helmet', 'model', 'stack', 'desk', 'clock', 'master', 'trophy', 'dhat', 'tape', 'hammer', 'ruler', 'arm', 'pen', 'laptop'], back: 'plan', item: 'model', itemK: 2.7,
    items: ['새벽 3시의 박공집', '어긋난 유리탑', '아치 파빌리온', '빙글빙글 계단탑', '루버 타워'], foot: '건축과 생존 기록 2027',
    fx: [
      {name: 'Ctrl+S 눌렀어?', save: 1, help: '깜짝 놀란 표정으로 찍어보세요. 네 컷으로 찍으면 4컷 만화가 돼요'},
      {name: '거장의 크리틱', master: 1, help: '거장이 매섭게 크리틱해요. 톡 누르면 바뀌고, 사진을 넣으면 뒤에 액자로 걸려요'},
      {name: '건축과 디바', hat: 'dhat', tape: 1, help: '안전모가 커 보이면 조금 멀리서 찍어보세요'},
      {name: '손이 모자라', arms: 1, help: '입에 펜을 물고 팔 네 개가 더 생겨요. 입을 벌리면 더 빨라져요'},
      {name: '마감 3시간 전', night: 1, help: '눈이 스르르 감기고 눈물이 나요. 하품하듯 입을 크게 벌려 보세요'},
      {name: '안전안전안전', hat: 'helmet', say: '안전'},
      {name: '도면 폭탄', rain: DRAW, magnet: .75, rate: 18, help: '도면이 몸에 달라붙어요. 고개를 세게 흔들면 떨어져요'}
    ]
  }
};
const TF = '-apple-system,BlinkMacSystemFont,"SF Pro Display","Apple SD Gothic Neo","Pretendard Variable",sans-serif', DF = TF; // 애플 기기에서는 진짜 SF Pro. 글자는 아주 얇게

// ---------- 이미지
const IMG = {}, IMGP = {}, imgReady = b => Promise.all(BOOTHS[b].img.map(k => IMGP[k] ||= (async () => { const i = new Image(); i.src = `img/${k}.webp`; await i.decode(); IMG[k] = i; })().catch(e => { delete IMGP[k]; throw e; })));
const cell = (k, i) => { const [n, s] = SHEETS[k], c = min(n, 6); return [(i % c) * s, floor(i / c) * s, s]; };
function sprite(c, k, i, x, y, size, rot = 0) {
  if (k === 'foam') { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, size / 2, 0, 7); c.fill(); c.fillStyle = 'rgba(90,100,120,.22)'; c.beginPath(); c.arc(x + size * .1, y + size * .14, size * .3, 0, 7); c.fill(); return; }
  if (!IMG[k]) return; const [sx, sy, s] = cell(k, i);
  if (rot) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(IMG[k], sx, sy, s, s, -size / 2, -size / 2, size, size); c.restore(); }
  else c.drawImage(IMG[k], sx, sy, s, s, x - size / 2, y - size / 2, size, size);
}

// ---------- 첫 화면 카드
const soonCard = f => `<div class="card soon"><img src="img/${f}.webp?3" alt=""><p>곧 열려요</p></div>`; // soon: 1 을 지우면 다시 열린다
const cards = Object.entries(BOOTHS).map(([k, b]) => b.soon ? soonCard('soon_' + k) : `<button class="card${b.year ? ' open' : ''}" data-go="${k}" style="--k:${b.bg}"><img src="img/thumb_${k}.jpg?8" alt="">${b.year ? `` : ''}${b.tag ? `<b>${b.tag}</b>` : ''}<span class="pill">${b.card || b.name}</span></button>`);
cards.push(soonCard('soon')); $('grid').innerHTML = cards.join('');

// ---------- 추적 모델
// 구글 MediaPipe 엔진과 모델. gzip 으로 줄여 담았다(확장자만 wasm). 못 풀면 원본을 받는다
fetch('lib/vision_wasm_internal.js').catch(() => {});
const FILES = {engine: ['vision_wasm_internal.wasm', 2889819], face: ['face_landmarker.json', 2498380], seg: ['selfie_segmenter.json', 212154], hand: ['hand_landmarker.json', 5823840]}, BASE = ['engine', 'face', 'seg'];
let faceOk; const faceP = new Promise(r => { faceOk = r; });
let bufsP, models, face, hand, seg, handP, fs, make, handFile;
const nap = (ms = 40) => new Promise(r => setTimeout(r, ms));
let pct = 0; const progress = p => { pct = p; $('bar').firstElementChild.style.transform = `translateX(${(p * .85 - 1) * 100}%)`; if (waitStep === 'load') $('ws').textContent = p < 1 ? `얼굴 인식 준비 중 ${round(p * 100)}%` : '거의 다 됐어요'; };
// 한 번 받은 파일은 기기에 저장해 두고, 다음부터는 바로 꺼내 쓴다. 이름에 크기를 넣어 파일이 바뀌면 새로 받는다
const STORE = 'booth-lib'; async function keep(name, get) { let box; try { box = await caches.open(STORE); const hit = await box.match(name); if (hit) return hit; } catch (e) { box = null; } const r = await get(); if (box && r.ok) { const c = r.clone(); box.put(name, c).then(async () => { for (const q of await box.keys()) if (q.url.split('?')[0] === new URL(name, document.baseURI).href.split('?')[0] && q.url !== new URL(name, document.baseURI).href) box.delete(q); }).catch(() => {}); } return r; }
async function getFile(k, tell = () => {}) {
  if (self.DecompressionStream) try {
    const u0 = `lib/${k}.gz.wasm?${FILES[k][1]}`, r = await keep(new URL(u0, document.baseURI).href, () => fetch(u0)); if (!r.ok) throw Error(r.status);
    const rd = r.body.getReader(), parts = []; for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); tell(value.length); }
    return new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  } catch (e) { console.warn(k, e); }
  const u = 'lib/' + FILES[k][0], r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); if (!u.endsWith('.json')) return new Uint8Array(await r.arrayBuffer());
  const t = atob((await r.json()).base64), m = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) m[i] = t.charCodeAt(i); return m;
}
const getFiles = () => bufsP ||= (async () => { const total = BASE.reduce((a, k) => a + FILES[k][1], 0); let got = 0; return Promise.all(BASE.map(k => getFile(k, n => progress(min(1, (got += n) / total))))); })().catch(e => { bufsP = null; throw e; });
// 준비하는 동안은 화면이 잠깐씩 굳는다. 단계마다 쉬어서 대기 화면이 계속 움직이게 한다
const loadModels = () => models ||= (async () => {
  const [eng, fb, sb] = await getFiles(), at = f => new URL('lib/' + f, document.baseURI).href;
  // 이미 받은 엔진을 다시 받지 않게 메모리 주소로 넘긴다
  let bin = URL.createObjectURL(new Blob([eng], {type: 'application/wasm'})); try { if (!(await fetch(bin)).ok) throw 0; } catch (e) { bin = at('vision_wasm_internal.wasm'); }
  fs = {wasmLoaderPath: at('vision_wasm_internal.js'), wasmBinaryPath: bin};
  make = async (C, b, o, order = ['CPU', 'GPU']) => { for (const delegate of order) try { return await C.createFromOptions(fs, {baseOptions: {modelAssetBuffer: b.slice(), delegate}, runningMode: 'VIDEO', ...o}); } catch (e) { if (delegate === order[order.length - 1]) throw e; } };
  const step = (n, t) => { $('bar').firstElementChild.style.transform = `translateX(${(.85 + n * .07 - 1) * 100}%)`; $('ws').textContent = t; return nap(30); }, [c, x] = mk(256, 256); x.fillRect(0, 0, 256, 256);
  await step(0, '거의 다 됐어요'); { const f = await make(FaceLandmarker, fb, {numFaces: 2}); await nap(20); f.detectForVideo(c, 1); face = f; faceOk(); }
  await step(1, '거의 다 됐어요'); { const s = await make(ImageSegmenter, sb, {outputConfidenceMasks: true, outputCategoryMask: false}); await nap(20); s.segmentForVideo(c, 1).close?.(); seg = s; } bufsP = null; await step(2, '다 됐어요');
})().catch(e => { models = null; throw e; });
// 손 인식은 무거워서, 손을 쓰는 효과를 골랐을 때만 준비한다. 파일은 시작한 뒤 조용히 받아 둔다
const useHands = () => { const e = !gridOn && S[cur]?.e; return !!e && !!(e.merry || e.hug || e.rain || e.six || e.me || (e.save && mode === 'video')); };
const preHand = () => handFile ||= getFile('hand').catch(e => { handFile = null; throw e; });
const HAND = {numHands: 2, minHandDetectionConfidence: .35, minHandPresenceConfidence: .35, minTrackingConfidence: .35}, handGPU = v => { try { if (v === undefined) return localStorage.getItem('booth-hand') === 'GPU'; localStorage.setItem('booth-hand', v); } catch (e) {} return false; };
// 손 인식에 걸리는 시간을 재서, 느린 기기면 그래픽 칩으로 하는 방식을 한 번 겨뤄 보고 빠른 쪽을 쓴다
let handB, handTry = 0, pace = 33; const handMs = [], mid = l => l.slice().sort((a, b) => a - b)[l.length >> 1];
const seeHands = t => { const s = performance.now(), r = hand.detectForVideo(det, t).landmarks; handMs.push(performance.now() - s); if (handMs.length > 15) handMs.shift(); if (!handTry && handB && !handGPU() && handMs.length > 8 && mid(handMs) > 26 && rec?.state !== 'recording' && !busy) rivalHand(); return r; };
async function rivalHand() {
  handTry = 1; const cpu = mid(handMs); let h; try { h = await HandLandmarker.createFromOptions(fs, {baseOptions: {modelAssetBuffer: handB.slice(), delegate: 'GPU'}, runningMode: 'VIDEO', ...HAND}); const ms = []; let seen = 0; for (let i = 0; i < 6; i++) { await nap(60); const s = performance.now(), n = h.detectForVideo(det, s).landmarks.length; if (i > 1) { ms.push(performance.now() - s); seen += n; } }
    if (mid(ms) < cpu * .7 && (seen || !hands.length)) { const old = hand; hand = h; handMs.length = 0; handGPU('GPU'); setTimeout(() => old.close(), 500); } else h.close(); } catch (e) { console.warn(e); h?.close?.(); } handB = null;
}
const loadHand = () => handP ||= (async () => { const b = await preHand(); await nap(60); const h = await make(HandLandmarker, b, HAND, handGPU() ? ['GPU', 'CPU'] : ['CPU', 'GPU']), [c, x] = mk(256, 256); x.fillRect(0, 0, 256, 256); await nap(20); h.detectForVideo(c, 1); hand = h; handB = b; handFile = null; })().catch(e => { console.warn(e); setTimeout(() => { handP = null; }, 4000); });
let waitStep = '', slowT;
function waiting(step, title, sub) { waitStep = step; clearTimeout(slowT); const w = $('wait'); if (!step) { w.classList.add('bye'); setTimeout(() => { if (!waitStep) w.hidden = true; }, 380); return; } w.hidden = false; w.classList.remove('bye'); w.classList.toggle('mini', step === 'load'); $('wt').textContent = title; $('ws').textContent = sub; $('bar').hidden = step !== 'load'; if (step === 'load') { progress(pct); slowT = setTimeout(() => { $('ws').textContent = '조금만 더 기다려 주세요'; }, 14000); } }

// ---------- 무대. 좌표는 모두 W x H 기준이고, 작은 칸에는 줄여서 그린다
const cv = $('cv'), cx = cv.getContext('2d');
function mk(w, h, o) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', o)]; }
let live = false, W = 810, H = 1080, B, key, src, isPhoto = false, stream, run = 0, busy = false, S = [], cur = 0, gridOn = true, mode = 'one';
const A = {flash: .6, grain: 0, beauty: .38, size: 1, x: 0, y: 0, zoom: 1};
const [base, bx] = mk(W, H), [person, px] = mk(W, H), [det, dx] = mk(480, 360), [sc, sx] = mk(256, 256), [mc, mx] = mk(256, 256), [bp, bpx] = mk(270, 360, {willReadFrequently: true});
const [mc2, ms] = mk(144, 144); // 윤곽 계단을 부드럽게
const MASK = new Float32Array(65536), mimg = mx.createImageData(256, 256); mimg.data.fill(255);
const bodyAt = (x, y) => { const i = floor(x / W * 256), j = floor(y / H * 256); return i < 0 || j < 0 || i > 255 || j > 255 ? 0 : MASK[j * 256 + i]; };
let faces = [], hands = [], lucky = null, tick = 0, last = 0, hasMask = false;
const PQ = .5; // 배경 더미는 반 크기로 쌓아 둔다
const fresh = e => ({e, parts: [], fx: [], spawn: 0, bigT: 0, fill: 0, t: 0, born: new Map(), pile: null});
let AR = '4:3', tall = true, turn2 = null; // turn2: 직접 고른 방향 (고르기 전에는 카메라를 따른다)
const SIZES = {'1:1': [1080, 1080], '4:3': [1080, 810], '16:9': [1280, 720]};
function size(portrait) {
  portrait = turn2 ?? portrait; tall = portrait; const [l, s] = AR === '4:3' && !portrait ? [1200, 900] : SIZES[AR]; [W, H] = portrait ? [s, l] : [l, s]; for (const c of [cv, base, person]) { c.width = W; c.height = H; }
  const k = 480 / max(W, H), z = 400 / max(W, H); det.width = bp.width = round(W * k); det.height = bp.height = round(H * k); $('stage').style.setProperty('--ar', W / H);
  for (const o of document.querySelectorAll('#turn button')) { o.setAttribute('aria-pressed', (o.dataset.t === 'p') === tall); o.disabled = AR === '1:1'; } for (const o of document.querySelectorAll('#ratio button')) { const [x, y] = o.dataset.r.split(':'); o.textContent = tall ? y + ':' + x : x + ':' + y; }
  for (const c of document.querySelectorAll('.tile canvas')) { c.width = round(W * z); c.height = round(H * z); }
  fitTiles();
}
// 고르는 화면의 칸도 고른 비율 그대로. 가장 크게 들어가는 줄 수를 찾는다
// 폰에서는 네 개씩 옆으로 넘긴다
let pages = 1; const PER = 4, pageAt = () => pages < 2 ? 0 : $('tiles').scrollLeft / $('tiles').clientWidth;
function dots() { const n = round(pageAt()); [...$('dots').children].forEach((o, i) => o.toggleAttribute('data-on', i === n)); }
const seen = () => { const p = pageAt(), L = []; for (let i = 0; i < S.length; i++) if (pages < 2 || abs(floor(i / PER) - p) < .97) L.push(i); return L; };
function fitTiles() {
  const T = $('tiles'), K = [...T.children], n = K.length, cw = $('view').clientWidth, ch = $('view').clientHeight, ar = W / H, g = 6, was = pages; if (!n || cw < 50) return;
  pages = cw < 600 && n > 6 ? Math.ceil(n / PER) : 1; T.classList.toggle('paged', pages > 1); $('dots').hidden = pages < 2 || !gridOn;
  if (pages > 1) {
    const h0 = ch - 34, w = floor(min((cw - 16 - g) / 2, (h0 - 8 - g) / 2 * ar)), h = floor(w / ar), ox = (cw - w * 2 - g) / 2, oy = 8 + max(0, (h0 - 8 - h * 2 - g) / 2);
    T.style.maxWidth = ''; T.style.setProperty('--tw', w + 'px'); T.style.setProperty('--th', h + 'px'); T.style.setProperty('--end', cw * pages - 1 + 'px'); T.style.setProperty('--ox', ox + 'px'); T.classList.toggle('tiny', w < 110);
    K.forEach((o, i) => { const q = i % PER; o.style.left = floor(i / PER) * cw + ox + (q % 2) * (w + g) + 'px'; o.style.top = oy + floor(q / 2) * (h + g) + 'px'; o.toggleAttribute('data-first', !q); });
    if ($('dots').children.length !== pages) $('dots').replaceChildren(...Array.from({length: pages}, (_, i) => { const d = document.createElement('button'); d.setAttribute('aria-label', `${i + 1}/${pages}`); d.onclick = () => T.scrollTo({left: i * T.clientWidth, behavior: 'smooth'}); return d; }));
    dots(); return;
  }
  const vw = cw - 16, vh = ch - 16; let best = [0, 1]; for (let k = 1; k <= n; k++) { const rows = Math.ceil(n / k), w = min((vw - g * (k - 1)) / k, (vh - g * (rows - 1)) / rows * ar) * (n % k ? .94 : 1); if (w > best[0]) best = [w, k]; }
  const [, k] = best, rows = Math.ceil(n / k), w = floor(min((vw - g * (k - 1)) / k, (vh - g * (rows - 1)) / rows * ar)), s = T.style; s.setProperty('--tw', w + 'px'); s.setProperty('--th', floor(w / ar) + 'px'); s.maxWidth = k * w + g * (k - 1) + 1 + 'px'; T.classList.toggle('tiny', w < 135);
}
$('tiles').addEventListener('scroll', dots, {passive: true});
addEventListener('resize', () => { if (B) fitTiles(); });
for (const b of document.querySelectorAll('#ratio button')) b.onclick = () => {
  if (busy || rec?.state === 'recording' || b.dataset.r === AR) return; AR = b.dataset.r; for (const o of document.querySelectorAll('#ratio button')) o.setAttribute('aria-pressed', o === b);
  size(tall); const g = gridOn; reset(); toGrid(g);
};
for (const b of document.querySelectorAll('#turn button')) b.onclick = () => { const p = b.dataset.t === 'p'; if (busy || rec?.state === 'recording' || p === tall) return; turn2 = p; size(p); const g = gridOn; reset(); toGrid(g); };
function reset() { faces = []; hands = []; hasMask = false; MASK.fill(0); S = B.fx.map(fresh); }

// 모자용 머리 치수: 관자놀이 사이 폭(고개를 돌려도 그대로), 가운데, 기울기, 눈꺼풀까지 거리
function fit(l) {
  const a = l[127], b = l[356], dx = (b.x - a.x) * W, dy = (b.y - a.y) * H, r = Math.atan2(dy, dx), x = (a.x + b.x) / 2 * W, y = (a.y + b.y) / 2 * H, down = i => (l[i].y * H - y) * cos(r) - (l[i].x * W - x) * sin(r);
  return {hw: hypot(dx, dy, (b.z - a.z) * W), hx: x, hy: y, hr: r, lid: min(...[159, 158, 160, 386, 385, 387].map(down)), brow: (down(105) + down(334)) / 2};
}
// 어디를 보는지: 코끝의 높이(고개 숙임), 눈동자의 좌우, 눈꺼풀이 내려온 정도
function gaze(l) {
  const q = i => [l[i].x * W, l[i].y * H], [a, b, c, n] = [33, 263, 152, 1].map(q), ux = b[0] - a[0], uy = b[1] - a[1], u = hypot(ux, uy) || 1, mx0 = (a[0] + b[0]) / 2, my0 = (a[1] + b[1]) / 2, down = p => ((p[1] - my0) * ux - (p[0] - mx0) * uy) / u, eye = (o, i, up, lo, ir) => { const [e, g, k, j] = [o, i, up, lo].map(q), w = hypot(g[0] - e[0], g[1] - e[1]) || 1, z = l[ir] ? q(ir) : [(e[0] + g[0]) / 2, 0]; return [(z[0] - (e[0] + g[0]) / 2) / w, hypot(k[0] - j[0], k[1] - j[1]) / w]; }, L = eye(33, 133, 159, 145, 468), R = eye(263, 362, 386, 374, 473);
  return {pit: down(n) / (down(c) || 1), iris: (L[0] + R[0]) / 2, open: (L[1] + R[1]) / 2};
}
let faceT = 0;
function trackFace(t) {
  faceT = t;
  const fr = face.detectForVideo(det, t).faceLandmarks.map(l => {
    const p = i => [l[i].x * W, l[i].y * H], a = p(234), b = p(454), top = p(10), chin = p(152), nose = p(1);
    const w = hypot(b[0] - a[0], b[1] - a[1]), h = hypot(chin[0] - top[0], chin[1] - top[1]);
    return {x: (top[0] + chin[0]) / 2, y: (top[1] + chin[1]) / 2, tx: top[0], ty: top[1], w: max(w, h * .68), h, roll: Math.atan2(chin[0] - top[0], chin[1] - top[1]) * -1, yaw: ((nose[0] - a[0]) / ((b[0] - a[0]) || 1) - .5) * 1.9, seen: t, vx: 0, vy: 0, ...fit(l), ...gaze(l), mouth: hypot(p(13)[0] - p(14)[0], p(13)[1] - p(14)[1]) / (h || 1), lipW: hypot(p(61)[0] - p(291)[0], p(61)[1] - p(291)[1]) / (hypot(p(33)[0] - p(263)[0], p(33)[1] - p(263)[1]) || 1), lipH: hypot(p(0)[0] - p(17)[0], p(0)[1] - p(17)[1]) / (hypot(p(61)[0] - p(291)[0], p(61)[1] - p(291)[1]) || 1),
      geo: [OVAL.map(p), LIPS.map(p), ...BROWS.map(b => b.map(p)), p(50), p(280), p(117), p(346), p(48), p(278), p(132), p(361), p(172), p(397), p(6), p(9), p(199), p(195), p(198), p(420)],
      eyes: [[[33, 246, 161, 160, 159, 158, 157, 173, 133], [33, 7, 163, 144, 145, 153, 154, 155, 133], 105], [[362, 398, 384, 385, 386, 387, 388, 466, 263], [362, 382, 381, 380, 374, 373, 390, 249, 263], 334]].map(([u, l, br]) => ({up: u.map(p), lo: l.map(p), brow: p(br)}))};
  });
  const nx = [];
  for (const f of fr) {
    const o = faces.filter(o => !nx.includes(o)).sort((p, q) => hypot(p.x - f.x, p.y - f.y) - hypot(q.x - f.x, q.y - f.y))[0];
    if (o && hypot(o.x - f.x, o.y - f.y) < f.w * 1.4) { const dt = max(.012, (t - o.seen) / 1000); f.vx = (f.x - o.x) / dt; f.vy = (f.y - o.y) / dt; for (const k in f) o[k] = k === 'seen' ? t : typeof f[k] === 'object' ? f[k] : o[k] + (f[k] - o[k]) * .6; nx.push(o); } else nx.push(f);
  }
  faces = nx.concat(faces.filter(o => !nx.includes(o) && t - o.seen < 350));
}
function track(t) {
  // 숫자를 손에 올리는 효과는 손을 매번 보고, 얼굴과 배경은 번갈아 본다
  dx.drawImage(base, 0, 0, det.width, det.height); const quick = !gridOn && (S[cur]?.e.six || S[cur]?.e.me) && hand, turn3 = tick % 3; if (face && (!quick || t - faceT > (S[cur]?.e.six ? 170 : 70) || !faces.length)) trackFace(t);
  const wh = useHands(); if (wh && !hand && seg) loadHand(); if (!wh && hands.length) hands = [];
  if (quick) readHands(seeHands(t), t);
  if (quick ? (turn3 !== 1 || S[cur]?.e.six) && hasMask : tick % 2) { if (!quick && wh && hand) readHands(seeHands(t), t); } else if (seg) {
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
    const dt = o.seen ? min(.2, (t - o.seen) / 1000) : 0; if (open) { o.o += dt; o.c = 0; } else { o.c += dt; o.o = 0; } o.seen = t; o.mx = x; o.top = min(...pc.map(q => q[1])); o.l = Array.from({length: 21}, (_, i) => p(i)); { const ex = ([a, b]) => d(a, 0) > d(b, 0) * 1.12, [i1, m1, r1, l1] = [[8, 6], [12, 10], [16, 14], [20, 18]].map(ex); o.g = i1 && !m1 && !r1 ? 'wire' : i1 && m1 && (r1 || l1) ? 'sand' : ''; } nx.push(o);
    if (S[cur]?.e.palm && open && o.o > .3 && o.item < 0) { let i; do i = floor(random() * B.items.length); while (B.items[i] === lucky); o.item = i; o.born = t; lucky = B.items[i]; }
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
// ---------- 아이소핑크에서 나 꺼내기. 겉 덩어리(a) 밑에 핑크 석고상 같은 나(b)가 있고, 한 번 더 깎으면 진짜 내가 나온다
const PK = .5, GX = 27, GY = 36, foamTex = {}; const FC = ['#f7a8c4', '#ee8fb1', '#ffc3d7', '#e57ba1'];
function foam() {
  const id = W + 'x' + H; if (foamTex[id]) return foamTex[id]; const [c, x] = mk(W * PK, H * PK), w = c.width, h = c.height; x.fillStyle = '#f3a0bd'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 26; i++) { x.fillStyle = pick(['rgba(255,214,228,.5)', 'rgba(214,104,146,.28)', 'rgba(255,190,212,.4)']); x.beginPath(); x.arc(random() * w, random() * h, rr(.5, 1.9), 0, 7); x.fill(); }
  for (let y = 0; y < h; y += rr(5, 12)) { x.fillStyle = `rgba(${random() < .5 ? '255,225,236' : '205,95,138'},.13)`; x.fillRect(0, y, w, rr(1, 3)); }
  x.save(); x.translate(w * .5, h * .5); x.rotate(-.06); x.fillStyle = 'rgba(176,58,108,.5)'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${w * .092}px ${DF}`; for (const y of [-.36, 0, .36]) { x.fillText('YURA FOAM 50T', 0, h * y); x.font = `700 ${w * .034}px ${DF}`; x.fillText('마감용 압출법 보온판 1호', 0, h * y + w * .078); x.font = `900 ${w * .092}px ${DF}`; } x.restore(); return foamTex[id] = c;
}
function pinkNew(q) { const w = round(W * PK), h = round(H * PK); q.p = {a: mk(w, h), b: mk(w, h), s: mk(w, h), k: mk(w, h), ta: new Float32Array(GX * GY), tb: new Float32Array(GX * GY), last: new Map(), pct: 0, won: 0}; for (const [, x] of [q.p.a, q.p.b]) { x.fillStyle = '#000'; x.beginPath(); x.roundRect(w * .035, h * .055, w * .93, h, w * .025); x.fill(); } }
function carve(q, x0, y0, x1, y1, R, t, wire) {
  const P = q.p, n = Math.ceil(hypot(x1 - x0, y1 - y0) / (R * .35)) || 1; P.a[1].globalCompositeOperation = P.b[1].globalCompositeOperation = 'destination-out';
  for (let i = 1; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, gx = floor(x / W * GX), gy = floor(y / H * GY), id = gy * GX + gx, deep = P.ta[id] && t - P.ta[id] > 1200;
    for (const [c, rad] of [[P.a[1], R], ...(deep ? [[P.b[1], R * .8]] : [])]) for (let j = 0; j < (wire ? 1 : 4); j++) { const o = wire ? 0 : rad * .3; c.beginPath(); c.arc((x + rr(-o, o)) * PK, (y + rr(-o, o)) * PK, rad * (wire ? 1 : rr(.62, .86)) * PK, 0, 7); c.fill(); }
    const m = Math.ceil(R / W * GX); for (let v = -m; v <= m; v++) for (let u = -m; u <= m; u++) { const cx1 = gx + u, cy1 = gy + v; if (cx1 < 0 || cy1 < 0 || cx1 >= GX || cy1 >= GY || hypot(u * W / GX, v * H / GY) > R * .8) continue; const z = cy1 * GX + cx1; if (!P.ta[z]) P.ta[z] = t; if (deep && !P.tb[z]) P.tb[z] = t; }
    if (q.fx.length < 150 && random() < (wire ? .3 : .75)) for (let j = 0; j < 2; j++) q.fx.push({x: x + rr(-R, R) * .7, y: y + rr(-R, R) * .7, vx: rr(-260, 260) + (x1 - x0) * 3, vy: rr(-320, 40), r: rr(.003, wire ? .005 : .011) * H, c: pick(FC), t: rr(.6, 1.3)});
  }
}
let rub = null; // 화면을 직접 문지를 때
function pinkStep(q, t, small) {
  if (!q.p || q.p.a[0].width !== round(W * PK)) pinkNew(q); const P = q.p, f = main();
  if (small && q.t % 11 < .15 && q.t > 1) { pinkNew(q); q.fx = []; }
  if (small) { const u = (q.t % 11) * 2.1, x = f.x + sin(u * 1.7) * f.w * .75, y = f.y + cos(u * 1.13) * f.h * .72; if (q.t % 11 < 8) { if (q.d) carve(q, ...q.d, x, y, f.w * .3, t); q.d = [x, y]; } else q.d = null; }
  for (const h of hands) { const g = h.g, wire = g === 'wire', [x, y] = wire ? h.l[8] : [h.x, h.y], o = P.last.get(h); if (g && o && o[2] === g && hypot(x - o[0], y - o[1]) < W * .5) { if (hypot(x - o[0], y - o[1]) > h.s * (wire ? .02 : .07)) { carve(q, o[0], o[1], x, y, wire ? h.s * .13 : h.s * .55, t, wire); P.last.set(h, [x, y, g]); } } else g ? P.last.set(h, [x, y, g]) : P.last.delete(h); }
  if (!small && rub) { if (rub.o) carve(q, ...rub.o, rub.x, rub.y, W * .075, t); rub.o = [rub.x, rub.y]; }
  let n = 0, d = 0; for (let v = 0; v < GY; v++) for (let u = 0; u < GX; u++) { const x = (u + .5) / GX * W, y = (v + .5) / GY * H; if (((x - f.x) / (f.w * .5)) ** 2 + ((y - f.y) / (f.h * .56)) ** 2 < 1) { n++; d += P.tb[v * GX + u] ? 1 : P.ta[v * GX + u] ? .4 : 0; } }
  P.pct = n ? d / n : 0; if (!P.won && P.pct > .9) { P.won = t; if (!small) for (const s of [-1, 1]) burst(q, f.x + s * f.w * .9, f.y, f.w * .3); }
}
function handsFront(c) {
  if (hasMask) for (const o of hands) if (o.l) { c.save(); c.lineJoin = c.lineCap = 'round'; c.beginPath(); const path = new Path2D(), z = o.s * .2; for (const [x, y] of o.l.slice(2)) { path.moveTo(x + z, y); path.arc(x, y, z, 0, 7); } for (const l of [[0, 5, 9, 13, 17], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20], [1, 2, 3, 4]]) for (let i = 1; i < l.length; i++) for (let j = 1; j < 4; j++) { const A0 = o.l[l[i - 1]], B0 = o.l[l[i]], x = A0[0] + (B0[0] - A0[0]) * j / 4, y = A0[1] + (B0[1] - A0[1]) * j / 4; path.moveTo(x + z, y); path.arc(x, y, z, 0, 7); } path.moveTo(o.x + o.s * .52, o.y); path.arc(o.x, o.y, o.s * .52, 0, 7); c.clip(path); c.drawImage(person, 0, 0); c.restore(); }
}
function pinkDraw(c, q, t, small) {
  const P = q.p; if (!P) return; const w = P.s[0].width, h = P.s[0].height, s = P.s[1], k = P.k[1], tone = (m, col) => { k.globalCompositeOperation = 'copy'; k.drawImage(m, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = col; k.fillRect(0, 0, w, h); return P.k[0]; }, D = small ? [16, 8] : [22, 18, 14, 10, 6, 3];
  // 핑크 석고상: 밝기만 남기고 핑크로 물들인 나
  s.globalCompositeOperation = 'copy'; s.drawImage(hasMask ? person : base, 0, 0, w, h); s.globalCompositeOperation = 'source-atop'; s.fillStyle = 'rgba(255,255,255,.2)'; s.fillRect(0, 0, w, h); s.globalCompositeOperation = 'color'; s.fillStyle = '#ee7fa8'; s.fillRect(0, 0, w, h); s.globalCompositeOperation = 'soft-light'; s.fillStyle = '#ffd3e2'; s.fillRect(0, 0, w, h);
  s.globalCompositeOperation = 'destination-in'; s.drawImage(hasMask ? mc2 : P.b[0], 0, 0, w, h); s.globalCompositeOperation = 'destination-over'; s.fillStyle = '#c95f8a'; s.fillRect(0, 0, w, h); s.globalCompositeOperation = 'multiply'; s.globalAlpha = .28; s.drawImage(foam(), 0, 0); s.globalAlpha = 1; s.globalCompositeOperation = 'destination-in'; s.drawImage(P.b[0], 0, 0);
  const u = W / 810, rim = (m, col, z) => { const im = tone(m, col); if (!small) shade(c, 16, 8); for (const d of D) { c.drawImage(im, d * z * u, d * z * u, W, H); shade(c, 0, 0); } shade(c, 0, 0); };
  rim(P.b[0], '#a8446e', .7); c.drawImage(P.s[0], 0, 0, W, H); rim(P.a[0], '#cf6893', 1);
  k.globalCompositeOperation = 'copy'; k.drawImage(P.a[0], 0, 0); k.globalCompositeOperation = 'source-in'; k.drawImage(foam(), 0, 0); c.drawImage(P.k[0], 0, 0, W, H);
  // 내 손은 핑크 앞으로
  handsFront(c); for (const o of hands) if (o.l) {
    if (o.g === 'wire') { const [x, y] = o.l[8]; c.save(); c.strokeStyle = '#ff7a1a'; c.lineWidth = o.s * .06; shade(c, 14, 0); c.shadowColor = '#ff5a00'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - o.s * .1, y - o.s * .5); c.stroke(); c.restore(); } }
  if (!small && !busy && rec?.state !== 'recording') { const v = min(1, P.pct / .9); pill(c, v >= 1 ? '탈출 성공! 찰칵' : v > .02 ? `탈출 ${round(v * 100)}%` : '손으로 문질러서 꺼내 주세요', W / 2, H * .95, H * .026); }
}
// ---------- Ctrl+S 눌렀어? work(복붙) → warn(저장하라고 뜸) → ok 또는 hang(응답 없음) → off(화면 꺼짐) → dead(다 날아감)
const LOST = ['저장 안 한 8시간', '계단 상세도 전부', '방금 고친 입면', '어제의 나', '레이어 정리한 것'];
// 조끼는 사람 윤곽 안에만 입히고, 원래 옷의 주름과 앞으로 내려온 머리카락을 살린다
// 이마 위쪽 기준점에서 머리카락 꼭대기까지의 거리
// 모자 안감: 얼굴 윤곽만 남기고 모자와 얼굴 사이를 천으로 채운다. 윤곽 쪽은 살짝 그늘
const [li, lix] = mk(405, 540), [lm, lmx] = mk(135, 180);
function lining(c, f, k, dy, ox, oy, yw, small) {
  if (!IMG.lining || !f.geo) return; const w2 = round(W / 2), h2 = round(H / 2); if (li.width !== w2 || li.height !== h2) { li.width = w2; li.height = h2; lm.width = round(W / 6); lm.height = round(H / 6); }
  const oval = (x, s, z) => { x.setTransform(s, 0, 0, s, 0, 0); x.beginPath(); for (const [i, p] of f.geo[0].entries()) x[i ? 'lineTo' : 'moveTo'](f.x + (p[0] - f.x) * z, f.y + (p[1] - f.y) * z); x.closePath(); x.fill(); };
  lmx.setTransform(1, 0, 0, 1, 0, 0); lmx.clearRect(0, 0, lm.width, lm.height); lmx.fillStyle = '#000'; oval(lmx, 1 / 6, .985);
  lix.globalCompositeOperation = 'source-over'; lix.setTransform(1, 0, 0, 1, 0, 0); lix.clearRect(0, 0, w2, h2); lix.setTransform(.5, 0, 0, .5, 0, 0); lix.translate(f.tx + ox, f.ty + oy); lix.rotate(f.roll); lix.transform(1 - abs(yw) * .1, 0, 0, 1, yw * f.w * .1, 0); lix.drawImage(IMG.lining, -456 * k, dy - 617 * k, 882 * k, 1040 * k);
  lix.globalCompositeOperation = 'source-atop'; lix.fillStyle = 'rgba(92,72,62,.075)'; for (let i = 0; i < 6; i++) oval(lix, .5, 1.02 + i * .03);
  lix.setTransform(1, 0, 0, 1, 0, 0); lix.globalCompositeOperation = 'destination-out'; lix.imageSmoothingQuality = 'high'; lix.drawImage(lm, 0, 0, w2, h2); lix.globalCompositeOperation = 'source-over'; c.drawImage(li, 0, 0, W, H);
}
function crown(f) {
  let d = f.h * .24; if (hasMask) { const X = clamp(round(f.tx / W * 256), 1, 254); let y = clamp(round(f.ty / H * 256), 0, 255), miss = 0, last = y; for (; y > 0 && miss < 5; y--) { if (MASK[y * 256 + X] > .5) { last = y; miss = 0; } else miss++; } d = clamp(f.ty - last / 256 * H, f.h * .1, f.h * .42); }
  return f.crown = f.crown == null ? d : f.crown + (d - f.crown) * .12;
}
// 안전모 챙 앞 끝의 높이: 눈썹 위로 이마가 보이게
const hatY = f => f.brow - f.h * .038;
// 줄자와 삼각자, 그리고 모자 안쪽 옆면은 사람 뒤에
function divaBack(c, t, small) {
  const m = min(W, H), up = sin(t / 900) * m * .006, ox = A.x * W * .5, oy = -A.y * H * .5; shade(c, small ? 0 : 14, 7);
  sprite(c, 'tape', 0, W / 2 - min(W * .345, m * .52), H * .165 + up, m * .29, -.2 + sin(t / 1100) * .02);
  sprite(c, 'ruler', 0, W / 2 + min(W * .375, m * .58), H * .355 - up, m * .42, .16 + sin(t / 1000) * .02); shade(c, 0, 0);
  for (const f of faces) if (f.hw) { const s = f.hw * HATS.dhat.photo * A.size * 800 / 762; c.save(); c.translate(f.hx + ox, f.hy + oy); c.rotate(f.hr); c.translate(0, hatY(f)); const g = c.createLinearGradient(0, 0, 0, s * .15); g.addColorStop(0, '#3d1524'); g.addColorStop(1, '#8c3f5b'); c.fillStyle = g; c.beginPath(); c.ellipse(0, s * .045, s * .43, s * .135, 0, 0, 7); c.fill(); c.restore(); }
}
// 망치는 가슴 앞 왼쪽
function divaFront(c, t, small) { const m = min(W, H); shade(c, small ? 0 : 12, 6); sprite(c, 'hammer', 0, W / 2 - min(W * .28, m * .43), H * .82, m * .4, -.42 + sin(t / 1200) * .015); shade(c, 0, 0); }
const NOTE = [['다시 그려오세요', '교수님 안 돼요!! 저 졸업해요'], ['해치 빠졌다', '그건 그래픽이에요 교수님'], ['치수 다시', '이미 제출했어요…'], ['처음부터 다시', '저 이제 회사 가요']];
function redoDraw(c, q, t, small) {
  const p = H > W, T = (q.t * 1000 + (small ? 1800 : 0)) / 1000 % 7.5, n = floor((q.t + (small ? 1.8 : 0)) / 7.5) % NOTE.length, [red, blue] = NOTE[n], w = p ? W * .86 : W * .62, h = w * .74, f = main(), x = W / 2 - w / 2, y = min(H - h * .98, max(f.y + f.h * .62, H * .5)) + sin(t / 800) * H * .003, R = '#df2a1e';
  c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(-.018 + sin(t / 1100) * .006); c.translate(-w / 2, -h / 2); shade(c, small ? 0 : 22, 9); c.fillStyle = '#fdfdf9'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(w / 2, h * .025, w, 0); c.lineTo(w * .995, h); c.quadraticCurveTo(w / 2, h * 1.02, w * .005, h); c.fill(); shade(c, 0, 0);
  if (IMG.sheet) c.drawImage(IMG.sheet, 0, 0, 1024, 560, w * .04, h * .06, w * .92, w * .92 * 560 / 1024);
  c.strokeStyle = R; c.lineCap = c.lineJoin = 'round'; c.lineWidth = w * .009; const line = (x1, y1, x2, y2, k) => { if (k <= 0) return; c.beginPath(); for (let i = 0; i <= 14 * min(1, k); i++) { const v = i / 14; c.lineTo((x1 + (x2 - x1) * v) * w, (y1 + (y2 - y1) * v + sin(v * 5) * .006) * h); } c.stroke(); };
  line(.1, .1, .84, .6, (T - .5) / .35); line(.83, .08, .12, .62, (T - 1) / .35); if (T > 1.5) { const k = min(1, (T - 1.5) / .4); c.beginPath(); c.ellipse(w * .27, h * .27, w * .085, h * .1, -.2, 0, 6.6 * k); c.stroke(); c.beginPath(); c.moveTo(w * .36, h * .22); c.lineTo(w * .43, h * .13); c.stroke(); if (k >= 1) txt(c, '왜?', w * .48, h * .11, w * .06, R, 'center', 900); }
  const hand = (s, cx0, cy0, z, col, k, rot) => { const m = s.slice(0, Math.ceil(s.length * clamp(k, 0, 1))); if (!m) return; c.save(); c.translate(cx0, cy0); c.rotate(rot); c.font = `400 ${z}px "Nanum Pen Script","Pretendard Variable",${DF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const full = c.measureText(s).width; c.textAlign = 'left'; c.fillStyle = c.strokeStyle = col; c.lineWidth = z * .022; c.fillText(m, -full / 2, 0); c.strokeText(m, -full / 2, 0); c.restore(); };
  hand(red, w * .5, h * .655, w * .135, R, (T - 2.1) / .8, -.03); hand(blue, w * .5, h * .865, w * .082, '#1f4fb8', (T - 3.4) / 1.1, -.01); c.restore(); handsFront(c);
}
const ARMS = [[-1, 2, -1.02], [1, 3, -1.02], [-1, 0, .5], [1, 1, .5]]; // 뒤쪽 둘은 위로, 앞쪽 둘은 밖에서 안으로
function armsDraw(c, q, t, small, front) {
  const f = main(), p = H > W, z = min(f.w * 1.55, H * .52) * A.size, fast = f.mouth > .12 ? 2.4 : 1, by = min(f.y + f.h * .98, H * .93);
  const reach = () => {ARMS.forEach(([s, i, ang], n) => { if ((n > 1) !== front) return; const w = sin(t / 95 * fast + n * 1.7), [ax, ay, e] = cell('arm', i); c.save(); c.translate(front ? W / 2 + s * W * (p ? .56 : .5) : f.x + s * f.w * .42, front ? H * .76 : by); c.scale(front ? -s : s, 1); c.rotate(ang + w * .055 + sin(t / 610 + n) * .06); shade(c, small ? 0 : 12, 5); c.drawImage(IMG.arm, ax, ay, e, e, -z * .06, -z * .52, z, z); c.restore(); }); };
  if (!front) return reach();
  const l = p ? W * .5 : H * .5;
  for (const [i, x, y, r] of [[1, .14, .95, -.3], [0, .86, .96, .35], [3, .33, .985, .2], [4, .68, .985, -.25]]) sprite(c, 'plan', i, x * W, y * H, min(W, H) * .34, r); shade(c, small ? 0 : 16, 5); sprite(c, 'laptop', 0, W / 2, H - l * .27 + sin(t / 45 * fast) * H * .0012, l); shade(c, 0, 0);
  reach();
  for (const g of faces) { const m = g.geo[1], x = m.reduce((a, b) => a + b[0], 0) / m.length, y = m.reduce((a, b) => a + b[1], 0) / m.length; c.save(); c.translate(x, y); c.rotate(g.roll + .05 + sin(t / 240) * .03); sprite(c, 'pen', 0, 0, 0, g.w * .92); c.restore(); }
  ['슥슥', '타닥타닥', '쓱싹', '호로록'].forEach((s, n) => { const v = (t / 1500 * fast + n / 4) % 1; c.save(); c.globalAlpha = sin(v * PI); c.translate(W * [.14, .5, .84, .86][n] + sin(v * 6) * 8, H * [.68, .74, .7, .3][n] - v * H * .05); c.rotate([-.15, 0, .15, .1][n]); c.font = `900 ${H * .026}px ${DF}`; c.textAlign = 'center'; c.lineWidth = H * .007; c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.strokeText(s, 0, 0); c.fillStyle = '#1d1d1f'; c.fillText(s, 0, 0); c.restore(); });
}
// 사진용 네 장면: 0 평화 1 복붙 2 응답 없음 3 꺼진 화면
const CUTS = [['느긋하게 웃어요', '오늘은 일찍 자야지'], ['신나게 브이!', '복붙하니까 금방이네 ㅋㅋ'], ['깜짝 놀라요!', '어?'], ['영혼 없는 표정…', '저장… 했나?']];
function sub(c, s) { const z = min(W, H * .75) * .064; c.font = `800 ${z}px ${DF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = z * .2; c.strokeStyle = 'rgba(0,0,0,.85)'; c.strokeText(s, W / 2, H * .885); c.fillStyle = '#fff'; c.fillText(s, W / 2, H * .885); }
function cutDraw(c, v, t) {
  const n = v.cut, f = main(), u = min(W, H * .75), bar = H * .052, d = (t - v.t0) / 1000;
  if (n === 3) {
    // 꺼진 모니터에 비친 내 얼굴
    c.save(); c.globalCompositeOperation = 'saturation'; c.globalAlpha = .85; c.fillStyle = '#808080'; c.fillRect(0, 0, W, H); c.restore();
    c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#a3adbd'; c.fillRect(0, 0, W, H); const g = c.createRadialGradient(f.x, f.y, f.w * .5, f.x, f.y, max(W, H) * .62); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#8a909c'); g.addColorStop(1, '#0a0b0e'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
    c.save(); c.globalCompositeOperation = 'screen'; const l = c.createLinearGradient(0, 0, W * .8, H * .7); l.addColorStop(.18, 'rgba(190,205,230,0)'); l.addColorStop(.2, 'rgba(190,205,230,.13)'); l.addColorStop(.36, 'rgba(190,205,230,.05)'); l.addColorStop(.37, 'rgba(190,205,230,0)'); c.fillStyle = l; c.fillRect(0, 0, W, H); c.restore();
    txt(c, '저장 안 된 작업 8시간', W / 2, H * .075, u * .046, '#fff', 'center', 800); txt(c, '복구된 파일 0개', W / 2, H * .122, u * .036, '#ff8a80', 'center', 700); return sub(c, CUTS[3][1]);
  }
  if (n === 1) {
    // 나를 복사해서 붙여넣기: 뒤로 갈수록 작은 내가 줄줄이
    const P = [[-.62, .5, .3], [.62, .5, .3], [-.3, .5, .3], [.3, .5, .3], [-.86, .62, .46], [.86, .62, .46], [-.5, .66, .5], [.5, .66, .5], [-.98, .86, .7], [.98, .86, .7]].slice(0, 2 + floor(d / .13));
    if (hasMask) { shade(c, 10, 4); for (const [ox, , s] of P) c.drawImage(person, W / 2 + ox * W * .5 - f.x * s, H * (.04 + s * .36) + f.h * s * .5 - f.y * s + H * .02, W * s, H * s); shade(c, 0, 0); c.drawImage(person, 0, 0); }
    else P.slice(-6).forEach(([ox], i) => face1(c, W / 2 + ox * W * .42, H * [.2, .2, .42, .42, .64, .64][i], u * .26));
  }
  if (n === 2) {
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, 0, W, H);
    // 에러 창은 얼굴 둘레로만
    const w = u * .46, R = [[-.1, .16], [.3, .1], [.72, .13], [1.02, .2], [-.02, .3], [1.04, .36], [-.12, .47], [1.1, .52], [.02, .63], [.98, .67], [.12, .79], [.86, .8]];
    R.slice(0, 1 + floor(d / .1)).forEach(([x, y], i) => { let X = x * W, Y = y * H; const dx = X - f.x, dy = Y - f.y, need = max((f.w * .56 + w * .5 - abs(dx)), 0), vert = max(f.h * .56 + w * .24 - abs(dy), 0); if (need > 0 && vert > 0) { if (need < vert) X += Math.sign(dx || 1) * need; else Y += Math.sign(dy || 1) * vert; } for (let k = 2; k >= 0; k--) oops(c, X - k * w * .05, Y - k * w * .06, w, i + k, 0); });
  }
  c.fillStyle = '#24262d'; c.fillRect(0, 0, W, bar); txt(c, '졸업설계_최종_진짜최종 *', W * .035, bar / 2, bar * .4, '#fff', 'left', 600); txt(c, n === 2 ? '(응답 없음)' : n ? '저장 안 됨' : '밤 11:02', W * .965, bar / 2, bar * .36, n ? '#ff9d8a' : '#b9bdc8', 'right', 700);
  if (n === 1) { const h = u * .11, y = H * .79; cap(c, 'Ctrl', W * .5 - h * .82, y, h * 1.75, h, true); cap(c, 'V', W * .5 + h * .82, y, h * 1.1, h, floor(t / 130) % 2 === 0); }
  sub(c, CUTS[n][1]);
}
function saveStep(q, t, small) {
  // 사진 모드와 효과 목록에서는 '응답 없음' 장면이 기본. 복붙 게임은 영상에서만
  if (small || mode !== 'video') { if (q.v?.ph !== 'cut') q.v = {ph: 'cut', cut: 2, t0: t}; q.v.t0 ||= t; if (small && t - q.v.t0 > 4500) q.v.t0 = t; return; }
  if (q.v?.ph === 'cut') q.v = null;
  const v = q.v ||= {ph: 'work', t0: t, n: 0, clips: [], hits: 0, next: 6 + floor(random() * 3), round: 0}, d = (t - v.t0) / 1000, go = ph => { v.ph = ph; v.t0 = t; }, f = main();
  if (v.ph === 'work' && d > max(.13, .42 - v.n * .035)) { v.t0 = t; if (v.n++ % 2) { const i = v.clips.length; v.clips.push({x: W * [.2, .8, .22, .78, .5, .3, .7, .2, .8][i % 9] + rr(-20, 20), y: H * [.25, .3, .55, .6, .8, .42, .75, .8, .22][i % 9] + rr(-20, 20), at: t}); if (v.clips.length >= v.next) go('warn'); } }
  if (v.ph === 'warn') {
    const kx = W * .5, ky = H * .7, near = p => p && abs(p.x - kx) < W * .36 && abs(p.y - ky) < H * .13; for (const h of hands) { const inside = near(h); if (d > .3 && inside && (h.out || hypot(h.vx, h.vy) > h.s * 3)) v.hit = 1; h.out = !inside; } if (rub && !small && near(rub)) v.hit = 1; if (small && v.round % 2 && d > 1.4) v.hit = 1;
    if (v.hit) { v.hit = 0; v.hits++; go('ok'); if (!small) for (const s of [-1, 1]) burst(q, W * (.5 + s * .25), H * .6, W * .1); } else if (d > 1.9) go('hang');
  }
  if (v.ph === 'ok' && d > 1.5 || v.ph === 'dead' && d > 3.2) { v.clips = []; v.n = 0; v.round++; v.next = 6 + floor(random() * 4); go('work'); }
  if (v.ph === 'hang' && d > 1.45) go('off'); if (v.ph === 'off' && d > .42) { v.lost = pick(LOST); go('dead'); }
}
const box = (c, x, y, w, h, z, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, z); c.fill(); }, txt = (c, s, x, y, z, col, al = 'center', wt = 700) => { c.font = `${wt} ${z}px ${DF}`; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); };
function cap(c, s, x, y, w, h, down) { const e = h * .17; box(c, x - w / 2, y - h / 2 + e, w, h, h * .2, '#a9adb8'); const o = down ? e * .8 : 0; box(c, x - w / 2, y - h / 2 + o, w, h, h * .2, '#d9dce4'); box(c, x - w / 2 + h * .07, y - h / 2 + o + h * .04, w - h * .14, h * .84, h * .16, '#fdfdff'); txt(c, s, x, y + o - h * .04, h * .42, '#26262b', 'center', 800); }
function face1(c, x, y, w, k = 1) { const f = main(), sw = f.w * 1.7, sh = f.h * 1.75, h = w * sh / sw; c.save(); c.translate(x, y); c.scale(k, k); shade(c, 14, 6); box(c, -w / 2, -h / 2 - w * .11, w, h + w * .11, w * .035, '#fff'); shade(c, 0, 0); for (const [i, col] of ['#ff5f57', '#febc2e', '#28c840'].entries()) { c.fillStyle = col; c.beginPath(); c.arc(-w / 2 + w * (.07 + i * .065), -h / 2 - w * .053, w * .021, 0, 7); c.fill(); } c.save(); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, [0, 0, w * .035, w * .035]); c.clip(); c.drawImage(base, f.x - sw / 2, f.y - sh * .56, sw, sh, -w / 2, -h / 2, w, h); c.restore(); c.restore(); return h; }
const ERR = [['오류', '응답이 없습니다'], ['메모리 부족', '창을 너무 많이 열었습니다'], ['치명적인 오류', '파일이 손상되었습니다'], ['저장 실패', '다른 곳에서 사용 중입니다'], ['오류 0x마감', '알 수 없는 이유입니다'], ['라이선스 만료', '학생용 버전입니다']];
function oops(c, x, y, w, i, round) {
  const [a, b] = ERR[(i * 5 + round) % ERR.length], h = w * .5, l = x - w / 2, p = y - h / 2; c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(l + w * .018, p + w * .022, w, h); c.fillStyle = '#ecebe6'; c.fillRect(l, p, w, h); c.strokeStyle = '#8b8b90'; c.lineWidth = w * .006; c.strokeRect(l, p, w, h); c.fillStyle = '#1b4fbf'; c.fillRect(l + w * .008, p + w * .008, w * .984, w * .096); txt(c, a, l + w * .035, p + w * .058, w * .055, '#fff', 'left', 700); c.fillStyle = '#d8372b'; c.fillRect(l + w * .908, p + w * .018, w * .074, w * .074); txt(c, '×', l + w * .945, p + w * .055, w * .075, '#fff', 'center', 700);
  c.fillStyle = '#d8372b'; c.beginPath(); c.arc(l + w * .12, p + w * .225, w * .058, 0, 7); c.fill(); txt(c, '×', l + w * .12, p + w * .225, w * .1, '#fff', 'center', 800); txt(c, b, l + w * .215, p + w * .225, w * .056, '#1d1d1f', 'left', 600); c.fillStyle = '#fbfbf9'; c.fillRect(l + w * .37, p + w * .355, w * .26, w * .095); c.strokeRect(l + w * .37, p + w * .355, w * .26, w * .095); txt(c, '확인', x, p + w * .405, w * .05, '#1d1d1f', 'center', 600);
}
function saveDraw(c, q, t, small) {
  const v = q.v; if (!v) return; if (v.ph === 'cut') return cutDraw(c, v, t); const d = (t - v.t0) / 1000, u = min(W, H * .75), bar = H * .052, dirty = v.ph !== 'ok';
  if (v.ph === 'dead') {
    c.fillStyle = '#101114'; c.fillRect(0, 0, W, H); const k = min(1, d * 3), fh = u * .42; c.save(); c.globalAlpha = k; face1(c, W / 2, H * .37, u * .42); c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, W, H); c.restore();
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = (t / 900 + i / 3) % 1; c.fillStyle = `rgba(120,200,255,${.9 * (1 - z)})`; c.beginPath(); c.arc(W / 2 + s * u * .075, H * .36 + z * u * .24, u * .014, 0, 7); c.fill(); }
    txt(c, v.lost, W / 2, H * .67, u * .066, '#fff', 'center', 800); txt(c, '저장되지 않고 사라졌습니다', W / 2, H * .725, u * .046, '#c9cbd2', 'center', 600); if (d > .5) txt(c, '복구된 파일 0개', W / 2, H * .79, u * .038, '#ff7b72', 'center', 700); if (d > 1.3) txt(c, `다시 시작하는 중${'.'.repeat(1 + floor(t / 400) % 3)}`, W / 2, H * .87, u * .034, '#8d9099', 'center', 500); return;
  }
  for (const p of v.clips) { const a = (t - p.at) / 1000; face1(c, p.x, p.y, u * .3, a < .3 ? 1.18 - .18 * a / .3 : 1); }
  // 프로그램 창
  c.fillStyle = '#24262d'; c.fillRect(0, 0, W, bar); txt(c, `졸업설계_최종_진짜최종${dirty ? ' *' : ''}`, W * .035, bar / 2, bar * .4, '#fff', 'left', 600); txt(c, v.ph === 'hang' ? '(응답 없음)' : dirty ? '저장 안 됨' : '저장됨', W * .965, bar / 2, bar * .36, dirty ? '#ff9d8a' : '#7be39b', 'right', 700);
  c.fillStyle = '#24262d'; c.fillRect(0, H - bar, W, bar); if (v.ph === 'work') txt(c, v.n % 2 ? '명령: 복사' : '명령: 붙여넣기', W * .035, H - bar / 2, bar * .38, '#b9bdc8', 'left', 500);
  const cx1 = W * .5 + sin(t / 610) * W * .3, cy1 = H * .5 + cos(t / 470) * H * .25; if (v.ph === 'work') { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = u * .0025; c.beginPath(); c.moveTo(cx1, bar); c.lineTo(cx1, H - bar); c.moveTo(0, cy1); c.lineTo(W, cy1); c.stroke(); c.strokeRect(cx1 - u * .012, cy1 - u * .012, u * .024, u * .024); }
  if (v.ph === 'work' && v.n) { const V = v.n % 2 === 0, down = d < .22, y = H * .86, h = u * .12; cap(c, 'Ctrl', W * .5 - h * .82, y, h * 1.75, h, down); cap(c, V ? 'V' : 'C', W * .5 + h * .82, y, h * 1.1, h, down); }
  if (v.ph === 'warn') for (let i = 0; i < min(5, floor(d / .22)); i++) oops(c, W * [.24, .77, .3, .72, .5][i], H * [.2, .29, .42, .5, .13][i], u * .44, i, v.round);
  if (v.ph === 'warn') {
    c.fillStyle = `rgba(214,30,30,${.12 + .12 * sin(t / 70)})`; c.fillRect(0, bar, W, H - bar * 2); const s = 1 + .05 * sin(t / 90), h = u * .22, x = W / 2, y = H * .7; box(c, x - u * .4, y - h * 1.55, u * .8, h * .62, h * .31, '#d5231a'); txt(c, '컴퓨터가 수상해요! 지금 저장!', x, y - h * 1.24, u * .046, '#fff', 'center', 800);
    c.save(); c.translate(x, y); c.scale(s, s); cap(c, 'Ctrl', -h * .72, 0, h * 1.7, h); cap(c, 'S', h * .95, 0, h * 1.15, h); c.restore(); const w = u * .7; box(c, x - w / 2, y + h * .92, w, h * .12, h * .06, 'rgba(255,255,255,.4)'); box(c, x - w / 2, y + h * .92, w * max(.02, 1 - d / 1.9), h * .12, h * .06, '#fff');
  }
  if (v.ph === 'ok') { const z = d < .4 ? 1 - Math.pow(2, -8 * d / .4) * cos(d * 30) : 1; c.save(); c.translate(W / 2, H * .7); c.scale(z, z); shade(c, 20, 6); box(c, -u * .33, -u * .095, u * .66, u * .19, u * .05, '#1f9d55'); shade(c, 0, 0); txt(c, '저장했다!!', 0, -u * .02, u * .072, '#fff', 'center', 900); txt(c, `오늘 살린 작업 ${v.hits}번`, 0, u * .052, u * .034, '#d9ffe6', 'center', 600); c.restore(); }
  if (v.ph === 'hang' || v.ph === 'off') {
    // 화면이 갈라지면서 에러 창이 계단처럼 쏟아진다
    const g = v.ph === 'off' ? 1.45 : d; for (let i = 0; i < 7; i++) if (sin(floor(t / 45) * 12.9 + i * 78.2) > .1) { const y = (floor(t / 45) * .37 + i * .143) % 1 * H, h = H * (.012 + .03 * ((i * .37) % 1)), k = c.canvas.width / W; c.drawImage(c.canvas, 0, y * k, c.canvas.width, h * k, sin(i * 5 + t / 30) * W * .07, y, W, h); }
    const n = min(26, floor(g / .045)); for (let i = 0; i < n; i++) { const col = floor(i / 9), s = i % 9; oops(c, W * ([.3, .62, .42][col] + s * .034), H * ([.16, .24, .4][col] + s * .052), u * .54, i, v.round); }
  }
  if (v.ph === 'off') { const k = min(1, d / .14), y = H / 2 * (1 - k) + 2, w = d < .16 ? W : W * max(0, 1 - (d - .16) / .18), x = (W - w) / 2; c.fillStyle = '#000'; c.fillRect(0, 0, W, H / 2 - (H / 2 - y) * 1 >= 0 ? H / 2 - (H / 2) * (1 - k) - 2 : 0); c.fillRect(0, H / 2 + (H / 2) * (1 - k) + 2, W, H); if (k >= 1) { c.fillRect(0, 0, W, H); if (w > 1) box(c, x, H / 2 - 3, w, 6, 3, '#fff'); } }
}
// ---------- 2027 will be my year: 지난 해는 줄 긋고, 올해만 남긴다
function yearDraw(c, small) {
  const m = min(W, H), z = m * (small ? .07 : .045), lh = z * 1.24, x = small ? W * .94 : W * .965, y0 = H * (small ? .62 : .935) - lh * 4; c.save(); c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.font = `300 ${z}px ${TF}`; c.shadowColor = 'rgba(60,10,45,.4)'; c.shadowBlur = small ? 0 : z * .2;
  for (let i = 0; i < 5; i++) { c.fillStyle = '#ffd9f4'; const s = `${2023 + i} will be my year`, y = y0 + lh * i; c.fillText(s, x, y); if (i < 4) c.fillRect(x - c.measureText(s).width - z * .14, y - z * .33, c.measureText(s).width + z * .28, z * .085); } c.restore();
}
// ---------- last candle: 후 불면 2026 의 불꽃이 2027 로 날아가고, 2026 은 녹아내린다
const BLOW = {seen: [], on: 0, last: 0, v: 0, face: null};
// 평소 입 모양을 기억해 두고, 그보다 확 오므라들면 부는 것으로 본다
function blowing(f, t) {
  const gap = t - BLOW.last, dt = min(.1, gap / 1000); BLOW.last = t; if (!f || f.lipW == null || gap > 700) { BLOW.seen = []; BLOW.on = BLOW.v = 0; if (!f || f.lipW == null) return 0; }
  // 입술을 둥글게 모을수록 커지는 값. 최근 5초 동안의 평소 얼굴 가운데 높은 쪽을 기준으로 삼아, 웃다가 돌아온 표정을 부는 것으로 보지 않는다
  const raw = f.lipH / max(.05, f.lipW); BLOW.v ||= raw; BLOW.v += (raw - BLOW.v) * min(1, dt * 14); const v = BLOW.v, b = BLOW.seen, z = b.map(o => o[1]).sort((p, q) => p - q), base = z.length ? z[floor((z.length - 1) * .75)] : v;
  // 입술을 확실히 오므렸으면(1.6 이상) 평소 얼굴과 비교하지 않고 바로 부는 것으로 본다
  const ready = b.length > 8 && t - b[0][0] > 1300, yes = f.mouth < .1 && abs(f.yaw) < .55 && ((v > 1.6 && f.lipW < .46) || (ready && v > max(base * 1.2, 1.25) && f.lipW < .45));
  if (!yes && v < 1.45 && (!b.length || t - b[b.length - 1][0] > 90)) { b.push([t, v]); while (b.length && t - b[0][0] > 5000) b.shift(); }
  BLOW.on = clamp(BLOW.on + (yes ? dt : -dt * 1.5), 0, .8); return BLOW.on > .22 ? 1 : 0;
}
function candleDraw(c, q, t, small) {
  const m = min(W, H), f = faces[0], v = q.c ||= {b: 0, at: 0}, dt = clamp((t - (v.t || t - 16)) / 1000, .001, .1); v.t = t; const ez = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, seg = (s, a0, b0) => ez((s - a0) / (b0 - a0));
  // b 는 부는 정도, s 는 불꽃이 떠난 뒤 흐른 시간
  let s; if (q.cut4 != null) { v.b = q.cut4 === 1 ? .8 : 0; s = [-1, -1, .85, 9][q.cut4]; }
  else if (small) { const k = (t / 1000) % 10; v.b = k > 1.6 && k < 2.4 ? .8 : 0; s = k < 2.4 ? -1 : k - 2.4; }
  else { const tap = rub || q.poke; if (!v.at) { const go = blowing(f, t); v.b = clamp(v.b + (go ? dt / .45 : -dt * .8), 0, 1); if (tap && !v.tap) v.b = 1; if (v.b >= 1) v.at = t; } else if (tap && !v.tap && t - v.at > 7000) v.at = v.b = 0; v.tap = !!rub; q.poke = false; s = v.at ? (t - v.at) / 1000 : -1; }
  const u = small ? 1.5 : 1, hc = m * (small ? .38 : .43) * u, k0 = hc / 888, gap = m * (small ? .2 : .25) * u, by = H * (small ? .86 : .955), xA = W / 2 - gap, xB = W / 2 + gap, wy = by - hc + 6 * k0, wx = 3 * k0;
  const fly = seg(s, .05, 1.6), lit2 = s < 0 ? 0 : seg(s, 1.5, 2.05), melt = s < 0 ? 0 : seg(s, .35, 4), drop = hc * .8 * melt, away = s < 0 ? 0 : 1, fl = n => 1 + .035 * sin(t / 83 + n * 2) + .03 * sin(t / 131 + n * 5) + .02 * sin(t / 47 + n);
  // 날아가는 불꽃의 길: 살짝 떠올랐다가 2027 심지로 내려앉는다
  const at = k => [xA + wx + (xB - xA) * k, wy - m * u * (.018 * sin(k * PI) + .05 * Math.pow(sin(k * PI), 1.2))], [fx, fy] = at(max(0, fly));
  // 2026 이 다 녹으면 2027 이 내 앞, 가슴 높이까지 살짝 커지며 다가온다
  const near = s < 0 ? 0 : (x => x * x * x * (x * (x * 6 - 15) + 10))(clamp((s - 4) / 2.1, 0, 1)), F = f || main(), wT = clamp(F.y + F.h * .5 + F.h * .36, H * .5, H * .7), low = clamp((F.y + F.h * .86 - H * .7) / (H * .1), 0, 1), xT = clamp(F.x + (F.x > W / 2 ? -1 : 1) * F.w * .95 * low, W * .12, W * .88), e0 = s < 0 || v.nx == null ? 1 : min(1, dt * 4); v.nx = (v.nx ?? xT) + (xT - (v.nx ?? xT)) * e0; v.ny = (v.ny ?? wT) + (wT - (v.ny ?? wT)) * e0;
  const zT = clamp((H * .9 - v.ny) / (hc * .55), 1.12, 1.6), Z = 1 + (zT - 1) * near, xN = xB + (v.nx - xB) * near, yN = by + (v.ny + (by - wy) * zT - by) * near;
  c.save(); c.globalCompositeOperation = 'soft-light'; c.fillStyle = 'rgba(255,250,255,.05)'; c.fillRect(0, 0, W, H);
  const lx = s < 0 ? xA : fx + (v.nx - fx) * near, ly = s < 0 ? wy : fy + (v.ny - fy) * near, p = (.8 + .25 * lit2) * fl(1), R = m * (.62 + .02 * sin(t / 150)), g0 = c.createRadialGradient(lx, ly, 0, lx, ly, R); g0.addColorStop(0, `rgba(255,232,208,${.34 * p})`); g0.addColorStop(.35, `rgba(255,236,220,${.13 * p})`); g0.addColorStop(1, 'rgba(255,206,170,0)'); c.globalCompositeOperation = 'screen'; c.fillStyle = g0; c.fillRect(0, 0, W, H);
  const g1 = c.createRadialGradient(lx, ly - m * .15, 0, lx, ly - m * .15, R * 1.3); g1.addColorStop(0, `rgba(255,236,212,${.5 * p})`); g1.addColorStop(1, 'rgba(255,226,196,0)'); c.globalCompositeOperation = 'soft-light'; c.fillStyle = g1; c.fillRect(0, 0, W, H); c.restore();
  // 초는 움직이지 않는다. 숫자는 작게 새긴 듯이, 켜진 2027 은 올해의 색으로
  // 녹을 때는 초가 아래로 내려앉으며 바닥에 고인다. 숫자는 가운데 판에 도톰하게 새긴다
  const body = (x, n, glow, down = 0) => {
    const year = '20' + n.slice(3), z = 72 * k0;
    const mlt = down / hc / .8, im = IMG[n], cx = n === 'can26' ? 125 : 115.5, rx = 109 * k0, ry = 34 * k0;
    if (mlt > .01) { const w = 520 * k0 * (.5 + .5 * Math.pow(mlt, .7)), h = w * 112 / 468; c.save(); c.globalAlpha = min(1, mlt * 6); c.shadowColor = 'rgba(60,60,85,.3)'; c.shadowBlur = small ? 0 : m * .016; c.shadowOffsetY = m * .004; c.drawImage(IMG.pool, x - w * .474, by - h * .62, w, h); c.restore(); }
    c.save(); c.translate(x, by); if (down) { c.beginPath(); c.rect(-200 * k0, -hc * 1.1, 400 * k0, hc * 1.1 - ry); c.ellipse(0, -ry, rx, ry, 0, 0, PI); c.clip(); }
    c.translate(0, down); c.shadowColor = 'rgba(60,60,85,.34)'; c.shadowBlur = small || down ? 0 : m * .02; c.shadowOffsetY = m * .005; c.drawImage(im, -cx * k0, -888 * k0, im.width * k0, 900 * k0); c.shadowColor = 'transparent';
    // 양각: 위 왼쪽은 빛, 아래 오른쪽은 그늘. 불이 붙어도 색은 그대로
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `300 ${z}px ${TF}`; const ty = -(n === 'can26' ? 421 : 415) * k0, d = z * .03, mix = (p, q) => p.map((v, i) => round(v + (q[i] - v) * 0)); if ('letterSpacing' in c) c.letterSpacing = `${z * .02}px`;
    for (let i = 4; i > 0; i--) { c.fillStyle = `rgba(${mix([96, 94, 112], [40, 120, 128])},${.2 + .05 * (4 - i)})`; c.fillText(year, d * i * .55, ty + d * i * .75); } c.fillStyle = '#fff'; c.fillText(year, -d * .7, ty - d * .8); c.fillStyle = `rgb(${mix([226, 225, 231], [142, 211, 214])})`; c.fillText(year, 0, ty); c.restore();
    if (glow > .01) { c.save(); c.globalCompositeOperation = 'soft-light'; const g = c.createRadialGradient(x, by - hc * .9, 0, x, by - hc * .9, hc * .6); g.addColorStop(0, `rgba(255,206,150,${.75 * glow})`); g.addColorStop(1, 'rgba(255,206,150,0)'); c.fillStyle = g; c.beginPath(); c.rect(x - 106 * k0, by - hc * .9, 212 * k0, hc * .6); c.fill(); c.restore(); }
  };
  const ahead = g => { c.save(); c.translate(xN, yN); c.scale(Z, Z); c.translate(-xB, -by); g(); c.restore(); };
  body(xA, 'can26', 1 - away, drop); ahead(() => body(xB, 'can27', lit2));
  const flame = (x, y, p, bend, n, glow = 1) => { if (p <= .02) return; const h = m * .1 * u * p * fl(n), k = h / 270; c.save(); c.translate(x, y); c.globalCompositeOperation = 'screen'; const R = m * .15 * u * (.5 + .5 * p) * glow, g = c.createRadialGradient(0, -h * .45, 0, 0, -h * .45, R); g.addColorStop(0, `rgba(255,206,146,${.55 * min(1, p)})`); g.addColorStop(.4, `rgba(255,186,120,${.2 * min(1, p)})`); g.addColorStop(1, 'rgba(255,180,120,0)'); c.fillStyle = g; c.fillRect(-R, -R - h * .45, R * 2, R * 2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = min(1, p * 1.8); c.rotate(bend * .8 + sin(t / 260 + n) * .022); c.transform(1, 0, -bend * .6 + sin(t / 190 + n * 3) * .03, 1 - abs(bend) * .15, 0, 0); c.drawImage(IMG.flame, -98 * k, -300 * k, 200 * k, 350 * k); c.restore(); };
  if (s < 0) flame(xA + wx, wy + 4 * k0, 1, v.b * (1 + .1 * sin(t / 45)), 1);
  else if (fly < 1 || lit2 < .02) {
    // 꼬리처럼 남는 빛
    c.save(); c.globalCompositeOperation = 'screen'; for (let i = 1; i < 26; i++) { const k = fly - i * .014 * (1 + sin(fly * PI)); if (k <= 0) break; const [x, y] = at(k), z = 1 - i / 26, R = m * u * .021 * z, g = c.createRadialGradient(x, y - m * u * .012, 0, x, y - m * u * .012, R); g.addColorStop(0, `rgba(255,232,196,${(.16 * z).toFixed(3)})`); g.addColorStop(1, 'rgba(255,214,166,0)'); c.fillStyle = g; c.fillRect(x - R, y - R - m * u * .012, R * 2, R * 2); } c.restore();
    flame(fx, fy + 4 * k0, 1 - .52 * sin(clamp(fly, 0, 1) * PI), sin(fly * PI) * .55 * (1 - fly * .6), 1, 1.15);
  }
  if (lit2 >= .02) ahead(() => flame(xB + wx, wy + 4 * k0, 1 + .16 * sin(lit2 * PI), 0, 2));
  // 2026 이 남기는 연기
  if (s > .15) {
    const age = s - .15, long = max(.38, 1 - age / 9), top = min(1, age * .4), n = small ? 22 : 54; c.save(); c.globalCompositeOperation = 'screen';
    for (let i = 0; i < n; i++) { const z = (i + ((t / 1000 * .34 * n) % 1)) / n; if (z > top) break; const w = m * u, x = xA + wx + (sin(z * 6.2 - t / 760) * .03 * z + sin(z * 13 - t / 520) * .011 * z + sin(z * 2.6 + t / 2100) * .028 * z - .17 * Math.pow(z, 1.3)) * w, y = wy + drop - z * w * .4, R = w * (.006 + .03 * Math.pow(z, 1.25)), al = .36 * long * min(1, z * 9) * Math.pow(1 - z, 1.15), g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(240,240,244,${al.toFixed(3)})`); g.addColorStop(1, 'rgba(240,240,244,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2); } c.restore();
  }
}
// ---------- me: 시계처럼 둘러선 비전보드. 손가락이 닿은 단어만 2027 올해의 색(Aqua Splash)이 된다
const WISH = [['pure heart', .042], ['sweet dreams', .042], ['soft life', .042], ['good sleep', .042], ['glow up', .042], ['dream job', .042], ['blessed', .042], ['angel era', .042]], AQUA = [133, 206, 209], WHITE = [255, 255, 255];
function wishBoxes(c, small) {
  const m = min(W, H), k = small ? 1.3 : 1.14, tall = W < H, rx = tall ? W * .4 : H * .56, ry = H * (small ? .29 : .365), cy0 = H * (small ? .5 : .53);
  return WISH.map(([s, z0], i) => { const z = m * z0 * k, an = (i + .5) * PI / 4; c.font = `300 ${z}px ${TF}`; const hw = c.measureText(s).width / 2, pad = m * .025; return {s, z, hw, x: clamp(W / 2 + sin(an) * rx, hw + pad, W - hw - pad), y: cy0 - cos(an) * ry}; });
}
function wishAt(L, x, y) { let b = -1, bd = 1e9; const m = min(W, H); L.forEach((o, i) => { const dx = max(0, abs(x - o.x) - o.hw), dy = max(0, abs(y - o.y) - o.z * .5), d = hypot(dx, dy); if (d < m * .035 && d < bd) { bd = d; b = i; } }); return b; }
// 투명한 날개가 달린 작은 빛의 요정이 단어 사이를 날아다닌다. 머문 단어가 올해의 색으로 물들고, 손으로 고르면 그리로 간다
const GOSSAMER = [[1, .5], [.7, .42]].map(([len, fat]) => {
  const [c, x] = mk(200, 110), L = 188 * len, h = 96 * fat, leaf = () => { x.beginPath(); x.moveTo(4, 55); x.bezierCurveTo(L * .3, 55 - h * .5, L * .78, 55 - h * 1.1, L, 55 - h * .3); x.bezierCurveTo(L * 1.02, 55 + h * .3, L * .5, 55 + h * .62, 4, 55); x.closePath(); }, g = x.createLinearGradient(0, 0, L, 0); [[0, 'rgba(255,255,255,.95)'], [.3, 'rgba(226,246,250,.6)'], [.62, 'rgba(236,226,250,.44)'], [.85, 'rgba(255,230,240,.5)'], [1, 'rgba(255,255,255,.75)']].forEach(p => g.addColorStop(...p));
  leaf(); x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 1.6; x.stroke(); x.clip(); x.lineWidth = .9; x.strokeStyle = 'rgba(255,255,255,.7)'; for (let i = -3; i < 4; i++) { x.beginPath(); x.moveTo(4, 55); x.quadraticCurveTo(L * .5, 55 + i * h * .16 - h * .14, L, 55 + i * h * .3 - h * .2); x.stroke(); } return c;
});
function fairy(c, q, t, dt, spot, small) {
  const m = min(W, H), s = m * (small ? .24 : .16), l = q.elf ||= {i: 0, from: 0, k: 1, rest: 0, L: [], run: 0};
  if (l.k >= 1) { q.on = l.i; l.rest += dt; const to = q.pick != null ? q.pick : l.rest > 1.8 ? (l.i + 1) % spot.length : l.i; if (to !== l.i) { l.from = l.i; l.i = to; l.k = 0; l.rest = 0; q.on = null; } } else l.k = min(1, l.k + dt / 1.15);
  const A0 = spot[l.from], B0 = spot[l.i], e = l.k * l.k * (3 - 2 * l.k), dx = B0[0] - A0[0], dy = B0[1] - A0[1], d = hypot(dx, dy) || 1, arc = sin(l.k * PI), out = min(m * .1, d * .4), sw = sin(l.k * PI * 2) * out * .35;
  let x = clamp(A0[0] + dx * e + dy / d * (arc * out + sw) + sin(t / 610) * m * .009 + (l.hold = (l.hold || 0) + ((q.pick != null && l.k >= 1 ? 1 : 0) - (l.hold || 0)) * min(1, dt * 2)) * sin(t / 900) * m * .05, s * .6, W - s * .6), y = A0[1] + dy * e - dx / d * (arc * out + sw) - s * .62 + sin(t / 430) * m * .008; if (faces[0]) { const f = faces[0], ex = f.w * .62 + s * .3, ey = f.h * .62 + s * .3, ox = (x - f.x) / ex, oy = (y - f.y) / ey, o = hypot(ox, oy); if (o < 1) { const n = 1 / max(.25, o); x = clamp(f.x + (abs(ox) < .05 ? .05 : ox) * n * ex, s * .5, W - s * .5); y = f.y + oy * n * ey; } } l.sx = l.sx == null ? x : l.sx + (x - l.sx) * min(1, dt * 9); y = max(y, s * .44); l.sy = l.sy == null ? y : l.sy + (y - l.sy) * min(1, dt * 9); x = l.sx; y = l.sy; const vx = l.x == null ? 0 : (x - l.x) / dt, vy = l.y == null ? 0 : (y - l.y) / dt; l.run += hypot(vx, vy) * dt + dt * m * .02;
  while (l.run > m * .009) { l.run -= m * .009; if (l.L.length > (small ? 40 : 150)) continue; const big = random() < .11; l.L.push({x: x + rr(-.12, .12) * s, y: y + rr(-.05, .25) * s, vx: rr(-.03, .03) * m, vy: rr(-.01, .05) * m, s: big ? s * rr(.3, .75) : s * rr(.04, .11), k: big ? floor(random() * 8) : -1, p: random() * 7, w: rr(90, 190), a: 0, l: rr(.7, 1.7)}); } l.x = x; l.y = y;
  l.L = mist(c, l.L, t, dt, m * .06);
  c.save(); c.shadowColor = 'transparent'; c.translate(x, y); const g = c.createRadialGradient(0, 0, 0, 0, 0, s * .8); g.addColorStop(0, 'rgba(255,252,244,.85)'); g.addColorStop(.25, 'rgba(255,248,240,.32)'); g.addColorStop(1, 'rgba(255,246,240,0)'); c.fillStyle = g; c.fillRect(-s, -s, s * 2, s * 2);
  c.rotate(clamp(vx / m * .32, -.45, .45)); const fl = .34 * sin(t / 24); for (const sd of [-1, 1]) for (const [n, an] of [[1, .42], [0, -.62]]) { c.save(); c.scale(sd, 1); c.rotate(an + fl * (n ? .7 : 1)); c.globalAlpha = .92; c.drawImage(GOSSAMER[n], 0, -s * .165, s * .6, s * .33); c.restore(); }
  // 몸은 길쭉한 물방울 모양의 빛
  c.beginPath(); c.moveTo(0, -s * .15); c.bezierCurveTo(s * .062, -s * .12, s * .05, s * .06, 0, s * .27); c.bezierCurveTo(-s * .05, s * .06, -s * .062, -s * .12, 0, -s * .15); c.shadowColor = 'rgba(255,244,226,1)'; c.shadowBlur = s * .12; c.fillStyle = '#fffdf8'; c.fill(); c.shadowColor = 'transparent'; c.globalAlpha = .75 + .25 * sin(t / 170); spark(c, 0, 0, -s * .08, s * 1.05); c.restore();
}
function meDraw(c, q, t, small) {
  const m = min(W, H), f = main(); c.save(); c.textBaseline = 'middle'; c.textAlign = 'center'; const L = wishBoxes(c, small); q.mix ||= L.map(() => 0); const dt = clamp((t - (q.meT || t - 16)) / 1000, .001, .12); q.meT = t;
  if (small) q.pick = floor(t / 4200) % WISH.length; else { for (const h of hands) if (h.l && t - h.seen < 60) { const n = wishAt(L, ...h.l[8]); if (n >= 0) { q.pick = n; break; } } if (rub) { const n = wishAt(L, rub.x, rub.y); if (n >= 0) q.pick = n; } }
  // 단어는 제자리에서 색만 물들고, 요정이 날아와 그 옆에 머문다
  const zm = m * .078, mx = clamp(f.x, W * .3, W * .7), y1 = min(f.y + f.h * 1.05, H * (small ? .62 : .765)), spot = []; c.shadowColor = 'rgba(70,40,65,.38)';
  L.forEach((o, i) => {
    const v = q.mix[i] += ((q.pick === i || q.pick == null && q.on === i ? 1 : 0) - q.mix[i]) * (small ? .6 : .2), z = o.z * (1 + .2 * v); c.font = `300 ${z}px ${TF}`; const hw = c.measureText(o.s).width / 2, x = clamp(o.x, hw + m * .02, W - hw - m * .02);
    c.shadowBlur = small ? 0 : z * .24; c.fillStyle = `rgb(${WHITE.map((n, p) => round(n + (AQUA[p] - n) * v))})`; c.fillText(o.s, x, o.y); spot[i] = [x, o.y - z * .42];
  });
  c.font = `500 ${zm}px ${TF}`; c.shadowBlur = small ? 0 : zm * .2; c.fillStyle = '#fff'; c.fillText('me', mx, y1); fairy(c, q, t, dt, spot, small); c.restore();
}
// ---------- 깃털: 하나씩 좌우로 흔들리며 천천히 내려온다. 고개를 흔들면 위에서 하나씩 쏟아진다
function plumes(c, q, t, small) {
  if (!IMG.feather) return; const m = min(W, H), dt = clamp((t - (q.pt || t - 16)) / 1000, .001, .1), L = q.pl ||= [], f = faces[0], big = small ? 1.4 : 1; q.pt = t;
  // 후보 자리 여러 곳 중 다른 깃털과 가장 먼 곳에 놓아 뭉치지 않게 한다
  const add = (y, s, g) => { let x = 0, best = -1; for (let i = 0; i < 9; i++) { const n = rr(.03, .97) * W; let d = 1e9; for (const o of L) d = min(d, hypot(o.x - n, (o.y - y) * .8)); if (d > best) { best = d; x = n; } } L.push({x, y, vx: 0, vy: m * .06 * g, s, g, k: floor(random() * 3), p: random() * 7, r: rr(-1.1, 1.1), w: rr(.75, 1.35), sw: rr(.7, 1.35), fl: random() < .5 ? -1 : 1, a: 0}); };
  if (!q.pl0) { q.pl0 = 1; for (let i = 0; i < (small ? 4 : 7); i++) add(rr(-.05, .9) * H, m * rr(.055, .12) * big, rr(.85, 1.2)); }
  q.pn = (q.pn || 0) - dt; if (q.pn <= 0 && L.length < (small ? 5 : 12)) { q.pn = rr(.6, 1.3); add(-m * .08, m * rr(.055, .13) * big, rr(.85, 1.2)); }
  // 도리도리: 약 3초에 걸쳐 화면 위 전체에서 크기와 빠르기가 다른 깃털이 하나씩 내려온다
  if (!small && f) { const s = abs(f.vx) > f.w * 1.6 ? f.vx > 0 ? 1 : -1 : 0; if (s && s !== q.ps && t - (q.pf || 0) < 700) q.pc = (q.pc || 0) + 1; else if (t - (q.pf || 0) > 700) q.pc = 0; if (s && s !== q.ps) { q.ps = s; q.pf = t; } if (q.pc >= 2 && !(q.rain > 6)) { q.pc = 0; q.rain = 26; q.rn = 0; } }
  if (q.rain > 0 && (q.rn -= dt) <= 0) { q.rain--; q.rn = rr(.04, .2); const s = rr(.04, .125); add(-m * rr(.05, .12), m * s, 1.5 + s * 7 + rr(0, .6)); }
  c.save(); c.shadowColor = 'rgba(70,65,95,.26)'; for (const o of L) {
    o.a += dt; const sw = sin(t / 1000 * o.w * 1.5 + o.p); o.vx += (sw * m * .075 * o.sw * Math.sqrt(o.g) - o.vx) * min(1, dt * 2.2); o.vy += (m * (.062 + .03 * abs(sw)) * o.g - o.vy) * min(1, dt * 2.4); o.x += o.vx * dt; o.y += o.vy * dt;
    o.al = f ? clamp((hypot((o.x - f.x) / f.w, (o.y - f.y) / f.h) - o.s / f.w * .4 - .5) / .16, 0, 1) : 1; c.globalAlpha = min(1, o.a * 2.5) * o.al * .96; c.save(); c.translate(o.x, o.y); c.rotate(o.r + sw * .55); c.scale(o.fl * (.72 + .28 * cos(t / 1000 * o.w + o.p)), 1); c.shadowBlur = small ? 0 : o.s * .1; c.shadowOffsetY = o.s * .04; c.drawImage(IMG.feather, o.k * 200, 0, 200, 200, -o.s / 2, -o.s / 2, o.s, o.s); c.restore();
  } c.restore(); q.pl = L.filter(o => o.y < H + m * .1);
}
// ---------- hug me: 발치에 선 아기 양. 두 손을 가슴 앞에 모으면 날개를 달고 품에 안긴다. 내 진짜 손은 양 위로 올라온다
const [hm, hmx] = mk(270, 360), [hc2, hcx] = mk(810, 1080);
function overHands(c, L) {
  // 처음부터 작은 크기로 매끈하게 그린 뒤 키운다. 큰 그림을 줄이면 아이폰에서 가장자리가 톱니처럼 깨진다
  const w3 = round(W / 3), h3 = round(H / 3); if (hm.width !== w3 || hm.height !== h3) { hm.width = w3; hm.height = h3; } if (hc2.width !== W || hc2.height !== H) { hc2.width = W; hc2.height = H; }
  hmx.setTransform(w3 / W, 0, 0, h3 / H, 0, 0); hmx.clearRect(0, 0, W, H); hmx.lineCap = hmx.lineJoin = 'round'; hmx.strokeStyle = hmx.fillStyle = '#fff';
  for (const h of L) { const l = h.l, u = hypot(l[9][0] - l[0][0], l[9][1] - l[0][1]), pw = max(u, hypot(l[5][0] - l[17][0], l[5][1] - l[17][1]) * 1.1), line = (ps, w) => { hmx.lineWidth = w; hmx.beginPath(); ps.forEach((p, i) => hmx[i ? 'lineTo' : 'moveTo'](p[0], p[1])); hmx.stroke(); };
    hmx.beginPath(); [0, 1, 2, 5, 9, 13, 17].forEach((n, i) => hmx[i ? 'lineTo' : 'moveTo'](l[n][0], l[n][1])); hmx.closePath(); hmx.fill(); line([l[0], l[1], l[2], l[5], l[9], l[13], l[17], l[0]], pw * .19);
    line([l[1], l[2], l[3], l[4]], pw * .2); for (const n of [5, 9, 13, 17]) line([l[n], l[n + 1], l[n + 2], l[n + 3]], pw * (n === 17 ? .145 : .17));
    // 손목에서 소매까지: 양 밖으로 나갈 만큼 길게, 점점 굵게
    const ex = (l[0][0] - l[9][0]) / (u || 1), ey = (l[0][1] - l[9][1]) / (u || 1), at = (d, s) => [l[0][0] + ex * pw * d - ey * pw * s, l[0][1] + ey * pw * d + ex * pw * s]; line([at(-.1, 0), at(.4, 0)], pw * .56); hmx.beginPath(); [at(.1, -.3), at(.75, -.5), at(3.4, -.72), at(3.4, .72), at(.75, .5), at(.1, .3)].forEach((p, i) => hmx[i ? 'lineTo' : 'moveTo'](p[0], p[1])); hmx.closePath(); hmx.fill(); }
  hcx.globalCompositeOperation = 'copy'; hcx.drawImage(base, 0, 0); hcx.globalCompositeOperation = 'destination-in'; hcx.imageSmoothingEnabled = true; hcx.imageSmoothingQuality = 'high'; hcx.drawImage(hm, 0, 0, W, H);
  if (hasMask) { ms.globalCompositeOperation = 'copy'; ms.imageSmoothingQuality = 'high'; ms.drawImage(mc, 0, 0, 144, 144); hcx.drawImage(mc2, 0, 0, W, H); } c.drawImage(hc2, 0, 0);
}
function hugDraw(c, q, t, small) {
  if (!IMG.hug || !IMG.lambkin) return; const m = min(W, H), f = main(), dt = clamp((t - (q.ht || t - 16)) / 1000, .001, .1), chin = f.y + f.h * .5; q.ht = t;
  const near = small ? [] : hands.filter(h => h.l && t - h.seen < 260).map(h => ({h, x: (h.l[0][0] + h.l[9][0] * 2) / 3, y: (h.l[0][1] + h.l[9][1] * 2) / 3})).filter(o => abs(o.x - f.x) < f.w * 1.2 && o.y > chin + f.h * .32 && o.y < chin + f.h * 2.6);
  // 두 손이 몸 앞에 모이면 바로, 한 손만 보이면 가슴 한가운데에 있을 때만
  const pose = small ? (t % 7000) > 2600 : near.length > 1 || near.length === 1 && abs(near[0].x - f.x) < f.w * .8; q.hw = clamp((q.hw || 0) + (pose ? dt / .35 : -dt / .9), 0, 1); if (q.hw >= 1) q.hug = true; else if (q.hw <= 0) q.hug = false;
  if (!small && q.poke) { q.keep = !q.keep && !q.hug; if (!q.keep) q.hug = false; } q.poke = false; const on = q.hug || q.keep;
  q.hk = clamp((q.hk || 0) + (on ? dt : -dt) / .75, 0, 1); const k = q.hk, ez = k * k * (3 - 2 * k), w1 = clamp(min(f.w * 3.12, (H - chin) * 1.85), m * .5, W * 1.12) * A.size, h1 = w1 * 727 / 827;
  // 품: 손이 보이면 손 높이에, 아니면 가슴 높이에
  const tx = clamp(near.length ? near.reduce((s, o) => s + o.x, 0) / near.length * .4 + f.x * .6 : f.x, w1 * .42, W - w1 * .42), ty = clamp(near.length ? near.reduce((s, o) => s + o.y, 0) / near.length : chin + f.h * .95, chin + h1 * .58, max(chin + h1 * .58, H - h1 * .2)), go = min(1, dt * 6);
  if (!on && k <= 0 || q.gx == null) { q.gx = tx; q.gy = ty; } else { q.gx += (tx - q.gx) * go; q.gy += (ty - q.gy) * go; }
  const s0 = m * (small ? .44 : .38) * A.size, sh0 = s0 * 671 / 553, x0 = W - s0 * .56, y0 = H * (small ? .84 : 1) - m * .035 - (sin(t / 1500) + 1) * m * .008, br = 1 + .008 * sin(t / 620), L = q.hd ||= [];
  c.save(); if (k < 1) { // 발치에 서 있다가 폴짝 뛰어오른다
    const e = ez, x = x0 + (q.gx - x0) * e, y = y0 - sh0 * .5 + (q.gy - (y0 - sh0 * .5)) * e - sin(e * PI) * m * .1; c.globalAlpha = clamp((1 - k) * 2.6, 0, 1);
    c.translate(x, y + sh0 * .5); c.rotate(-sin(e * PI) * .12); { const z = 1 + ez * .45; c.scale(-z, z); } c.shadowColor = 'rgba(50,40,50,.28)'; c.shadowBlur = small ? 0 : m * .016; c.shadowOffsetY = m * .004; c.drawImage(IMG.lambkin, -s0 / 2, -sh0, s0, s0 * 700 / 553); }
  c.restore(); if (k > .25) {
    const a = clamp((k - .3) * 2.4, 0, 1), z = .72 + .28 * ez + sin(clamp((k - .5) * 2, 0, 1) * PI) * .035; c.save(); c.globalAlpha = a; c.translate(q.gx, q.gy); c.rotate((f.roll || 0) * .25 + sin(t / 900) * .008); c.scale(z, z * br); c.shadowColor = 'rgba(40,30,40,.42)'; c.shadowBlur = small ? 0 : m * .026; c.shadowOffsetY = m * .01; c.drawImage(IMG.hug, -w1 * .53, -h1 * .66, w1, h1); c.restore();
    // 손과 팔은 양 몸 위로, 양 얼굴은 다시 그 앞으로
    if (!small && a > .6 && near.length) { overHands(c, near.map(o => o.h)); if (IMG.hughead) { c.save(); c.translate(q.gx, q.gy); c.rotate((f.roll || 0) * .25 + sin(t / 900) * .008); c.scale(z, z * br); c.drawImage(IMG.hughead, -w1 * .53 + 90 / 827 * w1, -h1 * .66 + 90 / 727 * h1, w1 * 390 / 827, h1 * 245 / 727); c.restore(); } }
  }
  // 안기는 순간 작은 빛이 흩어진다
  if (on && k > .3 && k < .8) for (let i = 0; i < (small ? 1 : 4) && L.length < 90; i++) { const big = random() < .3; L.push({x: q.gx + rr(-.5, .5) * w1, y: q.gy - rr(-.1, .7) * h1, vx: rr(-.06, .06) * m, vy: rr(-.1, .02) * m, s: big ? m * rr(.04, .1) : m * rr(.007, .015), k: big ? floor(random() * 8) : -1, p: random() * 7, w: rr(90, 190), a: 0, l: rr(.8, 1.8)}); }
  q.hd = mist(c, L, t, dt, m * .04);
}
// ---------- little lamb: 옆에 선 아기 양이랑 한 장. 바라봐 주면 좋아서 폴짝거린다
function petDraw(c, q, t, small) {
  if (!IMG.lambie) return; const m = min(W, H), f = main(), dt = clamp((t - (q.ht || t - 16)) / 1000, .001, .1), rt = IMG.lambie.height / IMG.lambie.width, y = H * (small ? .86 : 1) - m * .012 - A.y * H * .5, s0 = m * (small ? .56 : .5) * (W > H ? .8 : 1), room = (y - f.y - f.h * .42) / rt, s1 = (W - s0 * 1.0 < f.x + f.w * .55 ? min(s0, max(room, m * .3)) : s0) * A.size, s = q.sz = q.sz == null ? s1 : q.sz + (s1 - q.sz) * min(1, dt * 3), h = s * rt, x = W - s * .56 + A.x * W * .5; q.ht = t;
  const j = t < (q.lk?.until || 0) ? 1 : 0; q.joy = (q.joy || 0) + (j - (q.joy || 0)) * min(1, dt * 4); const up = Math.pow(abs(sin(t / 230)), 1.3) * m * .022 * q.joy, br = 1 + .008 * sin(t / 620) - .02 * q.joy * (1 - abs(sin(t / 230)));
  c.save(); c.translate(x - s * .04, y - m * .006); c.scale(1, .13); const g = c.createRadialGradient(0, 0, 0, 0, 0, s * .52); g.addColorStop(0, 'rgba(50,40,45,.34)'); g.addColorStop(1, 'rgba(50,40,45,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, s * .52, 0, 7); c.fill(); c.restore();
  c.save(); c.translate(x, y - up); c.rotate(sin(t / 1300) * .008); c.scale(1, br); c.shadowColor = 'rgba(50,40,50,.28)'; c.shadowBlur = small ? 0 : m * .016; c.shadowOffsetY = m * .004; c.drawImage(IMG.lambie, -s / 2, -h, s, h); c.restore();
  lace(c, q, t, dt, small, x > f.x ? 1 : -1);
}
// 아기 양을 바라보면 아주 작은 레이스 하트가 위에서 하나씩 내려온다. side: 서 있으면 양이 있는 쪽, 안고 있으면 0(아래)
function lace(c, q, t, dt, small, side) {
  if (!IMG.heart) return; const m = min(W, H), f = faces[0], o = q.lk ||= {n: 0, s: 0, at: 0, L: []}; let see = small ? t % 7000 > 1500 : isPhoto;
  if (!small && !isPhoto && f && f.pit != null) {
    const now = [f.yaw, f.iris, f.pit, f.open]; if (!o.b || o.n < .6) { o.b = o.b ? o.b.map((v, i) => v + (now[i] - v) * .2) : now; o.n += dt; }
    const [dy, di, dp, dn] = now.map((v, i) => v - o.b[i]), c1 = (v, k) => clamp(v / k, -.4, 1.2), sc = side ? c1(dy * side, .17) + c1(di * side, .11) + c1(dp, .075) + min(.5, c1(-dn, .13)) : c1(dp, .06) + min(.7, c1(-dn, .1)) + .3 * abs(c1(dy, .2)); o.s = clamp(o.s + (sc > .95 || side && f.yaw * side > .34 ? dt / .25 : -dt / .5), 0, 1); if (o.s > .6) o.until = t + 4500; see = t < (o.until || 0);
    // 평소 자세를 천천히 익힌다. 바라보는 동안에는 거의 멈춘다
    const k = min(1, dt / (o.s > .2 ? 30 : 4)); o.b = o.b.map((v, i) => v + (now[i] - v) * k);
  }
  if (see && (o.at -= dt) <= 0 && o.L.length < (small ? 12 : 70)) { o.at = rr(.07, .2) * (small ? 3 : 1); let x = 0, best = -1; for (let i = 0; i < 7; i++) { const n = rr(.02, .98) * W; let d = 1e9; for (const p of o.L) d = min(d, hypot(p.x - n, p.y + m * .03)); if (d > best) { best = d; x = n; } } const z = random(); o.L.push({x, y: -m * .04, s: m * (.017 + .036 * z * z * z) * (small ? 2.4 : 1), v: m * rr(.1, .17) * (.8 + .5 * z), p: random() * 7, w: rr(.8, 1.6), r: rr(-.5, .5)}); }
  c.save(); c.shadowColor = 'rgba(70,50,70,.32)'; for (const p of o.L) { p.y += p.v * dt; p.x += cos(t / 1000 * p.w + p.p) * m * .018 * dt; c.save(); c.globalAlpha = f ? clamp((hypot((p.x - f.x) / f.w, (p.y - f.y) / f.h) - p.s / f.w * .5 - .34) / .1, 0, 1) : 1; c.translate(p.x, p.y); c.rotate(p.r + sin(t / 1000 * p.w + p.p) * .35); c.scale(.78 + .22 * cos(t / 1000 * p.w * 1.3 + p.p), 1); c.shadowBlur = small ? 0 : p.s * .22; c.shadowOffsetY = p.s * .07; c.drawImage(IMG.heart, -p.s / 2, -p.s * 0.435, p.s, p.s * 0.869); c.restore(); } c.restore(); o.L = o.L.filter(p => p.y < H + m * .05);
}
// ---------- 회전목양: 날개 달린 양들이 나를 가운데 두고 돈다. 손가락으로 누르면 멈추고, 앞에 선 양이 올해의 복을 알려준다
const PEARL = (() => { const [c, x] = mk(48, 48), g = x.createRadialGradient(18, 16, 1, 24, 24, 21); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#fbf7f8'); g.addColorStop(.72, '#e2dbe6'); g.addColorStop(1, '#b3aabf'); x.fillStyle = g; x.beginPath(); x.arc(24, 24, 20, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.arc(17, 15, 4, 0, 7); x.fill(); return c; })();
const SHEEP = 6, STOP = 1.02;
function merrySpin(q, t, small) {
  if (q.mt === t) return; const dt = clamp((t - (q.mt || t - 16)) / 1000, .001, .1); q.mt = t; q.rot ??= .4; q.vel ??= .62; const m = min(W, H), st = q.stop, step1 = PI * 2 / SHEEP, touching = (h, k) => q.sheep?.some(o => o.z > -.15 && abs(h.l[8][0] - o.x) < o.s * k && h.l[8][1] > o.y - o.s * (.6 + k) && h.l[8][1] < o.y + o.s * (k - .4));
  if (!st) {
    q.vel += (.62 - q.vel) * min(1, dt * 2.5); q.rot += q.vel * dt; q.free = (q.free || 0) + dt; let hit = q.free > (small ? 2.2 : 7), byHand = false;
    if (!small && q.free > .2) { if (q.poke) hit = true; for (const h of hands) if (h.l && t - h.seen < 90) if (touching(h, .62)) hit = byHand = true; }
    if (hit) { const want = STOP, off = ((want + q.rot + .62 * .22) % step1 + step1) % step1, d = .62 * .22 + step1 - off; let w; do w = pick(B.items); while (w === q.word); q.word = w; q.stop = {t0: t, a: q.rot, d, T: .65, by: byHand ? 'hand' : q.poke ? 'tap' : 'auto', on: t}; if (!small) lucky = w; }
  } else {
    const k = min(1, (t - st.t0) / 1000 / st.T), v0 = .62 * st.T; q.rot = st.a + v0 * (k * k * k - 2 * k * k + k) + st.d * (3 * k * k - 2 * k * k * k); const held = (t - st.t0) / 1000 - st.T;
    // 손을 치우면(또는 화면에서 손가락을 떼면) 잠깐 보여 주고 다시 돈다
    if (st.by === 'hand' ? hands.some(h => h.l && t - h.seen < 200 && touching(h, 1)) : st.by === 'tap' && rub) st.on = t;
    if (small ? held > 2.4 : st.by === 'auto' ? held > 3 || q.poke : held > .8 && t - st.on > (st.by === 'tap' ? 1200 : 350)) { q.stop = null; q.vel = 0; q.free = 0; }
  }
  q.poke = false; const f = main(), cx0 = W < H * 1.1 ? clamp(f.x, W * .46, W * .53) : clamp(f.x, W * .4, W * .6); q.cx = q.cx == null ? cx0 : q.cx + (cx0 - q.cx) * min(1, dt * 3); const rx = min(W * (W < H ? .43 : .47), m * .64), ry = m * (small ? .085 : .1), cy0 = H * (small ? .74 : W < H ? .82 : .88), sh = q.stop ? clamp(((t - q.stop.t0) / 1000 - .3) / .3, 0, 1) : 0; q.show = (q.show || 0) + (sh - (q.show || 0)) * min(1, dt * 14);
  q.cy = cy0; q.rx = rx; q.ry = ry; q.sheep = Array.from({length: SHEEP}, (_, i) => { const an = i * step1 - q.rot, z = sin(an), near = abs(((an - STOP) % (PI * 2) + PI * 3) % (PI * 2) - PI) < .2, k = .56 + .44 * (z + 1) / 2, s = m * (small ? .3 : .27) * k * (1 + (near ? .2 * q.show : 0)); return {z, s, near, x: q.cx + cos(an) * rx, y: cy0 + z * ry + sin(q.rot * 3 + i * 2.1) * m * .012, turn: clamp(z * 2.6, -1, 1)}; }).sort((a, b) => a.z - b.z);
}
function merryRing(c, q, front) {
  const m = min(W, H), n = 64; for (let i = 0; i < n; i++) { const an = i / n * PI * 2 - q.rot, z = sin(an); if (z >= 0 !== front) continue; const s = m * (.011 + .009 * (z + 1) / 2) * (i % 4 ? 1 : 1.5); c.drawImage(PEARL, q.cx + cos(an) * q.rx * 1.02 - s / 2, q.cy + z * q.ry - s / 2 + m * .012, s, s); }
}
function merryLamb(c, o, small) {
  const s = o.s, d = abs(o.turn) < .34 ? (o.turn < 0 ? -.34 : .34) : o.turn; c.save();
  c.translate(o.x, o.y - s * .03); c.scale(d, 1); c.shadowColor = 'rgba(80,75,110,.32)'; c.shadowBlur = small ? 0 : s * .08; c.shadowOffsetY = s * .03; c.drawImage(IMG.lambkin, -s / 2, -s * 671 / 553, s, s * 700 / 553); c.restore();
}
function merryBack(c, q, t, small) {
  merrySpin(q, t, small); snow(c, t, small, false); merryRing(c, q, false); for (const o of q.sheep) if (o.z < 0) merryLamb(c, o, small);
}
function merryFront(c, q, t, small) {
  merrySpin(q, t, small); const m = min(W, H), done = hasMask; c.save(); c.globalCompositeOperation = 'soft-light'; c.fillStyle = 'rgba(255,248,252,.05)'; c.fillRect(0, 0, W, H); c.restore();
  if (!done) { merryRing(c, q, false); for (const o of q.sheep) if (o.z < 0) merryLamb(c, o, small); }
  if (!done) snow(c, t, small, false); merryRing(c, q, true); for (const o of q.sheep) if (o.z >= 0) merryLamb(c, o, small); snow(c, t, small, true);
  // 멈춘 양의 머리 위로 올해의 복이 작게 떠오른다
  const o = q.sheep.find(p => p.near); if (q.word && o && q.show > .02) {
    const k = q.show, z = m * (small ? .1 : .058); c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `300 ${z}px ${TF}`; const hw = c.measureText(q.word).width / 2; c.globalAlpha = k; c.shadowColor = 'rgba(30,30,45,.6)'; c.shadowBlur = small ? 0 : z * .3; c.fillStyle = '#fff'; c.fillText(q.word, clamp(o.x, hw + m * .03, W - hw - m * .03), o.y - o.s * 1.27 + (1 - k) * m * .03 + sin(t / 900) * m * .004); c.restore();
  }
}
// ---------- 2026 → 2027: 해가 뜨고, 6 과 7 이 두 손에서 번갈아 오르내린다
// 분수의 물방울이 플래시에 반짝이는 순간. 빛은 사진에서 그대로 따 왔다
const spark = (c, i, x, y, s) => { if (IMG.spark) c.drawImage(IMG.spark, i * 128, 0, 128, 128, x - s / 2, y - s / 2, s, s); };
const DUST = (() => { const [c, x] = mk(24, 24), g = x.createRadialGradient(12, 12, 0, 12, 12, 11); g.addColorStop(0, '#fff'); g.addColorStop(.3, 'rgba(255,250,252,.9)'); g.addColorStop(1, 'rgba(255,240,248,0)'); x.fillStyle = g; x.fillRect(0, 0, 24, 24); return c; })();
function mist(c, L, t, dt, fall) {
  c.save(); for (const o of L) { o.a += dt; if (o.a < 0) continue; const z = o.a / o.l; o.vy += fall * dt; o.vx *= 1 - .8 * dt; o.x += o.vx * dt; o.y += o.vy * dt; if (z >= 1) continue; const fade = min(1, z * 9) * Math.pow(1 - z, .7), tw = o.k < 0 ? .55 + .45 * sin(t / 60 + o.p) : Math.pow(.5 + .5 * sin(t / o.w + o.p), 2.2); c.globalAlpha = fade * (o.k < 0 ? tw : .35 + .65 * tw); if (o.k < 0) c.drawImage(DUST, o.x - o.s / 2, o.y - o.s / 2, o.s, o.s); else spark(c, o.k, o.x, o.y, o.s * (.72 + .28 * tw)); }
  c.restore(); return L.filter(o => o.a < o.l);
}
// 6과 7이 방향을 바꿀 때마다 숫자에서 물방울 빛이 솟았다가 흩어져 떨어진다
function puffs(c, q, P, t, dt, w, small) {
  const L = q.puff ||= [], add = (p, n, up) => { for (let i = 0; i < n && L.length < (small ? 40 : pace > 60 ? 110 : 260); i++) { const big = random() < .26, a = rr(-.7, .7), v = w * rr(1.3, 3.6) * up; L.push({x: p.x + rr(-.42, .42) * w, y: p.y + rr(-.5, .5) * w, vx: sin(a) * v * .8, vy: -cos(a) * v, s: big ? w * rr(.6, 2) * (small ? 1.3 : 1) : w * rr(.05, .13) * (small ? 1.8 : 1), k: big ? floor(random() * 8) : -1, p: random() * 7, w: rr(90, 190), a: -random() * .16, l: rr(.8, 1.9)}); } };
  P.forEach(p => { const v = (p.y - (p.py ?? p.y)) / dt; p.py = p.y; p.sv = (p.sv || 0) + (v - (p.sv || 0)) * min(1, dt * 12); const s = p.sv > w * .5 ? 1 : p.sv < -w * .5 ? -1 : 0; if (s && s !== p.dir) { if (p.dir) add(p, small ? 9 : 46, 1); p.dir = s; } p.run = (p.run || 0) + abs(p.sv) * dt; if (p.run > w * .12) { p.run = 0; add(p, small ? 1 : 3, .4); } });
  q.puff = mist(c, L, t, dt, w * 2.6);
}
function sixDraw(c, q, t, small) {
  const m = min(W, H), h = m * .15, fz = h / .72, w = fz * .62, by = H * (small ? .6 : .75), bob = Math.tanh(sin(t / 1000 * PI / .95) * 2.6), x0 = W / 2 - min(W * .425, m * .62), step1 = w * 1.0;
  // 해에서 오는 따뜻한 빛을 사람에게도 살짝
  c.save(); c.globalCompositeOperation = 'soft-light'; const g = c.createLinearGradient(0, 0, W, H * .5); g.addColorStop(0, 'rgba(255,240,244,.08)'); g.addColorStop(1, 'rgba(190,226,228,.03)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
  const P = q.six ||= [0, 1].map(i => ({x: i ? W / 2 + min(W * .33, m * .5) : x0 + step1 * 3.05, y: by, vx: 0, vy: 0, seen: -1e9, m: null})), home = [x0 + step1 * 3.05, W / 2 + min(W * .33, m * .5)], dt = clamp((t - (q.sixT || t - 16)) / 1000, .001, .25); q.sixT = t;
  const ease = k => 1 - Math.pow(1 - k, dt * 60), lim = y => clamp(y, h * .52, H - h * .52);
  // 방금 본 손만 쓰고, 한 손이 두 번 잡히면 하나로 친다
  let hs = small ? [] : hands.filter(o => o.l && t - o.seen < 1).sort((a, b) => a.mx - b.mx); if (hs.length > 1 && hypot(hs[0].mx - hs[1].mx, hs[0].y - hs[1].y) < hs[0].s * .9) hs = hs.slice(0, 1);
  const got = [null, null], cx0 = faces.length ? faces[0].x : W / 2; if (hs.length > 1) { got[0] = hs[0]; got[1] = hs[hs.length - 1]; }
  else if (hs.length) { const o = hs[0], near = P.map(p => t - p.seen < 700 ? abs(p.m[0] - o.mx) : 1e9), i = near[0] < 1e9 && near[1] < 1e9 ? +(near[1] < near[0]) : +(o.mx > cx0); got[i] = o; }
  got.forEach((o, i) => { if (!o) return; const p = P[i], g = max(.012, (t - p.seen) / 1000), n = [o.mx, o.top - h * .44]; if (p.m && g < .25) { p.vx += ((n[0] - p.m[0]) / g - p.vx) * .5; p.vy += ((n[1] - p.m[1]) / g - p.vy) * .5; } else p.vx = p.vy = 0; p.fresh = g > .4; p.m = n; p.seen = t; q.mid = q.mid == null ? n[1] : q.mid + (n[1] - q.mid) * .04; });
  P.forEach((p, i) => {
    const age = t - p.seen, o = P[1 - i]; let tx, ty, k;
    if (age < 110) { tx = p.m[0] + p.vx * (age / 1000 + .02); ty = p.m[1] + p.vy * (age / 1000 + .02); k = p.fresh ? .4 : .82; } // 손을 바로 따라간다
    else if (p.m && (age < 1500 || (age < 4000 && t - o.seen < 300))) { tx = p.m[0]; ty = t - o.seen < 300 ? 2 * q.mid - o.m[1] : H; k = .2; } // 화면 밖으로 나간 손은 반대 손과 엇갈려 움직인다고 본다
    else { tx = home[i]; ty = by + (i ? 1 : -1) * bob * H * .05; k = small ? 1 : .16; }
    p.x += (clamp(tx, w * .68, W - w * .68) - p.x) * ease(k); p.y += (lim(ty) - p.y) * ease(k);
  });
  puffs(c, q, P, t, dt, w, small);
  const put = (d, x, y, col, r = 0) => { c.save(); c.translate(x, y); c.rotate(r); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `200 ${fz}px ${TF}`; c.shadowColor = 'rgba(30,40,50,.36)'; c.shadowBlur = small ? 0 : fz * .13; c.fillStyle = col; c.fillText(d, 0, h / 2); c.restore(); };
  const lean = (P[0].y - P[1].y) / H * .3; ['2', '0', '2'].forEach((d, i) => put(d, x0 + step1 * i + w * .1, by, '#fff')); put('6', P[0].x, P[0].y, '#fff', lean); put('7', P[1].x, P[1].y, '#85ced1', lean);
  hopLamb(c, q, P, h, t, small);
}
// 아기 양이 6 과 7 의 머리 위를 폴짝폴짝 건너다닌다. 손이 움직이면 발밑의 숫자를 따라간다
function hopLamb(c, q, P, h, t, small) {
  if (!IMG.hopper) return; const m = min(W, H), s = m * (small ? .27 : .17), o = q.hop ||= {i: 0, k: 1, rest: 0, d: 1, T: .42, up: -1, beat: -1e9, t}, dt = clamp((t - o.t) / 1000, .001, .25), top = p => p.y - h * .5 + m * .004; o.t = t;
  // 두 숫자의 높낮이가 뒤바뀌는 순간이 박자. 올라간 쪽으로 바로 뛴다. 손이 가만히 있으면 혼자 천천히 논다
  const gap = P[1].y - P[0].y, up = gap > m * .035 ? 0 : gap < -m * .035 ? 1 : o.up, go = (i, T) => { o.from = 1 - i; o.i = i; o.k = 0; o.rest = 0; o.T = T; };
  if (up !== o.up) { if (o.up >= 0) { o.beat = t; if (o.k >= 1 ? o.i !== up : o.i !== up && o.k > .6) go(up, .36); } o.up = up; }
  if (o.k < 1) o.k = min(1, o.k + dt / o.T); else { o.rest += dt; if (t - o.beat < 1500 && !small) { if (o.i !== o.up && o.rest > .05) go(o.up, .36); } else if (o.rest > .55) go(1 - o.i, .5); }
  const A0 = P[1 - o.i], B0 = P[o.i], k = o.k, air = k < 1, dir = P[1].x >= P[0].x === (o.i === 1) ? 1 : -1, x = A0.x + (B0.x - A0.x) * k, ya = top(A0), yb = top(B0), f = faces[0];
  // 얼굴을 가리지 않게 머리 위로 넘어간다
  const over = f && (f.x - A0.x) * (f.x - B0.x) < 0 ? (ya + yb) / 2 - (f.ty - f.h * .3) : 0, arc = max(m * .12, over), y = ya + (yb - ya) * k - 4 * k * (1 - k) * arc;
  const want = air ? dir : -dir, sit = air ? 0 : o.rest < .12 ? sin(o.rest / .12 * PI) * .15 : 0; if (air || o.rest > .16) o.d += (want - o.d) * min(1, dt * 22);
  const d = abs(o.d) < .3 ? (o.d < 0 ? -.3 : .3) : o.d, st = air ? sin(k * PI) * .06 : 0; c.save(); c.translate(clamp(x, s * .54, W - s * .54), max(y, s * 1.02)); c.scale(d, 1); c.rotate(air ? -.34 * cos(k * PI) : 0); c.scale(1 + sit * .7 - st, 1 - sit + st); c.shadowColor = 'rgba(40,45,60,.34)'; c.shadowBlur = small ? 0 : m * .014; c.shadowOffsetY = m * .005; c.drawImage(IMG.hopper, -s / 2, -s * .985, s, s * IMG.hopper.height / IMG.hopper.width); c.restore();
}
// ---------- angel: 등 뒤 깃털 날개, 뛰노는 아기 양, 하얀 반짝이
const GLINT = (() => { const [c, x] = mk(96, 96); x.translate(48, 48); const g = x.createRadialGradient(0, 0, 0, 0, 0, 46); g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(.35, 'rgba(255,250,255,.18)'); g.addColorStop(1, 'rgba(255,250,255,0)'); x.fillStyle = g; x.fillRect(-48, -48, 96, 96); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 5 : 44; x[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } x.fill(); return c; })();
// 고르게 흩어진 자리 (황금비 수열)
const DOTS = Array.from({length: 64}, (_, i) => ({x: (i * .754877 + .13) % 1, y: (i * .569840 + .41) % 1, s: .014 + .03 * Math.pow((i * .381966) % 1, 2.2), p: i * 2.4, v: .7 + (i * .618) % 1 * .9}));
// 양쪽 아래에 한 마리씩, 발끝까지 화면 안에. 같은 박자로 천천히 떠 있다
function lambs(c, t, small, q) {
  const m = min(W, H); for (const [side, k] of [[-1, .34], [1, .27]]) { if (side > 0 && q?.hk > 0) continue; // 오른쪽 양은 품으로 뛰어간다
   
    const s = m * k * (small ? 1.1 : 1), h = s * 700 / 553, x = W / 2 + side * (W / 2 - s * .5 - m * (small ? -.02 : .012)), y = H * (small ? .8 : 1) - m * (side > 0 ? .05 : .03) - (sin(t / 1500) + 1) * m * .008; c.save(); c.translate(x, y);
    c.save(); c.scale(1, .17); const g = c.createRadialGradient(0, 0, 0, 0, 0, s * .62); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.6, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, s * .62, 0, 7); c.fill(); c.restore();
    c.scale(-side, 1); c.shadowColor = 'rgba(80,80,110,.3)'; c.shadowBlur = small ? 0 : m * .014; c.shadowOffsetY = m * .004; c.drawImage(IMG.lambkin, -s / 2, -h * 671 / 700, s, h); c.restore();
  }
}
// 아주 약한 눈: 작고 흐린 눈송이가 천천히. 절반은 사람 뒤, 절반은 앞에서 내린다
function snow(c, t, small, front) {
  const m = min(W, H), f = faces[0], T = t / 1000; c.save(); for (let i = front ? 1 : 0; i < (small ? 24 : 52); i += 2) {
    const d = DOTS[i], z = d.s / .044, y = ((d.y + T * (.026 + .034 * z) * d.v) % 1.08 - .04) * H, x = (((d.x + sin(T * .35 * d.v + d.p) * .018 + T * .003) % 1) + 1) % 1 * W, s = m * (.007 + .013 * z) * (small ? 2.2 : 1);
    c.globalAlpha = (.42 + .34 * z) * (front && f && hypot((x - f.x) / f.w, (y - f.y) / f.h) < .56 ? .25 : 1); c.drawImage(DUST, x - s / 2, y - s / 2, s, s);
  } c.restore();
}
function angelBack(c, t, small) {
  snow(c, t, small, false);
  const m = min(W, H); for (const f of faces.length ? faces : [main()]) {
    const w = clamp(f.w * 5.5, m * 1.15, W * 1.5) * A.size, lift = W < H ? .4 : .2, k = w / 1472, x = f.x - sin(f.roll) * f.h * .8 + A.x * W * .5, y = f.y + f.h * .58 - A.y * H * .5, flap = sin(t / 1100) * .035;
    const g = c.createRadialGradient(x, y - f.h * .5, 0, x, y - f.h * .5, w * .55); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // 가운데(746, 450)를 축으로 두 쪽이 숨 쉬듯 움직인다
    for (const s of [-1, 1]) { c.save(); c.translate(x, y); c.rotate(f.roll * .35 - s * (lift + flap)); c.scale(k * 1.12, k * (1 + flap * .6)); c.shadowColor = 'rgba(80,80,110,.42)'; c.shadowBlur = small ? 0 : m * .02; c.shadowOffsetY = m * .006; s < 0 ? c.drawImage(IMG.wing, 0, 0, 754, 760, -746, -450, 754, 760) : c.drawImage(IMG.wing, 738, 0, 734, 760, -8, -450, 734, 760); c.restore(); }
  }
}
function angelFront(c, q, t, small) {
  if (!hasMask) snow(c, t, small, false); lambs(c, t, small, q); dreamy(c, t, small); snow(c, t, small, true);
}
// 뽀얀 빛과 흩어진 반짝임. angel 과 last candle 이 같이 쓴다
function dreamy(c, t, small) {
  const m = min(W, H), f = faces[0]; c.save(); c.globalCompositeOperation = 'soft-light'; c.fillStyle = 'rgba(255,250,255,.05)'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
  DOTS.forEach((d, i) => { if (i % 6) return; const x = d.x * W, y = d.y * H, al = Math.pow(max(0, sin(t / 620 * d.v + d.p)), 1.4); if (al < .03 || f && hypot((x - f.x) / f.w, (y - f.y) / f.h) < .56) return; const s = m * d.s * (small ? 5 : 3.4) * (.75 + .25 * al); c.globalAlpha = al * .8; spark(c, i % 8, x, y, s); }); c.restore();
}
function step(q, dt, t, small) {
  const e = q.e, f = main(); q.t += dt; if (e.pink) pinkStep(q, t, small); if (e.save) saveStep(q, t, small);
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
  for (const s of q.fx) { s.vy += 1400 * (s.g || 1) * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt; } q.fx = q.fx.filter(s => s.t > 0);
  if (e.pile && q.fill < 1.12) {
    q.pile ||= mk(round(W * PQ), round(H * PQ)); const pl = q.pile[1], from = q.fill; q.fill += dt / 3.5; const n = round((q.fill - from) * 620); pl.setTransform(PQ, 0, 0, PQ, 0, 0);
    for (let i = 0; i < n; i++) { const s = rr(.2, .29) * max(W, H) * A.size; sprite(pl, e.pile, floor(random() * SHEETS[e.pile][0]), rr(-.05, 1.05) * W, H * (1.05 - q.fill) + rr(-.02, .2) * H, s, rr(0, 6.28)); }
    pl.globalCompositeOperation = 'source-atop'; pl.fillStyle = `rgba(20,10,20,${.35 * dt})`; pl.fillRect(0, 0, W, H); pl.globalCompositeOperation = 'source-over';
  }
}

// ---------- 그리기
function grab() {
  const sw = src.videoWidth || src.width, sh = src.videoHeight || src.height; if (!sw) return false;
  const k = max(W / sw, H / sh) * max(1, A.zoom), w = sw * k, h = sh * k; bx.save(); if (!isPhoto) { bx.translate(W, 0); bx.scale(-1, 1); } bx.drawImage(src, (W - w) / 2, (H - h) * .42, w, h); bx.restore(); return true;
}
// 살짝 보정: 얼굴형은 건드리지 않고 피부 결, 그늘, 혈색만 다듬는다. 세기는 A.beauty (0~1)
const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109], LIPS = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146], BROWS = [[70, 63, 105, 66, 107, 55, 65, 52, 53, 46], [300, 293, 334, 296, 336, 285, 295, 282, 283, 276]];
const [b1, b1x] = mk(10, 10), [b2, b2x] = mk(10, 10), [sk, skx] = mk(10, 10), [fm, fmx] = mk(10, 10);
// 피부결: 색이 비슷한 이웃끼리만 섞어서 눈썹, 머리카락, 윤곽은 그대로 두고 잡티와 노이즈만 고르게 한다
const smooth = (() => {
  const cv2 = document.createElement('canvas'), gl = cv2.getContext('webgl', {alpha: true, premultipliedAlpha: true, antialias: false}); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, prog = f => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 u;void main(){u=a*.5+.5;gl_Position=vec4(a,0.,1.);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision highp float;varying vec2 u;uniform sampler2D s,m,o;uniform vec2 r;uniform float k,v;' + f)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return gl.getProgramParameter(p, gl.LINK_STATUS) ? {p, l: n => gl.getUniformLocation(p, n)} : null; };
  const blur = prog('void main(){float h=texture2D(m,u).a;vec3 c=texture2D(s,u).rgb;if(h<.01){gl_FragColor=vec4(c,1.);return;}vec3 t=c;float w=1.;for(int i=1;i<33;i++){float f=float(i),q=sqrt(f/32.),a=f*2.39996;vec3 n=texture2D(s,u+vec2(cos(a),sin(a))*r*q).rgb;vec3 d=n-c;float g=exp(-dot(d,d)/(k*k))*(1.15-q);t+=n*g;w+=g;}gl_FragColor=vec4(t/w,1.);}');
  // 마지막에 콧볼을 살짝 모으고(n: 가운데 x, y, 콧볼 폭, 기울기) 피부를 맑게 밝힌다
  const fin = prog('uniform vec4 n0,n1;uniform vec2 z;float t;vec2 nose(vec2 q,vec4 n){if(n.z<1.)return q;vec2 d=q-n.xy;float c=cos(n.w),e=sin(n.w);vec2 l=vec2(d.x*c+d.y*e,-d.x*e+d.y*c);float g=1.-smoothstep(.12,1.,length(l/vec2(n.z*1.15,n.z*.78)));t=max(t,g);l.x*=1.+.3*v*g;return n.xy+vec2(l.x*c-l.y*e,l.x*e+l.y*c);}void main(){t=0.;vec2 q=vec2(u.x,1.-u.y)*z;q=nose(nose(q,n0),n1);vec2 w=vec2(q.x/z.x,1.-q.y/z.y);float h=texture2D(m,u).a;vec3 b=texture2D(o,w).rgb,c=mix(texture2D(s,w).rgb,b,.14);float y=dot(c,vec3(.3,.59,.11));float e=smoothstep(.16,.4,y)*smoothstep(-.03,.05,c.r-c.b);c=mix(c,vec3(y),.13*v*e);c+=v*e*.34*c*(1.-c)*vec3(1.03,1.,1.03);c=mix(b,c,min(1.,v*1.15));float a=max(smoothstep(0.,.85,h),smoothstep(0.,.12,t));gl_FragColor=vec4(c*a,a);}');
  if (!blur || !fin) return null; gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; };
  const src0 = tex(), mask = tex(), F = [0, 1].map(() => ({t: tex(), f: gl.createFramebuffer()})); let cw = 0, ch = 0;
  const bind = (n, t) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); };
  return (from, m, fw, v, ns) => {
    if (gl.isContextLost()) return null; const w = round(W * .62), h = round(H * .62); if (cw !== w || ch !== h) { cw = w; ch = h; cv2.width = W; cv2.height = H; for (const x of F) { gl.bindTexture(gl.TEXTURE_2D, x.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, x.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x.t, 0); } }
    gl.viewport(0, 0, w, h); bind(1, mask); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m); bind(0, src0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from);
    gl.useProgram(blur.p); gl.uniform1i(blur.l('s'), 0); gl.uniform1i(blur.l('m'), 1); let read = src0;
    [[.028, .17], [.062, .1], [.03, .1]].forEach(([rad, k], i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, F[i % 2].f); bind(0, read); gl.uniform2f(blur.l('r'), fw * rad * (.6 + .6 * v) / W, fw * rad * (.6 + .6 * v) / H); gl.uniform1f(blur.l('k'), k); gl.drawArrays(gl.TRIANGLES, 0, 3); read = F[i % 2].t; });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(fin.p); bind(0, read); bind(2, src0); gl.uniform1i(fin.l('s'), 0); gl.uniform1i(fin.l('m'), 1); gl.uniform1i(fin.l('o'), 2); gl.uniform1f(fin.l('v'), v); gl.uniform2f(fin.l('z'), W, H); for (const i of [0, 1]) gl.uniform4f(fin.l('n' + i), ...(ns[i] || [0, 0, 0, 0])); gl.viewport(0, 0, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3); return cv2;
  };
})();
// 플래시: 얼굴 가까이는 환하게, 멀어질수록 어둡게 떨어지는 빛
// 번개는 켜 두기만 하고, 빛은 찍는 순간에만 터진다. 세기를 조절하는 동안에는 잠깐 미리 보여 준다
let flashOn = false, firing = false, peekT = 0;
function flashLook(c) {
  const f = main(), g = A.flash, m = max(f.w, min(W, H) * .16), far = hypot(W, H), fx = f.x, fy = f.y; c.save();
  let q = c.createRadialGradient(fx, fy + m * .3, m * .9, fx, fy + m * .3, far * .78); q.addColorStop(0, 'rgba(20,20,34,0)'); q.addColorStop(.45, `rgba(20,20,34,${.42 * g})`); q.addColorStop(1, `rgba(12,12,24,${.85 * g})`); c.fillStyle = q; c.fillRect(0, 0, W, H);
  q = c.createRadialGradient(fx, fy, 0, fx, fy, m * 2.4); q.addColorStop(0, `rgba(255,252,246,${.62 * g})`); q.addColorStop(.5, `rgba(255,252,246,${.4 * g})`); q.addColorStop(1, 'rgba(255,252,246,0)'); c.globalCompositeOperation = 'soft-light'; c.fillStyle = q; c.fillRect(0, 0, W, H);
  q = c.createRadialGradient(fx, fy, 0, fx, fy, m * 1.9); q.addColorStop(0, `rgba(255,250,244,${.26 * g})`); q.addColorStop(1, 'rgba(255,250,244,0)'); c.globalCompositeOperation = 'screen'; c.fillStyle = q; c.fillRect(0, 0, W, H); c.restore();
}
function beautify() {
  const v = A.beauty; if (!v || !faces.length) return; const mw = round(W / 8), mh = round(H / 8); if (fm.width !== mw || fm.height !== mh) { fm.width = mw; fm.height = mh; sk.width = mw; sk.height = mh; }
  // 이마는 머리선까지 넓힌다
  const brow = f => f.geo[0].map(p => { const u = -((p[0] - f.x) * -sin(f.roll) + (p[1] - f.y) * cos(f.roll)) / (f.h * .5), k = clamp(u - .2, 0, 1) * f.h * .2; return [p[0] + sin(f.roll) * k, p[1] - cos(f.roll) * k]; });
  // 얼굴 마스크. 가장자리를 넓게 흐려서 경계가 안 보이게 한다. 눈과 입술은 뺀다
  const path = (x, l, k) => { const cx0 = l.reduce((s, p) => s + p[0], 0) / l.length, cy0 = l.reduce((s, p) => s + p[1], 0) / l.length; x.beginPath(); l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](cx0 + (p[0] - cx0) * k, cy0 + (p[1] - cy0) * k)); x.closePath(); };
  fmx.setTransform(1, 0, 0, 1, 0, 0); fmx.clearRect(0, 0, mw, mh); fmx.setTransform(1 / 8, 0, 0, 1 / 8, 0, 0); fmx.fillStyle = '#fff'; for (const f of faces) for (let i = 0; i < 9; i++) { fmx.globalAlpha = .24; path(fmx, brow(f), 1.05 - i * .024); fmx.fill(); }
  fmx.globalCompositeOperation = 'destination-out'; for (const f of faces) for (let i = 0; i < 4; i++) { fmx.globalAlpha = .45; path(fmx, f.geo[1], 1.12 - i * .05); fmx.fill(); for (const e of f.eyes) { path(fmx, [...e.up, ...e.lo.slice().reverse()], 1.45 - i * .12); fmx.fill(); } } fmx.globalCompositeOperation = 'source-over'; fmx.globalAlpha = 1;
  bx.save(); bx.imageSmoothingQuality = 'high'; const out = smooth?.(base, fm, max(...faces.map(f => f.w)), v, faces.map(f => { const [p, q] = [f.geo[8], f.geo[9]]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, hypot(q[0] - p[0], q[1] - p[1]), Math.atan2(q[1] - p[1], q[0] - p[0])]; })); if (out) bx.drawImage(out, 0, 0, W, H);
  const glow = (p, rx, ry, col, al) => { const g = bx.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [s, k] of [[0, 1], [.3, .8], [.6, .34], [.85, .06], [1, 0]]) g.addColorStop(s, `rgba(${col},${al * v * k})`); bx.save(); bx.globalCompositeOperation = 'soft-light'; bx.translate(...p); bx.scale(rx, ry); bx.fillStyle = g; bx.beginPath(); bx.arc(0, 0, 1, 0, 7); bx.fill(); bx.restore(); };
  for (const f of faces) {
    const g = f.geo, w = f.w, S0 = '92,52,56', L0 = '255,250,246', T = (i, k = 0) => [g[i][0] + (f.x - g[i][0]) * k, g[i][1]];
    for (const i of [10, 11]) glow(T(i, .1), w * .13, w * .26, S0, .3); for (const i of [12, 13]) glow(T(i, .14), w * .2, w * .15, S0, .28); // 옆얼굴과 턱선 음영
    for (const i of [18, 19]) glow(g[i], w * .035, w * .1, S0, .26); // 콧대 옆
    glow(g[14], w * .05, w * .15, L0, .4); glow(g[17], w * .045, w * .12, L0, .34); glow(g[15], w * .26, w * .2, L0, .13); glow(g[16], w * .11, w * .06, L0, .28); for (const i of [6, 7]) glow(g[i], w * .15, w * .09, L0, .24); // 콧대, 이마, 턱, 눈 밑 하이라이트
    for (const i of [4, 5]) { glow(g[i], w * .26, w * .18, '255,120,134', .2); glow(g[i], w * .15, w * .1, '255,126,140', .08); } // 볼
    bx.globalCompositeOperation = 'soft-light'; bx.fillStyle = '#e06c50'; for (const [k, o] of [[1.03, .055], [.96, .065], [.8, .08]]) { bx.globalAlpha = o * v; path(bx, g[1], k); bx.fill(); } // 입술: 안쪽이 더 붉게
  }
  bx.restore();
}
function cutPerson() { px.globalCompositeOperation = 'copy'; px.drawImage(base, 0, 0); px.globalCompositeOperation = 'destination-in'; px.imageSmoothingQuality = 'high'; ms.globalCompositeOperation = 'copy'; ms.imageSmoothingQuality = 'high'; ms.drawImage(mc, 0, 0, 144, 144); px.drawImage(mc2, 0, 0, W, H); px.globalCompositeOperation = 'source-over'; }
function blueprint() {
  const w = bp.width, h = bp.height; bpx.drawImage(base, 0, 0, w, h); const im = bpx.getImageData(0, 0, w, h), d = im.data, g = new Float32Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, a = min(x + 1, w - 1), b = max(x - 1, 0), n = min(y + 1, h - 1) * w, m = max(y - 1, 0) * w, e = hypot(g[y * w + a] - g[y * w + b], g[n + x] - g[m + x]), v = clamp((e - 9) / 42, 0, 1) * .95 + g[i] / 255 * .22; d[i * 4] = 24 + 231 * v; d[i * 4 + 1] = 70 + 185 * v; d[i * 4 + 2] = 178 + 77 * v; }
  bpx.putImageData(im, 0, 0);
}
function pill(c, txt, x, y, s) { c.font = `400 ${s}px ${DF}`; const w = c.measureText(txt).width + s * 1.3; x = clamp(x, w / 2 + 8, W - w / 2 - 8); y = clamp(y, s, H - s); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x - w / 2, y - s * .85, w, s * 1.7, s); c.fill(); c.fillStyle = B.bg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y + s * .04); }
const shade = (c, b, y) => { c.shadowColor = b ? 'rgba(0,0,0,.35)' : 'transparent'; c.shadowBlur = b; c.shadowOffsetY = y; };
function draw(c, q, t, small) {
  const e = q.e, k = c.canvas.width / W, sh = !small, ox = A.x * W * .5, oy = -A.y * H * .5; c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingQuality = small ? 'low' : 'medium';
  if (e.blue) return drawBlue(c, t); c.drawImage(base, 0, 0);
  const orb = e.orbit && faces.length ? faces.flatMap(f => [0, 1, 2, 3, 4].map(i => { const a = t / 900 + i * PI * .4, z = sin(a); return {i, z, x: f.x + ox + cos(a) * f.w * 1.3, y: f.ty - f.h * .16 + oy + z * f.h * .15, s: f.w * e.orbitK * A.size * (1 + z * .22)}; })).sort((a, b) => a.z - b.z) : [];
  if (hasMask && (e.pile || e.crown || e.say || e.night || e.arms || e.master || e.tape || e.angel || e.merry || orb.length)) {
    if (e.merry) merryBack(c, q, t, small);
    if (e.angel) angelBack(c, t, small); if (e.tape) divaBack(c, t, small); if (e.night) nightBack(c, t); if (e.arms) armsDraw(c, q, t, small, false);
    if (e.say) wall(c, e.say, q, t); if (e.master) WALL.length ? gallery(c, t, small) : hall(c, t);
    if (e.pile && q.pile) c.drawImage(q.pile[0], 0, 0, W, H);
    if (e.crown) for (const f of faces) for (const i of [-5, 5, -4, 4, -3, 3, -2, 2, -1, 1, 0]) { const a = i * .33 + f.roll + sin(t / 500 + i) * .03, R = f.w * 1.12; c.save(); c.translate(f.x + ox + sin(a) * R, f.y + oy - cos(a) * R * 1.05); c.rotate(a - PI / 2); shade(c, sh ? 8 : 0, 3); sprite(c, e.crown, i % 3 ? 0 : 4, 0, 0, f.w * 1.5 * A.size); c.restore(); }
    for (const o of orb) if (o.z < 0) sprite(c, e.orbit, o.i, o.x, o.y, o.s);
    if (e.say || e.master) pose(q, e); c.save(); if (q.k) c.setTransform(k * q.k, 0, 0, k * q.k, k * q.dx, k * q.dy); c.drawImage(person, 0, 0);
  } else c.save();
  if (e.night) { sleepy(c, q, t, small); nightFront(c, t, small); }
  for (const p of q.parts) if (p.st) { const pop = p.a < .22 ? 1 + .28 * sin(p.a / .22 * PI) : 1; shade(c, sh && p.k !== 'foam' ? 7 : 0, 4); sprite(c, p.k, p.i, p.x, p.y, p.s * pop, p.r); } shade(c, 0, 0);
  if (e.hat && IMG[e.hat]) for (const f of faces) {
    const h = HATS[e.hat];
    // 양 귀 머리띠: 그림 352 x 250, 띠 안쪽은 가운데 176, 위 57, 폭 131. 머리카락 꼭대기를 찾아 걸친다
    if (h.wrap) {
      if (!f.hw) continue; const k = f.hw * 1.03 / 134 * A.size, up = crown(f); c.save(); c.translate(f.tx + ox, f.ty + oy); c.rotate(f.hr); c.translate(clamp(f.yaw, -.7, .7) * -f.w * .1, -up);
      c.transform(1 - abs(clamp(f.yaw, -.7, .7)) * .12, 0, 0, 1, 0, 0); if (sh) { c.shadowColor = 'rgba(30,20,20,.42)'; c.shadowBlur = f.w * .055; c.shadowOffsetY = f.w * .03; }
      c.drawImage(IMG[e.hat], -176 * k, -37 * k, 352 * k, 250 * k); c.restore(); shade(c, 0, 0); continue; }
    // 양 보닛: 얼굴이 들어가는 구멍은 그림의 (256..656, 233..629). 이마에 레이스, 턱 밑에 리본이 온다
    if (h.hood) { if (!f.h) continue; const yw = clamp(f.yaw, -.7, .7), k = f.w * 1.24 * A.size / 400, dy = f.h * .985; lining(c, f, k, dy, ox, oy, yw, small); c.save(); c.translate(f.tx + ox, f.ty + oy); c.rotate(f.roll); c.transform(1 - abs(yw) * .1, 0, 0, 1, yw * f.w * .1, 0); if (sh) { c.shadowColor = 'rgba(60,35,30,.5)'; c.shadowBlur = f.w * .07; c.shadowOffsetY = f.w * .025; }
      c.drawImage(IMG[e.hat], -456 * k, dy - 617 * k, 882 * k, 1040 * k); c.restore(); shade(c, 0, 0); continue; }
    if (h.photo) { if (!f.hw) continue; const s = f.hw * h.photo * A.size * 800 / 762, yw = clamp(f.yaw, -.7, .7); c.save(); c.translate(f.hx + ox, f.hy + oy); c.rotate(f.hr); c.translate(0, hatY(f)); c.save(); c.globalCompositeOperation = 'multiply'; c.translate(0, f.h * .025); c.scale(f.hw * .47, f.h * .09); { const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(70,25,35,.62)'); g.addColorStop(.55, 'rgba(70,25,35,.28)'); g.addColorStop(1, 'rgba(70,25,35,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); } c.restore(); c.transform(1 - abs(yw) * .16, yw * .07, 0, 1, 0, 0); shade(c, sh ? 12 : 0, 7); c.drawImage(IMG[e.hat], -s / 2, -s * .6825, s, s); c.restore(); shade(c, 0, 0); continue; } const z = SHEETS[e.hat][1], unit = f.w * h.k * 1.12 * A.size, s = unit * h.ext * 2, [ax, ay] = cell(e.hat, clamp(4 + round(f.yaw / .2), 0, 8));
    c.save(); c.translate(f.tx + ox, f.ty + oy); c.rotate(f.roll); c.drawImage(IMG[e.hat], ax, ay, z, z, -s / 2, -s / 2 - h.off * unit + f.h * (h.low || .02), s, s); c.restore();
  }
  c.restore(); if (e.master && hasMask) podium(c, q, t, small);
  for (const p of q.parts) if (!p.st) sprite(c, p.k, p.i, p.x, p.y, p.s, p.r);
  for (const o of orb) if (o.z >= 0) { shade(c, sh ? 10 : 0, 5); sprite(c, e.orbit, o.i, o.x, o.y, o.s); } shade(c, 0, 0);
  if (e.arms) armsDraw(c, q, t, small, true);
  if (e.redo) redoDraw(c, q, t, small);
  if (e.tape) divaFront(c, t, small);
  if (e.pink) pinkDraw(c, q, t, small); if (e.save) saveDraw(c, q, t, small);
  if (e.me) meDraw(c, q, t, small);
  if (e.year) yearDraw(c, small);
  if (e.six) sixDraw(c, q, t, small);
  if (e.angel) angelFront(c, q, t, small);
  if (e.candle) candleDraw(c, q, t, small);
  if (e.plume) plumes(c, q, t, small);
  if (e.merry) merryFront(c, q, t, small);
  if (e.hug) hugDraw(c, q, t, small); if (e.pet) petDraw(c, q, t, small);
  for (const s of q.fx) { c.globalAlpha = clamp(s.t * 2, 0, 1); c.fillStyle = s.c; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill(); } c.globalAlpha = 1;
  if (!small) grain(c, t); if (!small && !e.save && !(mode === 'four' && key !== 'arch')) mark(c, e);
}
// 흰 배경에 예능 자막처럼 딱 세 번
function wall(c, word, q, t) {
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); const T = t % 5200, p = H > W;
  [[p ? .27 : .2, p ? .13 : .2, -.13, '#ffd400', .3], [p ? .74 : .8, p ? .2 : .24, .11, '#ff3b30', .3], [p ? .5 : .5, p ? .08 : .1, 0, '#1f7bff', .3]].forEach(([x, y, r, col], i) => {
    if (p) [x, y] = [[.185, .155], [.815, .155], [.5, .1]][i]; const a = (T - 250 - i * 420) / 1000; if (a < 0) return; const k = a < .55 ? 1 - Math.pow(2, -9 * a) * cos(a * 17) : 1 + .025 * sin(t / 130 + i * 2), s = (i === 2 ? (p ? .165 : .15) : p ? .155 : .17) * W;
    c.save(); c.translate(x * W, y * H); c.rotate(r + (i === 2 ? 0 : sin(t / 210 + i) * .02)); c.scale(k, k * (p ? 1.45 : 1)); c.font = `900 ${s}px ${DF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.strokeStyle = '#17171a'; for (let d = 9; d > 0; d--) { c.lineWidth = s * .2; c.strokeText(word, d * s * .008, d * s * .013); } c.lineWidth = s * .17; c.strokeText(word, 0, 0); c.strokeStyle = '#fff'; c.lineWidth = s * .07; c.strokeText(word, 0, 0);
    const g = c.createLinearGradient(0, -s * .5, 0, s * .5); g.addColorStop(0, '#fff'); g.addColorStop(.28, col); g.addColorStop(1, col); c.fillStyle = g; c.fillText(word, 0, 0);
    if (a < .5) { c.strokeStyle = col; c.lineWidth = s * .05; c.lineCap = 'round'; for (let n = 0; n < 12; n++) { const v = n * PI / 6; c.beginPath(); c.moveTo(cos(v) * s * (1.05 + a), sin(v) * s * (.75 + a)); c.lineTo(cos(v) * s * (1.25 + a), sin(v) * s * (.95 + a)); c.stroke(); } c.lineCap = 'butt'; }
    c.restore();
  });
}
// 시상식. 유라 스케치: 위에 현수막, 양옆 트로피, 옆자리 거장은 바꿀 수 있다
// [이름, [[크리틱, 빨간 펜 메모], ...]]  새 크리틱은 한 줄씩 더하면 됩니다. 실제 인물이 아니라 건축 성향으로 만든 캐릭터입니다
const MASTERS = [
  ['모듈 거장', [['기둥 간격이 왜 다 달라?', '간격 다시'], ['1층은 왜 꽉 막았어?', '띄워!'], ['창이 가로로 더 길어야지', '더 길게'], ['장식 빼. 전부 다', '빼기']]],
  ['곡선 거장', [['왜 다 네모야? 지루해', '지루함'], ['이 모서리, 꼭 필요해?', '굴려!'], ['건물이 하나도 안 움직이네', '흐름 없음'], ['겁내지 말고 더 휘어 봐', '더 과감히']]],
  ['콘크리트 거장', [['빛은 어디로 들어와?', '빛이 없다'], ['재료가 너무 많아. 하나만 써', '하나만'], ['벽이 말을 안 하잖아', '침묵 부족'], ['비우는 것도 설계야', '비워']]],
  ['땅과 나무 거장', [['이 땅이랑 무슨 상관이야?', '대지 다시'], ['건물이 땅에서 붕 떴네', '낮게'], ['지붕이 더 길게 나와야지', '처마 더'], ['저 나무는 왜 베었어?', '나무 살려']]],
  ['다이어그램 거장', [['그래서 한 줄로 뭔데?', '컨셉?'], ['그림 한 장으로 설명해 봐', '도식 없음'], ['재밌는데 왜 재미없게 그려?', '노잼'], ['옥상은 그냥 놀릴 거야?', '옥상 활용']]]
]; let who = 0;
// 배경 액자. 고른 사진은 이 기기에만 남고 어디에도 올라가지 않는다
let WALL = []; const wallKey = 'yura-wall';
function toFrame(im) { const [c, x] = mk(300, 380), iw = im.naturalWidth, ih = im.naturalHeight, k = max(300 / iw, 380 / ih); x.drawImage(im, (300 - iw * k) / 2, (380 - ih * k) * .3, iw * k, ih * k); x.globalCompositeOperation = 'saturation'; x.fillStyle = '#808080'; x.fillRect(0, 0, 300, 380); return c; }
async function loadWall(srcs) { const out = []; for (const s of srcs.slice(0, 6)) try { const im = new Image(); im.src = s; await im.decode(); out.push(toFrame(im)); } catch (e) { console.warn(e); } return out; }
try { const s = JSON.parse(localStorage.getItem(wallKey) || '[]'); if (s.length) loadWall(s).then(w => { WALL = w; wallBtn(); }); } catch (e) {}
function wallBtn() { const on = !gridOn && B?.fx[cur]?.master; $('pics').hidden = !on; $('nopics').hidden = !on || !WALL.length; $('pt2').textContent = WALL.length ? '사진 바꾸기' : '액자 사진 넣기'; }
function gallery(c, t, small) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#26493f'); g.addColorStop(1, '#16302a'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 2; for (let x = 0; x < W; x += W / 18) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  const p = H > W, n = WALL.length, fw = p ? W * .25 : W * .145, fh = fw * 380 / 300, P = p ? [[.18, .27], [.82, .27], [.14, .55], [.86, .55], [.5, .245], [.5, .5]] : [[.5, .29], [.29, .32], [.71, .32], [.1, .38], [.9, .38], [.1, .75]];
  for (let i = 0; i < n; i++) {
    const [px0, py0] = P[i], x = px0 * W, y = py0 * H, b = fw * .085; c.save(); c.translate(x, y); c.rotate([-.02, .018, .015, -.016, .012, 0][i]);
    const l = c.createRadialGradient(0, -fh * .35, 0, 0, 0, fh); l.addColorStop(0, 'rgba(255,235,185,.4)'); l.addColorStop(1, 'rgba(255,235,185,0)'); c.fillStyle = l; c.fillRect(-fh, -fh, fh * 2, fh * 2);
    shade(c, small ? 0 : 16, 8); c.fillStyle = '#b8862f'; c.fillRect(-fw / 2 - b, -fh / 2 - b, fw + b * 2, fh + b * 2); shade(c, 0, 0); c.fillStyle = '#ecc873'; c.fillRect(-fw / 2 - b * .72, -fh / 2 - b * .72, fw + b * 1.44, fh + b * 1.44); c.fillStyle = '#8d6220'; c.fillRect(-fw / 2 - b * .22, -fh / 2 - b * .22, fw + b * .44, fh + b * .44); c.drawImage(WALL[i], -fw / 2, -fh / 2, fw, fh); c.restore();
  }
}
function hall(c, t) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8e1f2f'); g.addColorStop(1, '#5a101d'); c.fillStyle = g; c.fillRect(0, 0, W, H); const n = 14, w = W / n;
  for (let i = 0; i < n; i++) { const f = c.createLinearGradient(i * w, 0, (i + 1) * w, 0); f.addColorStop(0, 'rgba(30,0,8,.5)'); f.addColorStop(.45, 'rgba(255,120,120,.2)'); f.addColorStop(1, 'rgba(30,0,8,.42)'); c.fillStyle = f; c.fillRect(i * w, 0, w + 1, H); }
  for (const s of [-1, 1]) { const x = W / 2 + s * W * .42, a = sin(t / 1500 + s) * W * .1, l = c.createLinearGradient(x, 0, x, H); l.addColorStop(0, 'rgba(255,240,200,.42)'); l.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = l; c.beginPath(); c.moveTo(x - 12, 0); c.lineTo(x + 12, 0); c.lineTo(W / 2 + a + W * .4, H); c.lineTo(W / 2 + a - W * .4, H); c.fill(); }
}
function critic(c, q, t, i, x, y, u, top) {
  const L = MASTERS[i][1], T = (t - q.at - 420) / 3400, n = (floor(T) - floor(T / 4)) % L.length, a = (T % 1) * 3.4, [say, memo] = L[n], f = main(), k = q.k || 1, fx = (q.dx || 0) + f.x * k, fy = (q.dy || 0) + f.y * k, fw = f.w * k, fh = f.h * k, red = '#e3271b';
  // 말풍선
  const z = H * .031, pop = a < .35 ? 1 - Math.pow(2, -9 * a / .35) * cos(a * 26) : 1; c.font = `800 ${z}px ${DF}`; const w = c.measureText(say).width + z * 1.5, bx0 = clamp(x, w / 2 + z * .4, W - w / 2 - z * .4), by0 = max(top + z * 1.5, y - u * 2.7), shake = a < .5 ? sin(t / 16) * z * .12 : 0;
  c.save(); c.translate(bx0 + shake, by0); c.scale(pop, pop); shade(c, 12, 5); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-w / 2, -z, w, z * 2, z * .7); const tx = clamp(x - bx0, -w / 2 + z * 1.3, w / 2 - z * 1.3); c.moveTo(tx - z * .5, z * .9); c.lineTo(tx, z * 1.9); c.lineTo(tx + z * .5, z * .9); c.fill(); shade(c, 0, 0); txt(c, say, 0, z * .04, z, '#1d1d1f', 'center', 800); c.restore();
  // 화난 표시
  if (a < 1.6) { c.save(); c.translate(x + u * .78, y - u * 1.05); c.scale(1 + .12 * sin(t / 60), 1 + .12 * sin(t / 60)); c.strokeStyle = red; c.lineWidth = u * .085; c.lineCap = 'round'; for (let j = 0; j < 4; j++) { c.rotate(PI / 2); c.beginPath(); c.arc(u * .24, u * .24, u * .17, PI, PI * 1.5); c.stroke(); } c.restore(); }
  // 빨간 펜
  const p = clamp((a - .7) / .8, 0, 1); if (p > 0) { c.save(); c.strokeStyle = red; c.lineCap = c.lineJoin = 'round'; c.lineWidth = H * .0065; c.beginPath(); for (let s = 0; s <= 60 * p; s++) { const v = -2.2 + s / 60 * 7.4, g = 1 + .035 * sin(v * 3 + n) + s * .0011; c.lineTo(fx + cos(v) * fw * .74 * g, fy - fh * .06 + sin(v) * fh * .72 * g); } c.stroke(); c.restore(); }
  if (a > 1.6) { const b = min(1, (a - 1.6) / .18), s = H * .044 * (2 - b); c.save(); c.globalAlpha = b; c.translate(clamp(fx - fw * .12, W * .2, W * .7), fy + fh * .88); c.rotate(-.1); c.font = `900 ${s}px ${DF}`; const mw = c.measureText(memo).width + s * .7; c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.roundRect(-mw / 2, -s * .75, mw, s * 1.5, s * .2); c.fill(); c.strokeStyle = red; c.lineWidth = s * .1; c.stroke(); txt(c, memo, 0, s * .03, s, red, 'center', 900); c.restore(); }
}
function podium(c, q, t, small) {
  const i = small ? floor(t / 3400) % 5 : who, f = main(), k = q.k, u = clamp(f.w * k * .53, W * .1, W * .2), s = u * 5, hop = q.who === i ? min(1, (t - q.at) / 420) : (q.who = i, q.at = t, 0), y = min(H * (1 - k) + f.y * k + u * .5, H - s * .3) + (1 - hop) ** 2 * H * .25 + sin(t / 600) * u * .025, x = W * (H > W ? .705 : .64);
  shade(c, small ? 0 : 18, 6); if (!WALL.length) sprite(c, 'master', i, x, y, s); shade(c, 0, 0); if (!WALL.length && y + s / 2 < H) { const [ax, ay, z0] = cell('master', i); c.drawImage(IMG.master, ax, ay + z0 - 3, z0, 2, x - s / 2, y + s / 2 - 2, s, H - y - s / 2 + 3); } shade(c, small ? 0 : 18, 6); const p = H > W, z = p ? W * .37 : H * .42; { const g = q.tr = clamp((q.tr || 0) + (q.pass || small ? .09 : -.12), 0, 1), up = (1 - g) ** 2 * z * 1.1; if (g > 0) { sprite(c, 'trophy', 0, z * (p ? .38 : .52), H - z * .43 + up, z); sprite(c, 'trophy', 1, W - z * (p ? .33 : .5), H - z * .4 + up, z * .94); } } shade(c, 0, 0);
  // 현수막
  const by = H * .045, bh = H * (p ? .085 : .115), sag = H * .018; shade(c, small ? 0 : 14, 5); c.fillStyle = '#fbf6e6'; c.beginPath(); c.moveTo(-9, by); c.quadraticCurveTo(W / 2, by + sag * 2, W + 9, by); c.lineTo(W + 9, by + bh); c.quadraticCurveTo(W / 2, by + bh + sag * 2, -9, by + bh); c.fill(); shade(c, 0, 0); c.strokeStyle = '#d9a83a'; c.lineWidth = H * .004;
  for (const v of [.12, .88]) { c.beginPath(); c.moveTo(-9, by + bh * v); c.quadraticCurveTo(W / 2, by + bh * v + sag * 2, W + 9, by + bh * v); c.stroke(); }
  c.fillStyle = '#7a1626'; c.textAlign = 'center'; c.textBaseline = 'middle'; const str = q.pass || small && t % 7000 > 4500 ? WALL.length ? 'HALL OF FAME' : 'CONGRATULATIONS' : 'FINAL CRITIQUE', fs = min(bh * .56, W * .082); c.font = `900 ${fs}px ${DF}`; const ws = [...str].map(l => c.measureText(l).width + fs * .06), tot = ws.reduce((a, b) => a + b); let cxp = W / 2 - tot / 2;
  [...str].forEach((l, n) => { const px0 = cxp + ws[n] / 2, v = px0 / W; c.save(); c.translate(px0, by + bh / 2 + sag * 4 * v * (1 - v)); c.rotate((1 - 2 * v) * sag * 4 / W); c.fillText(l, 0, 0); c.restore(); cxp += ws[n]; });
  const wall = WALL.length > 0, pass = wall || floor((t - q.at - 420) / 3400) % 4 === 3; if (pass && !q.pass && !small) for (const s of [.2, .8]) burst(q, W * s, H * .55, W * .1); q.pass = pass;
  if (wall) pill(c, '다음 액자 주인공: 나', W / 2, H * .87, H * .027); else if (hop >= 1 && pass) pill(c, '…그래도 통과', x, max(by + bh + sag * 2 + H * .035, y - u * 2.55), H * .031); else if (hop >= 1) critic(c, q, t, i, x, y, u, by + bh + sag * 2);
  if (q.pass && random() < .8) q.fx.push({x: rr(0, W), y: -10, vx: rr(-40, 40), vy: 0, r: rr(.004, .008) * H, c: pick(['#ffd35c', '#fff', '#ffb7c8', '#8fc4ff']), t: rr(1.1, 1.8), g: .3});
}
// 마감 직전 작업실. 유라 스케치: 왼쪽 상자 더미와 안전모 친구, 오른쪽 시계와 로딩만 도는 모니터
const room = () => { const p = H > W, s = p ? W * .56 : H * .6; return {p, s, stack: [s * (p ? .33 : .42), H - s * .47], desk: [W - s * (p ? .37 : .52), H - s * .44], clock: p ? [W * .85, H * .11, W * .23] : [W * .86, H * .2, H * .3]}; };
function nightBack(c, t) {
  const R = room(), g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#232a55'); g.addColorStop(1, '#4a4a7c'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const w = R.p ? W * .36 : W * .24, h = w * 1.15, x = R.p ? W * .05 : W * .06, y = H * .05; c.fillStyle = '#d9d2c8'; c.beginPath(); c.roundRect(x - 9, y - 9, w + 18, h + 18, 12); c.fill(); c.fillStyle = '#11163a'; c.fillRect(x, y, w, h);
  c.fillStyle = '#fff2c4'; c.beginPath(); c.arc(x + w * .7, y + h * .27, w * .12, 0, 7); c.fill(); c.fillStyle = '#11163a'; c.beginPath(); c.arc(x + w * .64, y + h * .24, w * .11, 0, 7); c.fill();
  c.fillStyle = '#262d5e'; [[.0, .3, .22], [.2, .45, .2], [.42, .26, .24], [.68, .5, .16], [.84, .34, .16]].forEach(([a, k, b], i) => { c.fillRect(x + a * w, y + h * (1 - k), b * w, h * k); c.fillStyle = '#ffd97a'; for (let j = 0; j < 4; j++) if ((i * 3 + j) % 3) c.fillRect(x + (a + .035 + (j % 2) * .08) * w, y + h * (1 - k + .06 + (j >> 1) * .1), w * .035, h * .035); c.fillStyle = '#262d5e'; });
  c.fillStyle = '#d9d2c8'; c.fillRect(x + w / 2 - 3, y, 6, h); c.fillRect(x, y + h / 2 - 3, w, 6);
  const [cxx, cy, cs] = R.clock; shade(c, 14, 6); sprite(c, 'clock', 0, cxx, cy, cs); shade(c, 0, 0); const hand = (a, l, k, col) => { c.strokeStyle = col; c.lineWidth = cs * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(cxx, cy); c.lineTo(cxx + sin(a) * cs * l, cy - cos(a) * cs * l); c.stroke(); }, m = t / 1400; // 분침이 무섭게 빨리 간다
  hand(PI * 2 * 3 / 12 + (m % (PI * 2)) / 12, .17, .035, '#2a2a2e'); hand(m, .27, .024, '#2a2a2e'); hand(t / 1000 * PI / 3, .28, .01, '#e5473b'); c.lineCap = 'butt';
}
function nightFront(c, t, small) {
  const R = room(), s = R.s; c.fillStyle = 'rgba(38,40,110,.2)'; c.fillRect(0, 0, W, H);
  const [dx0, dy0] = R.desk; shade(c, small ? 0 : 16, 6); sprite(c, 'desk', 0, dx0, dy0, s); sprite(c, 'stack', 0, R.stack[0], R.stack[1], s * 1.02, sin(t / 700) * .012); shade(c, 0, 0);
  const k = s / 768, mx0 = dx0 + (418 - 384) * k, my0 = dy0 + (238 - 384) * k, rr0 = 44 * k; c.save(); c.translate(mx0, my0); const n = floor(t / 90) % 12;
  for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * PI / 6); c.fillStyle = `rgba(255,255,255,${1 - ((n - i + 12) % 12) / 13})`; c.beginPath(); c.roundRect(-rr0 * .1, -rr0, rr0 * .2, rr0 * .5, rr0 * .1); c.fill(); c.restore(); }
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${27 * k}px ${DF}`; c.fillText('렌더링 99%', 0, 84 * k); c.restore();
}
// 눈 위 피부를 끌어내려 눈꺼풀을 만든다. d = 감긴 정도
function sleepy(c, q, t, small) {
  for (const f of faces) {
    const wake = f.mouth > .16, nod = (t / 1000) % 5.2, want = wake ? .55 : nod < 3.6 ? .55 + .45 * (nod / 3.6) ** .7 : nod < 4.6 ? 1 : .5; q.lid = (q.lid ?? .4) + (want - (q.lid ?? .4)) * .18; const d = q.lid;
    f.eyes.forEach((e, n) => {
      const a = e.up[0], b = e.up[8], ew = hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), ex = (a[0] + b[0]) / 2, ey = (a[1] + b[1]) / 2; if (ew < 4) return;
      const loc = p => { const x = p[0] - ex, y = p[1] - ey; return [x * cos(ang) + y * sin(ang), -x * sin(ang) + y * cos(ang)]; }, up = e.up.map(loc), lo = e.lo.map(loc), top = min(...up.map(p => p[1])), bot = max(...lo.map(p => p[1])), by = loc(e.brow)[1], gap = max(ew * .1, (top - by) * .42), flat = bot * .75;
      const edge = up.map((p, i) => { const v = p[1] + (lo[i][1] - p[1]) * d, line = flat * (1 - abs(i - 4) / 4 * .55); return [p[0] * 1.03, v + (line - v) * d * .55]; });
      c.save(); c.translate(ex, ey); c.rotate(ang);
      // 다크서클
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(92,48,104,.55)'); g.addColorStop(.6, 'rgba(92,48,104,.26)'); g.addColorStop(1, 'rgba(92,48,104,0)'); c.save(); c.translate(0, bot + ew * .16); c.scale(ew * .66, ew * .27); c.globalCompositeOperation = 'multiply'; c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
      // 눈꺼풀
      c.save(); c.beginPath(); up.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0] * 1.04, p[1] - ew * .045)); for (let i = 8; i >= 0; i--) c.lineTo(...edge[i]); c.closePath(); c.clip();
      const sy = top - gap, sh = gap * .85, dh = max(...edge.map(p => p[1])) - top + ew * .1; c.save(); c.translate(0, top - ew * .06); c.scale(1, dh / sh); c.translate(0, -sy); c.rotate(-ang); c.translate(-ex, -ey); c.drawImage(base, 0, 0); c.restore();
      const l = c.createLinearGradient(0, top, 0, top + dh); l.addColorStop(0, 'rgba(120,60,60,0)'); l.addColorStop(.75, 'rgba(110,55,70,.14)'); l.addColorStop(1, 'rgba(80,35,50,.34)'); c.fillStyle = l; c.fillRect(-ew, top - ew, ew * 2, ew * 3); c.restore();
      c.strokeStyle = '#1d1416'; c.lineWidth = max(2, ew * .062); c.lineCap = c.lineJoin = 'round'; c.beginPath(); edge.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.stroke(); c.lineCap = 'butt'; c.restore();
      // 주르륵 눈물
      const x = ex + (n ? 1 : -1) * ew * .06, y0 = ey + bot * .9, y1 = f.y + f.h * .52, tw = ew * .3; c.save(); c.globalAlpha = .84; const tg = c.createLinearGradient(x - tw, 0, x + tw, 0); tg.addColorStop(0, '#5fb8f5'); tg.addColorStop(.35, '#c9ecff'); tg.addColorStop(.62, '#8fd2fb'); tg.addColorStop(1, '#4aa3ea'); c.fillStyle = tg; c.beginPath(); const N = 14; for (let i = 0; i <= N; i++) { const v = i / N, o = tw * (.62 + .38 * v) + sin(v * 9 - t / 130 + n) * tw * .09; c[i ? 'lineTo' : 'moveTo'](x - o, y0 + (y1 - y0) * v); } c.quadraticCurveTo(x, y1 + tw * 1.5, x + tw, y1); for (let i = N; i >= 0; i--) { const v = i / N, o = tw * (.62 + .38 * v) + sin(v * 9 - t / 130 + n + 2) * tw * .09; c.lineTo(x + o, y0 + (y1 - y0) * v); } c.closePath(); c.fill(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = tw * .2; c.lineCap = 'round'; c.setLineDash([ew * .5, ew * .42]); c.lineDashOffset = -t / 3.2 * (H / 1080); c.beginPath(); c.moveTo(x - tw * .3, y0); c.lineTo(x - tw * .38, y1 + tw); c.stroke(); c.restore();
      if (!small && random() < .12) q.fx.push({x: x + rr(-tw, tw), y: y1 + tw * .5, vx: rr(-50, 50), vy: rr(20, 120), r: rr(.05, .1) * ew, c: '#9bd8fc', t: rr(.5, .9)});
    });
    // 하품하면 말풍선, 아니면 Z
    const u = f.w * .16; if (wake) pill(c, '하아암… 3시간이면 돼', f.x, f.ty - f.h * .12, H * .032);
    else for (let i = 0; i < 3; i++) { const v = ((t / 2400) + i / 3) % 1; c.globalAlpha = sin(v * PI); c.fillStyle = '#fff'; c.font = `900 ${u * (.8 + v * 1.1)}px ${DF}`; c.textAlign = 'center'; c.fillText('Z', f.x + f.w * (.5 + v * .28) + sin(v * 7) * u * .3, f.ty + f.h * .1 - v * f.h * .42); } c.globalAlpha = 1;
  }
}
const mark = (c, e = {}) => { c.font = `300 ${min(W, H) * .028}px ${TF}`; if (e.redo || e.arms) return; const mid = e.master || e.night || e.tape; c.textAlign = mid ? 'center' : 'right'; c.textBaseline = 'alphabetic'; c.fillStyle = e.say ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.85)'; c.fillText("@atinypocket", mid ? W * .46 : W - H * .018, H - H * .018); };
// 배경을 바꾼 효과에서 사람 자리를 옮긴다. 거장: 왼쪽으로 작게, 안전: 글자 자리만큼 아래로
function pose(q, e) {
  const f = main(), p = H > W, k = e.master ? (p ? .8 : .86) : 1, dx = e.master && WALL.length ? W * .5 - f.x * k : e.master ? min(0, W * (p ? .31 : .35) - f.x * k) : 0, dy = e.master ? H * (1 - k) : clamp(H * (p ? .56 : .6) - f.y, 0, H * .2);
  if (!q.k) Object.assign(q, {k, dx, dy}); q.k = k; q.dx += (dx - q.dx) * .12; q.dy += (dy - q.dy) * .12;
}
function drawBlue(c, t) {
  c.drawImage(bp, 0, 0, W, H); c.strokeStyle = 'rgba(255,255,255,.17)'; c.lineWidth = 1.5; c.beginPath(); for (let x = 0; x < W; x += H / 24) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = 0; y < H; y += H / 24) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
  c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 3; const m = H * .025, u = H * .021; c.strokeRect(m, m, W - m * 2, H - m * 2); c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = `700 ${u}px ${TF}`;
  const dim = (x1, y1, x2, y2, s, v) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); for (const [x, y] of [[x1, y1], [x2, y2]]) { c.moveTo(x - u * .5, y + u * .5); c.lineTo(x + u * .5, y - u * .5); } c.stroke(); c.save(); c.translate((x1 + x2) / 2, (y1 + y2) / 2); if (v) c.rotate(PI / 2); const z = c.measureText(s).width + u; c.fillStyle = '#1846b2'; c.fillRect(-z / 2, -u * .8, z, u * 1.6); c.fillStyle = '#fff'; c.fillText(s, 0, 0); c.restore(); };
  for (const f of faces) { const w = f.w * .56, y = f.ty - f.h * .42, x = f.x + f.w * .95; dim(f.x - w, y, f.x + w, y, '얼굴 폭 = 1모듈'); dim(x, f.ty, x, f.y + f.h / 2, '천장고 충분함', 1); c.setLineDash([16, 6, 3, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(f.x, y - u * 3); c.lineTo(f.x, H - m); c.stroke(); c.setLineDash([]); c.lineWidth = 3; }
  const w = H * .3, h = H * .085, x = W - m - w, y = H - m - h; c.fillStyle = 'rgba(24,70,178,.9)'; c.fillRect(x, y, w, h); c.strokeRect(x, y, w, h); c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = `700 ${u * 1.15}px ${TF}`; c.fillText('인물 정면도  S=1:1', x + u * .6, y + h * .32); c.font = `500 ${u * .8}px ${TF}`; c.fillText("Yura's Photo Booth  최종_진짜최종", x + u * .6, y + h * .7);
}
const behind = e => e.pile || e.crown || e.orbit || e.say || e.night || e.master || e.pink || e.redo || e.arms || e.tape || e.angel || e.merry;
let tc = [], turn = 0;
// 노트북 웹캠 느낌: 살짝 낮은 화질, 뜬 검정, 옅은 색. 자글자글한 노이즈는 소품까지 다 그린 뒤 마지막에 덮는다
const [lo, lox] = mk(10, 10), [vg, vgx] = mk(64, 64), NOISE = [0, 1, 2, 3].map(() => { const [c, x] = mk(256, 256), im = x.createImageData(256, 256), d = im.data, n = () => (random() + random() + random() - 1.5) * 62; for (let i = 0; i < d.length; i += 4) { const l = 128 + n(); d[i] = l + n() * .4; d[i + 1] = l + n() * .25; d[i + 2] = l + n() * .55; d[i + 3] = 255; } x.putImageData(im, 0, 0); return c; });
{ const g = vgx.createRadialGradient(32, 32, 16, 32, 32, 46); g.addColorStop(0, 'rgba(18,20,26,0)'); g.addColorStop(1, 'rgba(18,20,26,.22)'); vgx.fillStyle = g; vgx.fillRect(0, 0, 64, 64); }
function webcam() {
  const g = A.grain * 2; if (!g) return; const w = round(W * .4), h = round(H * .4); if (lo.width !== w || lo.height !== h) { lo.width = w; lo.height = h; } lox.drawImage(base, 0, 0, w, h);
  bx.save(); bx.imageSmoothingQuality = 'high'; bx.globalAlpha = min(.8, .5 * g); bx.drawImage(lo, 0, 0, W, H);
  bx.globalCompositeOperation = 'saturation'; bx.globalAlpha = min(.5, .09 * g); bx.fillStyle = '#808080'; bx.fillRect(0, 0, W, H);
  bx.globalCompositeOperation = 'soft-light'; bx.globalAlpha = .3 * g; bx.fillStyle = '#f3e9e6'; bx.fillRect(0, 0, W, H);
  bx.globalCompositeOperation = 'source-over'; bx.globalAlpha = .06 * g; bx.fillStyle = '#c3cbd2'; bx.fillRect(0, 0, W, H); bx.globalAlpha = min(1, .7 * g); bx.drawImage(vg, 0, 0, W, H); bx.restore();
}
function grain(c, t) {
  const g = A.grain * 2; if (!g) return; const f = floor(t / 70), z = W / 810 * 1.7, n = NOISE[f % 4]; c.save(); c.imageSmoothingEnabled = true; const p = c.createPattern(n, 'repeat'); c.translate(-((f * 97) % 256) * z, -((f * 61) % 256) * z); c.scale(z, z); c.fillStyle = p;
  c.globalCompositeOperation = 'overlay'; c.globalAlpha = min(1, .062 * g); c.fillRect(0, 0, W / z + 256, H / z + 256); c.globalCompositeOperation = 'source-over'; c.globalAlpha = .006 * g; c.fillRect(0, 0, W / z + 256, H / z + 256); c.restore();
}
// 주소 끝에 ?fps 를 붙이면 속도를 보여 준다
const FPS = /[?&]fps/.test(location.search); let fpsAt = 0; function fpsShow(t) { if (t - fpsAt < 500) return; fpsAt = t; let d = $('fps'); if (!d) { d = document.createElement('div'); d.id = 'fps'; d.style.cssText = 'position:fixed;left:8px;top:64px;z-index:99;padding:6px 10px;border-radius:10px;background:rgba(0,0,0,.6);color:#fff;font:12px/1.4 -apple-system,sans-serif;pointer-events:none'; document.body.append(d); } d.textContent = `${round(1000 / pace)} fps · hand ${handMs.length ? round(mid(handMs)) : '-'}ms ${handGPU() ? 'GPU' : 'CPU'} · ${W}x${H}`; }
function loop(id) {
  if (id !== run) return; requestAnimationFrame(() => loop(id)); const t = performance.now(); if (t - last < (live && !face ? 80 : 15)) return; pace += (min(400, t - last) - pace) * .08; last = t; if (!grab()) return;
  if (live) { tick++; try { track(t); } catch (e) { if (tick < 5) console.warn(e); } beautify(); webcam(); if (flashOn && (firing || t < peekT)) flashLook(bx); }
  const go = (q, c, small) => { const dt = min(small ? .12 : .05, (t - (q.last || t - 16)) / 1000); q.last = t; step(q, dt, t, small); if (q.e.blue) blueprint(); draw(c, q, t, small); };
  const raw = c => { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(base, 0, 0, c.canvas.width, c.canvas.height); };
  if (gridOn) { if (live) { const V = seen(), L = [0, 1, 2].slice(0, V.length).map(() => V[turn++ % V.length]); if (hasMask && L.some(i => behind(S[i].e))) cutPerson(); for (const i of L) go(S[i], tc[i], true); } else tc.forEach(raw); }
  else if (live) { if (FPS) fpsShow(t); const e = S[cur].e; if (hasMask && (behind(e) || S[cur].v?.cut === 1)) cutPerson(); go(S[cur], cx, false); } else raw(cx);
}

// ---------- 화면 이동
const show = id => { for (const s of ['home', 'booth']) $(s).hidden = s !== id; scrollTo(0, 0); };
function stop() { run++; stopRec(); stream?.getTracks().forEach(t => t.stop()); stream = null; src = null; live = false; }
const flag = v => { try { if (v === undefined) return sessionStorage.getItem('cam'); v ? sessionStorage.setItem('cam', v) : sessionStorage.removeItem('cam'); } catch (e) {} };
let wantCam = false;
function open(k) {
  key = k; B = BOOTHS[k]; stop(); lucky = null; cur = 0; busy = false; 
  $('bname').textContent = B.name.length > 12 ? B.name : "Yura's Photo Booth : " + B.name; $('gt').textContent = B.gate; $('help').hidden = $('count').hidden = true; waitStep = ''; $('wait').hidden = true; $('shot').disabled = $('flip').disabled = true;
  $('tiles').innerHTML = B.fx.map((e, i) => `<div class="tile"><canvas></canvas><span class="pill">${e.name}</span><button data-i="${i}" aria-label="${e.name}"></button>${e.help ? `<button class="q" data-q="${i}" aria-label="${e.name} 설명">?</button>` : ''}</div>`).join(''); $('tiles').dataset.n = B.fx.length <= 4 ? 4 : B.fx.length === 5 ? 5 : B.fx.length <= 6 ? 6 : B.fx.length === 7 ? 7 : B.fx.length === 8 ? 8 : B.fx.length > 9 ? 10 : 9; tc = [...document.querySelectorAll('.tile canvas')].map(c => c.getContext('2d'));
  size(innerHeight > innerWidth); reset(); tuneReset(); toGrid(true); $('gate').hidden = false; gateMsg(flag() === k ? '카메라가 허용됐어요. 한 번만 더 눌러 주세요' : ''); flag('');
  tray(); show('booth'); getFiles().catch(() => {}); imgReady(k).catch(() => {}); if (wantCam) { wantCam = false; $('cam').onclick(); }
}
function toGrid(g) { gridOn = g; $('tiles').hidden = !g; $('stage').hidden = g; fitTiles(); if (g && pages > 1) $('tiles').scrollLeft = floor(cur / PER) * $('tiles').clientWidth; $('flip').setAttribute('aria-pressed', g); $('help').hidden = true; [...$('tiles').children].forEach((x, i) => x.toggleAttribute('data-on', i === cur)); const e = B.fx[cur]; $('again').hidden = g || !e.pink; wallBtn(); $('hint').hidden = g || !e.help; $('hint').textContent = e.help || ''; clearTimeout(toGrid.t); toGrid.t = setTimeout(() => { $('hint').hidden = true; }, 4500); }
function choose(i) { cur = i; S[i] = fresh(B.fx[i]); toGrid(false); }
$('tiles').onclick = e => { const d = e.target.dataset; if (d.q) { const s = B.fx[d.q].help, h = $('help'); h.hidden = !h.hidden && h.dataset.s === s; h.dataset.s = s; h.textContent = s; } else if (d.i && live) choose(+d.i); };
{ const at = e => { const r = cv.getBoundingClientRect(); return {x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H}; }; cv.style.touchAction = 'none'; cv.onpointerdown = e => { if (S[cur]?.e.pink || S[cur]?.e.save || S[cur]?.e.me || S[cur]?.e.candle || S[cur]?.e.hug || S[cur]?.e.merry) { rub = at(e); S[cur].poke = true; cv.setPointerCapture(e.pointerId); } }; cv.onpointermove = e => { if (rub) Object.assign(rub, at(e)); }; cv.onpointerup = cv.onpointercancel = () => { rub = null; }; }
$('again').onclick = e => { e.stopPropagation(); S[cur] = fresh(B.fx[cur]); };
for (const i of ['pics', 'nopics']) $(i).onclick = e => e.stopPropagation();
$('picf').onchange = async e => { const fs = [...e.target.files].slice(0, 6); e.target.value = ''; if (!fs.length) return; const us = fs.map(f => URL.createObjectURL(f)); WALL = await loadWall(us); us.forEach(u => URL.revokeObjectURL(u)); try { localStorage.setItem(wallKey, JSON.stringify(WALL.map(c => c.toDataURL('image/jpeg', .85)))); } catch (e) {} S[cur] = fresh(B.fx[cur]); wallBtn(); };
$('nopics').onclick = e => { e.stopPropagation(); WALL = []; try { localStorage.removeItem(wallKey); } catch (e) {} S[cur] = fresh(B.fx[cur]); wallBtn(); };
$('stage').onclick = () => { if (S[cur].e.master && live && !WALL.length) { who = (who + 1) % MASTERS.length; $('hint').hidden = false; $('hint').textContent = MASTERS[who][0]; clearTimeout(toGrid.t); toGrid.t = setTimeout(() => { if (!busy) $('hint').hidden = true; }, 1300); } };
$('help').onclick = () => { $('help').hidden = true; }; $('flip').onclick = () => { if (!busy && rec?.state !== 'recording') gridOn ? choose(cur) : toGrid(true); };
function gateMsg(m, off) { $('gm').textContent = m; $('cam').disabled = !!off; }
const WHY = {
  NotAllowedError: '카메라 권한이 막혀 있어요. 사파리나 크롬에서 열고, 주소창 옆 설정에서 카메라를 허용해 주세요', NotFoundError: '카메라를 찾지 못했어요. 카메라가 있는 기기에서 열어 주세요', NotReadableError: '다른 앱이 카메라를 쓰고 있어요. 그 앱을 끄고 다시 눌러 주세요',
  EncodingError: '이 사진은 열 수 없어요. 다른 사진을 골라 주세요', TimeoutError: '카메라 화면이 안 들어와요. 새로고침하고 다시 눌러 주세요'
};
// 화면부터 보여 주고, 소품과 추적은 준비되는 대로 얹는다
async function begin(getSrc, photo) {
  const k0 = key; gateMsg('', true); photo ? waiting('cam', '사진을 여는 중이에요', '') : waiting('cam', '카메라를 켜는 중이에요', '허용할지 물어보면 허용을 눌러 주세요'); let s;
  try { s = await getSrc(); } catch (e) { console.warn(e); stop(); $('gate').hidden = false; waitStep = ''; $('wait').hidden = true; gateMsg(`${WHY[e.name] || '카메라를 켜지 못했어요. 새로고침하고 다시 눌러 주세요'} (${e.name || '오류'})`); return; }
  if ($('booth').hidden || key !== k0) { stop(); return; }
  flag(''); if (photo) { stream?.getTracks().forEach(t => t.stop()); stream = null; } src = s; isPhoto = !!photo; size((s.videoHeight || s.height) > (s.videoWidth || s.width)); reset(); gateMsg(''); $('gate').hidden = true; const id = ++run; live = false; loop(id);
  if (!face) waiting('load', '', '얼굴 인식 준비 중'); await nap(80);
  try { const ready = loadModels(); ready.catch(() => {}); await imgReady(key); if (id !== run) return; live = true; await Promise.race([faceP, ready]); if (id !== run) return; waiting(''); if (B.fx.some(e => e.merry || e.hug || e.rain || e.save)) setTimeout(() => { if (!hand) preHand().catch(() => {}); }, 2500); $('shot').disabled = $('flip').disabled = false; }
  catch (e) { console.warn(e); if (id === run) { stop(); waitStep = ''; $('wait').hidden = true; $('gate').hidden = false; gateMsg(`효과를 불러오지 못했어요. 인터넷을 확인하고 다시 눌러 주세요 (${String(e.message || e).slice(0, 60)})`); } }
}
$('cam').onclick = () => begin(async () => {
  if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotAllowedError');
  flag(key); const ask = v => navigator.mediaDevices.getUserMedia({audio: false, video: v});
  try { stream = await ask({facingMode: 'user', width: {ideal: 1920}, height: {ideal: 1440}}); } catch (e) { if (e.name !== 'OverconstrainedError') throw e; stream = await ask(true); }
  const v = $('vid') || document.body.appendChild(Object.assign(document.createElement('video'), {id: 'vid'})); v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none';
  for (const a of ['playsinline', 'muted', 'autoplay']) v.setAttribute(a, ''); v.muted = true; v.srcObject = stream; v.play().catch(() => {});
  for (let i = 0; i < 80 && !(v.videoWidth && v.readyState > 1); i++) await wait(100); if (!v.videoWidth) throw new DOMException('', 'TimeoutError'); return v;
});
for (const i of document.querySelectorAll('.file')) i.onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f && !busy) begin(async () => { const im = new Image(); im.src = URL.createObjectURL(f); await im.decode(); const k = min(1, 1600 / max(im.naturalWidth, im.naturalHeight)), [c, x] = mk(round(im.naturalWidth * k), round(im.naturalHeight * k)); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(im.src); return c; }, true); };
for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => { wantCam = true; location.hash === '#' + b.dataset.go ? route() : location.hash = b.dataset.go; };
for (const b of document.querySelectorAll('[data-home]')) b.onclick = () => {
  // 필터 화면에서는 필터 모음으로, 모음에서는 부스 고르기로
  if (live && !gridOn) { if (busy) cancel = true; if (rec?.state === 'recording') stopRec(); toGrid(true); return; }
  history.replaceState(null, '', '#home'); route();
};
function route() { const k = location.hash.slice(1); if (BOOTHS[k] && !BOOTHS[k].soon) open(k); else { stop(); show('home'); } }
$('more').onclick = () => { location.hash = ''; };
addEventListener('hashchange', route);

// ---------- 조절
const AD = {flash: ['a-flash', v => v / 100, v => v], grain: ['a-grain', v => v / 100, v => v], beauty: ['a-beauty', v => v / 100, v => v], size: ['a-size', v => v / 100, v => v + '%'], y: ['a-y', v => v / 100, v => v], x: ['a-x', v => v / 100, v => v], zoom: ['a-zoom', v => 1 + v / 100, v => (1 + v / 100).toFixed(1) + '×']};
function tuneSync() { for (const k in AD) { const [i, f, s] = AD[k], v = +$(i).value; A[k] = f(v); $(i).nextElementSibling.textContent = s(v); } }
function tuneReset() { for (const k in AD) $(AD[k][0]).value = $(AD[k][0]).defaultValue; tuneSync(); }
$('adj').oninput = e => { tuneSync(); if (e.target.id === 'a-flash') peekT = performance.now() + 1500; }; $('a-reset').onclick = tuneReset; $('tune').onclick = () => { const h = $('adj').hidden = !$('adj').hidden; $('tune').setAttribute('aria-pressed', !h); };
$('bolt').onclick = () => { flashOn = !flashOn; $('bolt').setAttribute('aria-pressed', flashOn); $('adj').classList.toggle('fl', flashOn); };
$('modes').onclick = e => { const m = e.target.closest('[data-m]')?.dataset.m; if (!m || busy || rec?.state === 'recording') return; if (m === 'video' && !recType) return; mode = m; for (const b of $('modes').children) b.setAttribute('aria-pressed', b.dataset.m === m); };

// ---------- 찍기
const wait = ms => new Promise(r => setTimeout(r, ms)), reel = []; // 찍은 것들. 페이지를 닫으면 사라진다
let cancel = false;
async function snap(id) {
  const n = $('count'); n.hidden = false; for (let i = 0; i < 4; i++) { [...n.children].forEach((x, k) => x.classList.toggle('on', k === i)); await wait(i < 3 ? 800 : 160); if (id !== run || cancel) { n.hidden = true; return null; } }
  // 화면 전체를 하얗게 켜서 얼굴을 비추고, 카메라가 밝기를 맞출 시간을 준 뒤에 찍는다
  if (flashOn) { firing = true; $('light').hidden = isPhoto; await wait(isPhoto ? 200 : 750); if (id !== run || cancel) { firing = false; $('light').hidden = n.hidden = true; return null; } }
  const [c, x] = mk(W, H); x.drawImage(cv, 0, 0); firing = false; $('light').hidden = true; const f = faces[0]; $('flash').className = ''; void $('flash').offsetWidth; $('flash').className = 'on'; setTimeout(() => { $('count').hidden = true; }, 200); return {c, face: f && {x: f.x, y: f.y, w: f.w}};
}
const jpg = c => new Promise(r => c.toBlob(r, 'image/jpeg', .93));
const thumb = c => { const [m, y] = mk(116, 116), q = min(c.width, c.height); y.drawImage(c, (c.width - q) / 2, (c.height - q) / 2, q, q, 0, 0, 116, 116); return m.toDataURL('image/jpeg', .8); };
$('shot').onclick = async () => {
  if (mode === 'video') { if (gridOn) choose(cur); return rec?.state === 'recording' ? stopRec() : startRec(); }
  if (busy) return; busy = true; $('shot').disabled = true; if (gridOn) choose(cur); const id = run, got = [];
  const four = mode === 'four', q = S[cur], story = q.e.save, wax = four && q.e.candle && ['불 켜진 2026을 바라봐요', '후~ 불어요', '놀란 표정으로!', '2027을 보고 활짝 웃어요'], say = s => { $('hint').hidden = false; $('hint').textContent = s; };
  for (let i = 0; i < (four ? 4 : 1); i++) {
    if (story) { const n = four ? i : 2; q.parts = []; q.v = {ph: 'cut', cut: n, t0: 0}; say(`${four ? `${i + 1} / 4 · ` : ''}${CUTS[n][0]}`); await wait(1100); }
    if (wax) { q.cut4 = i; say(`${i + 1} / 4 · ${wax[i]}`); await wait(900); }
    const s = await snap(id); if (!s) { q.cut4 = null; if (story) q.v = null; $('hint').hidden = true; busy = false; if (cancel) { cancel = false; $('shot').disabled = false; } return; } got.push(s); if (four && !story && !wax) say(`${i + 1} / 4`); await wait(450);
  }
  if (story) q.v = null; q.cut4 = null;
  $('hint').hidden = true; busy = false; $('shot').disabled = false;
  if (got.length === 1) add({blob: await jpg(got[0].c), th: thumb(got[0].c), name: 'photo.jpg'}); else { const it = {shots: got, booth: key, lucky, name: 'fourcut.jpg', th: thumb(got[0].c), tag: 'four'}; await strip(it); add(it); peek(it); }
};
function add(it) { it.url = URL.createObjectURL(it.blob); reel.unshift(it); tray(); }
function tray() { const t = $('tray'); t.innerHTML = reel.length ? '' : '<p>찍은 사진과 영상이 여기에 모여요</p>'; reel.forEach((it, i) => { const b = document.createElement('button'); b.style.backgroundImage = `url(${it.th})`; if (it.tag) b.innerHTML = $('i-' + it.tag).innerHTML; b.setAttribute('aria-label', `${reel.length - i}번째로 찍은 ${{four: '네 컷', video: '영상'}[it.tag] || '사진'} 보기`); b.onclick = () => peek(it); t.append(b); }); }

// ---------- 영상
const recType = self.MediaRecorder && cv.captureStream && ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
if (!recType) document.querySelector('[data-m=video]').hidden = true;
let rec, recT;
function stopRec() { firing = false; $('booth').classList.remove('lit'); clearInterval(recT); if (rec?.state === 'recording') rec.stop(); $('shot').classList.remove('rec'); $('timer').hidden = true; }
function startRec() {
  const ch = [], r = rec = new MediaRecorder(cv.captureStream(30), {mimeType: recType, videoBitsPerSecond: 7e6}); r.ondataavailable = e => e.data.size && ch.push(e.data);
  r.onstop = () => { const type = recType.split(';')[0]; if (ch.length) add({blob: new Blob(ch, {type}), th: thumb(cv), tag: 'video', video: true, name: 'video.' + (type.includes('mp4') ? 'mp4' : 'webm')}); };
  firing = flashOn; $('booth').classList.toggle('lit', flashOn); r.start(500); let s = 0; const b = $('timer'); b.textContent = '0:00'; b.hidden = false; $('hint').hidden = true; $('shot').classList.add('rec'); recT = setInterval(() => { b.textContent = '0:' + String(++s).padStart(2, '0'); if (s >= 20) stopRec(); }, 1000);
}

// ---------- 증서와 한 장 만들기
const day = () => { const d = new Date(); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}`; };
function card(c, X, Y, w, item) {
  const h = w * .6, s = w / 1000, B = BOOTHS[item.booth], arch = item.booth === 'arch', nm = $('name').value.trim() || '○○○', it = item.lucky || (arch ? '무사 생존' : 'all of it');
  c.save(); c.translate(X, Y); c.scale(s, s); c.beginPath(); c.roundRect(0, 0, 1000, 600, 30); c.clip(); c.fillStyle = arch ? '#fdfbf2' : '#fbfcfc'; c.fillRect(0, 0, 1000, 600);
  if (B.back) { c.globalAlpha = .09; for (let i = 0; i < 9; i++) sprite(c, B.back, i, 120 + (i % 5) * 200, 210 + floor(i / 5) * 230, 270, i); c.globalAlpha = 1; }
  c.fillStyle = arch ? '#0f2f80' : '#2f8188'; c.fillRect(0, 0, 1000, 118); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = `200 56px ${DF}`; c.fillText(arch ? '건축과 생존 면허증' : '새해 복 수령증', 44, 62);
  c.textAlign = 'right'; c.font = `300 24px ${TF}`; c.fillText(arch ? '평생 유효' : '2027년 한정', 956, 62);
  const W = item.shots[0].c.width, H = item.shots[0].c.height; c.save(); c.beginPath(); c.roundRect(44, 156, 262, 336, 16); c.clip(); c.fillStyle = B.accent; c.fillRect(44, 156, 262, 336);
  const p = item.shots[0], f = p.face || {x: W / 2, y: H * .45, w: W * .25}, cw = min(f.w * 2.5, W, H * .78), ch = cw * 336 / 262, ox = clamp(f.x - cw / 2, 0, W - cw), oy = clamp(f.y - ch * .56, 0, H - ch); c.drawImage(p.c, ox, oy, cw, ch, 44, 156, 262, 336); c.restore();
  const rows = arch ? [['성명', nm], ['면허 종류', '제1종 밤샘 보통'], ['보유 모형', it], ['조건', '마감 전날에는 꼭 잘 것']] : [['받는 분', nm], ['올해의 복', it], ['유효 기간', '2027. 1. 1 ~ 12. 31'], ['주의', '나눌수록 커질 수 있음']];
  c.textAlign = 'left'; rows.forEach(([a, b], i) => { const y = 186 + i * 82; c.fillStyle = B.bg; c.font = `300 23px ${TF}`; c.fillText(a, 346, y); c.fillStyle = '#17171a'; c.font = `300 ${i ? 31 : 40}px ${TF}`; c.fillText(b, 474, y); c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(346, y + 40, 608, 2); });
  c.fillStyle = '#17171a'; c.font = `300 23px ${TF}`; c.fillText(`발급일 ${day()}`, 44, 542); c.fillText("Yura's Photo Booth", 474, 542);
  c.translate(860, 520); c.rotate(-.16); c.strokeStyle = c.fillStyle = arch ? '#d4231c' : '#4aa3a9'; c.lineWidth = 6; c.globalAlpha = .88; c.beginPath(); c.roundRect(-56, -56, 112, 112, 14); c.stroke(); c.textAlign = 'center'; c.font = `200 42px ${DF}`; c.fillText(arch ? '생존' : '복복', 0, -20); c.fillText(arch ? '확인' : '복복', 0, 26); c.restore(); return h;
}
async function strip(it) {
  // 새해 부스: 네 장을 틈 없이 붙이고, 아이디는 오른쪽 아래에 한 번
  if (it.booth !== 'arch') { const w = it.shots[0].c.width, h = it.shots[0].c.height, [c, x] = mk(w * 2, h * 2); it.shots.forEach((s, i) => x.drawImage(s.c, (i % 2) * w, floor(i / 2) * h)); const z = min(c.width, c.height) * .026; x.font = `300 ${z}px ${TF}`; x.textAlign = 'right'; x.textBaseline = 'alphabetic'; x.fillStyle = 'rgba(255,255,255,.92)'; x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = z * .3; x.fillText('@atinypocket', c.width - z * 1.1, c.height - z * 1.1); it.blob = await jpg(c); return; }
  await Promise.all([document.fonts.load(`800 40px "Pretendard Variable"`, '건축과생존 새해복수령증면허 많이받으세요기록 성명종류보유모형조건 ' + $('name').value)]).catch(() => {});
  const w0 = it.shots[0].c.width, h0 = it.shots[0].c.height, P = 40, G = 20, FW = 1080, cw = (FW - P * 2 - G) / 2, ch = cw * h0 / w0, cardH = (FW - P * 2) * .6, [c, x] = mk(FW, round(P + ch * 2 + G * 2 + cardH + 104)), Z = BOOTHS[it.booth];
  x.fillStyle = Z.bg; x.fillRect(0, 0, c.width, c.height);
  it.shots.forEach((s, i) => { const X = P + (i % 2) * (cw + G), Y = P + floor(i / 2) * (ch + G); x.save(); x.beginPath(); x.roundRect(X, Y, cw, ch, 14); x.clip(); x.drawImage(s.c, X, Y, cw, ch); x.restore(); });
  card(x, P, P + ch * 2 + G * 2, FW - P * 2, it); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = `200 36px ${DF}`; x.fillText(Z.foot, FW / 2, c.height - 50); it.blob = await jpg(c);
}

// ---------- 크게 보기와 저장
let now;
function peek(it) { now = it; const m = document.createElement(it.video ? 'video' : 'img'); m.src = it.url; if (it.video) { m.controls = m.loop = m.playsInline = m.muted = m.autoplay = true; } else m.alt = '찍은 사진'; $('media').replaceChildren(m); $('nm').hidden = !it.shots || it.booth !== 'arch'; $('pt').textContent = it.video ? '영상' : it.shots ? '네 컷' : '사진'; $('msg').textContent = it.video ? '' : '저장이 안 되면 사진을 길게 눌러 저장하세요'; if (!$('pop').open) $('pop').showModal(); }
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
// 첫 화면을 보는 동안 미리 받아 둔다 (데이터 절약 모드면 건너뛴다)
if (!navigator.connection?.saveData) setTimeout(() => { loadModels().catch(() => {}); imgReady('bok').catch(() => {}); }, 250);
