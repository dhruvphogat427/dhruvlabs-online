// FaceMap web face-shape detector.
// Runs fully in the browser: MediaPipe Face Landmarker finds 468 points, then the same
// geometry and prototypes as the FaceMap Android app (FaceMeasurementCalculator +
// FaceShapeModel + FaceShapeClassifier) pick the closest of six face shapes.
// The photo is never uploaded.

const TASKS_VERSION = '0.10.14';
const WASM_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${TASKS_VERSION}/wasm`;
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

// ---- Geometry (mirrors com.facemap.app.ml.LandmarkMapping) ----
const FACE_OVAL_LOOP = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400,
  377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const FOREHEAD_TOP = 10;
const CHIN_BOTTOM = 152;
const FOREHEAD_REGION = [[54, 284], [21, 251]];
const CHEEKBONE_REGION = [[162, 389], [127, 356], [234, 454], [93, 323]];
const JAW_REGION = [[132, 361], [58, 288]];
const CHIN_REGION = [[136, 365], [150, 379]];

// ---- Model (mirrors com.facemap.app.analysis.FaceShapeModel) ----
const NEUTRAL = { length: 1.1407, forehead: 0.8632, jaw: 0.9034, chin: 0.6543 };
const SCALE = { length: 0.07, forehead: 0.05, jaw: 0.06, chin: 0.08 };
const MAX_CONFIDENCE = 90;
const MAX_PLAUSIBLE_DEVIATION = 6;
const SHAPES = ['oval', 'round', 'square', 'oblong', 'heart', 'diamond'];
const PROTOTYPES = {
  oval:    [0, 0, 0, 0],
  round:   [-2.0, 0, 0.5, 0],
  square:  [-0.8, 0.3, 1.8, 1.5],
  oblong:  [2.2, 0.2, 0.8, 0.5],
  heart:   [0, 2.0, -1.2, -1.5],
  diamond: [0.3, -2.0, -1.2, -0.3],
};

const NAMES = { oval: 'Oval', round: 'Round', square: 'Square', oblong: 'Oblong', heart: 'Heart', diamond: 'Diamond' };
const ICONS = {
  oval: '<ellipse class="face" cx="32" cy="40" rx="22" ry="32"/>',
  round: '<ellipse class="face" cx="32" cy="40" rx="26" ry="27"/>',
  square: '<rect class="face" x="7" y="12" width="50" height="56" rx="12"/>',
  oblong: '<rect class="face" x="12" y="4" width="40" height="72" rx="16"/>',
  heart: '<path class="face" d="M8 22 C8 8 56 8 56 22 C56 44 40 66 32 74 C24 66 8 44 8 22 Z"/>',
  diamond: '<path class="face" d="M32 4 C40 12 58 30 58 40 C58 50 40 68 32 76 C24 68 6 50 6 40 C6 30 24 12 32 4 Z"/>',
};
const DESCRIPTIONS = {
  oval: 'Balanced proportions: longer than wide, with a forehead a little wider than a softly rounded jaw. Most styles suit an oval face, so you can choose by hair type and how much styling you want.',
  round: 'About as wide as long, with full cheeks and a soft jaw. Styles that add height and angles make the face look longer and more defined.',
  square: 'About as wide as long, with a strong, angular jaw. A little softness and a little length on top balance the structure.',
  oblong: 'Clearly longer than wide, with forehead, cheekbones and jaw at similar widths. Styles that add width at the sides and avoid extra height balance the length.',
  heart: 'A wider forehead narrowing to a slimmer jaw and a pointed chin. The aim is to add a little width around the lower face and keep the top light.',
  diamond: 'Cheekbones are the widest point, with a narrower forehead and jaw. Styles that add fullness at the forehead and chin balance the cheekbones.',
};
const TIPS = {
  men: {
    oval: [['Haircuts', 'Almost anything works: textured crop, side part, quiff or a classic taper.'], ['Beard', 'Light stubble or a short boxed beard keeps the natural balance.'], ['Glasses', 'Most frames suit you. Pick frames about as wide as your face.']],
    round: [['Haircuts', 'Height on top with short sides: quiff, pompadour or faux hawk.'], ['Beard', 'Keep it tight on the cheeks and a little longer at the chin.'], ['Glasses', 'Square or rectangular frames add structure.']],
    square: [['Haircuts', 'Softer, textured cuts: messy crop, side-swept fringe, classic side part.'], ['Beard', 'Rounded beards or stubble that soften the jaw corners.'], ['Glasses', 'Round or oval frames contrast with the angles.']],
    oblong: [['Haircuts', 'Keep some width at the sides and avoid tall styles: a fringe or side part works well.'], ['Beard', 'Fuller on the cheeks, short at the chin, to add width.'], ['Glasses', 'Deep, wide frames with a strong top line break up the length.']],
    heart: [['Haircuts', 'Medium length with some volume at the sides: side part, textured fringe.'], ['Beard', 'A fuller beard at the chin and jaw balances a wider forehead.'], ['Glasses', 'Frames wider at the bottom, or light rimless frames.']],
    diamond: [['Haircuts', 'Fullness at the forehead: a fringe, textured top or side-swept style.'], ['Beard', 'A fuller chin beard adds width below narrow cheeks.'], ['Glasses', 'Oval or rimless frames, or frames with a strong brow line.']],
  },
  women: {
    oval: [['Haircuts', 'Most cuts suit you: long layers, a bob, curtain bangs or a pixie.'], ['Fringe', 'A soft side or curtain fringe keeps the balance; avoid very heavy blunt bangs.'], ['Glasses', 'Most frames work. Pick frames about as wide as your face.']],
    round: [['Haircuts', 'Long layers past the chin, a lob or volume on top to add length.'], ['Fringe', 'A long side-swept fringe; skip short blunt bangs.'], ['Glasses', 'Square, rectangular or cat-eye frames add angles.']],
    square: [['Haircuts', 'Soft layers and waves around the jaw, or a long bob with movement.'], ['Fringe', 'Wispy or curtain bangs soften a strong jaw.'], ['Glasses', 'Round or oval frames contrast with the angles.']],
    oblong: [['Haircuts', 'Shoulder-length cuts with volume at the sides, a bob or soft waves.'], ['Fringe', 'Bangs shorten the look of a long face: blunt or curtain bangs both work.'], ['Glasses', 'Deep, wide frames break up the length.']],
    heart: [['Haircuts', 'Chin-length bobs and layers that add fullness near the jaw.'], ['Fringe', 'Side-swept or curtain bangs soften a wider forehead.'], ['Glasses', 'Frames wider at the bottom, or light rimless frames.']],
    diamond: [['Haircuts', 'Chin-length bobs and layered cuts that add width at the jaw.'], ['Fringe', 'A full or side-swept fringe adds width at the forehead.'], ['Glasses', 'Oval or cat-eye frames, or frames with a strong brow line.']],
  },
};

// ---- UI ----
const $ = (id) => document.getElementById(id);
const stage = $('stage');
const canvas = $('canvas');
const statusEl = $('status');
const resultEl = $('result');
let who = 'men';
let lastShape = null;
let landmarkerPromise = null;

const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (!isIOS) $('ios-note').hidden = true;

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle('err', isError);
}

function getLandmarker() {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const { FilesetResolver, FaceLandmarker } = await import(`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${TASKS_VERSION}/vision_bundle.mjs`);
      const fileset = await FilesetResolver.forVisionTasks(WASM_BASE);
      const make = (delegate) => FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate },
        runningMode: 'IMAGE',
        numFaces: 2,
      });
      try { return await make('GPU'); } catch { return await make('CPU'); }
    })();
    landmarkerPromise.catch(() => { landmarkerPromise = null; });
  }
  return landmarkerPromise;
}

// Warm up the model once the page is idle, so the first result is quick.
// Start loading the model when the visitor shows intent (hover, focus or touch on the photo buttons),
// not for every page view, and never on Data Saver.
const saveData = navigator.connection && navigator.connection.saveData;
if (!saveData) {
  const warm = () => { getLandmarker().catch(() => {}); };
  document.querySelectorAll('.tool-actions label, .tool-actions input').forEach((el) => {
    ['pointerenter', 'focus', 'touchstart'].forEach((ev) => el.addEventListener(ev, warm, { once: true, passive: true }));
  });
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
    img.src = url;
  });
}

function drawPhoto(img) {
  const maxSide = 1280;
  const s = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  canvas.width = Math.round(img.naturalWidth * s);
  canvas.height = Math.round(img.naturalHeight * s);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return ctx;
}

// Port of FaceMeasurementCalculator: widths in a face-aligned frame (chin -> forehead top).
function measure(pts) {
  const top = pts[FOREHEAD_TOP];
  const chin = pts[CHIN_BOTTOM];
  const dx = top.x - chin.x, dy = top.y - chin.y;
  const length = Math.hypot(dx, dy) || 1;
  const upX = dx / length, upY = dy / length;
  const rightX = upY, rightY = -upX;
  const u = (p) => (p.x - chin.x) * rightX + (p.y - chin.y) * rightY;
  const width = ([a, b]) => Math.abs(u(pts[a]) - u(pts[b]));
  const mean = (region) => region.reduce((s, pair) => s + width(pair), 0) / region.length;

  const ovalU = FACE_OVAL_LOOP.map((i) => u(pts[i]));
  const faceWidth = Math.max(...ovalU) - Math.min(...ovalU);
  const forehead = mean(FOREHEAD_REGION);
  const cheekbone = Math.max(...CHEEKBONE_REGION.map(width));
  const jaw = mean(JAW_REGION);
  const chinW = mean(CHIN_REGION);
  return {
    lengthToWidth: length / faceWidth,
    foreheadToCheek: forehead / cheekbone,
    jawToCheek: jaw / cheekbone,
    chinToJaw: chinW / jaw,
  };
}

// Port of FaceShapeFeatures + FaceShapeClassifier.
function classify(m) {
  const dev = (value, neutral, scale) => (value > 0 && Number.isFinite(value) ? Math.log(value / neutral) / scale : NaN);
  const f = [
    dev(m.lengthToWidth, NEUTRAL.length, SCALE.length),
    dev(m.foreheadToCheek, NEUTRAL.forehead, SCALE.forehead),
    dev(m.jawToCheek, NEUTRAL.jaw, SCALE.jaw),
    dev(m.chinToJaw, NEUTRAL.chin, SCALE.chin),
  ];
  if (f.some((x) => !Number.isFinite(x))) return null;
  if (Math.max(...f.map(Math.abs)) > MAX_PLAUSIBLE_DEVIATION) return null;
  const d2 = Object.fromEntries(SHAPES.map((s) => [s, PROTOTYPES[s].reduce((acc, p, i) => acc + (f[i] - p) ** 2, 0)]));
  const min = Math.min(...Object.values(d2));
  const w = Object.fromEntries(SHAPES.map((s) => [s, Math.exp(-0.5 * (d2[s] - min))]));
  const total = Object.values(w).reduce((a, b) => a + b, 0);
  const shares = Object.fromEntries(SHAPES.map((s) => [s, (100 * w[s]) / total]));
  const ranked = [...SHAPES].sort((a, b) => shares[b] - shares[a]);
  return { shape: ranked[0], runnerUp: ranked[1], shares, confidence: Math.min(shares[ranked[0]], MAX_CONFIDENCE) };
}

function drawOverlay(ctx, pts) {
  const lw = Math.max(2, canvas.width / 320);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = lw * 1.4;
  ctx.shadowColor = 'rgba(36,81,240,0.9)';
  ctx.shadowBlur = lw * 4;
  ctx.beginPath();
  FACE_OVAL_LOOP.forEach((i, k) => { const p = pts[i]; k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
  ctx.closePath();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(124,156,255,0.95)';
  ctx.lineWidth = lw;
  for (const [a, b] of [FOREHEAD_REGION[0], CHEEKBONE_REGION[2], JAW_REGION[1]]) {
    ctx.beginPath(); ctx.moveTo(pts[a].x, pts[a].y); ctx.lineTo(pts[b].x, pts[b].y); ctx.stroke();
  }
  ctx.setLineDash([lw * 3, lw * 2]);
  ctx.beginPath(); ctx.moveTo(pts[FOREHEAD_TOP].x, pts[FOREHEAD_TOP].y); ctx.lineTo(pts[CHIN_BOTTOM].x, pts[CHIN_BOTTOM].y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const r = lw * 0.7;
  for (let i = 0; i < 468; i += 3) { ctx.beginPath(); ctx.arc(pts[i].x, pts[i].y, r, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function playUrl(shape) {
  const ref = encodeURIComponent(`utm_source=dhruvlabs&utm_medium=webtool&utm_campaign=result_${shape}`);
  return `https://play.google.com/store/apps/details?id=com.facemap.app&referrer=${ref}`;
}

function renderTips() {
  if (!lastShape) return;
  $('tips').innerHTML = TIPS[who][lastShape].map(([h, p]) => `<div class="tip"><h3>${h}</h3><p>${p}</p></div>`).join('');
}

function renderResult(r) {
  lastShape = r.shape;
  $('result-icon').innerHTML = ICONS[r.shape];
  $('result-shape').textContent = `${NAMES[r.shape]} face`;
  const close = r.shares[r.runnerUp] >= 25;
  $('result-close').textContent = close
    ? `Close to ${NAMES[r.runnerUp].toLowerCase()} too, so the advice for both shapes applies.`
    : `Next closest: ${NAMES[r.runnerUp].toLowerCase()}.`;
  $('result-desc').textContent = DESCRIPTIONS[r.shape];
  const ranked = [...SHAPES].sort((a, b) => r.shares[b] - r.shares[a]);
  $('bars').innerHTML = ranked.map((s, i) => {
    const pct = Math.round(i === 0 ? r.confidence : r.shares[s]);
    return `<li class="${i === 0 ? 'top' : ''}"><span>${NAMES[s]}</span><span class="track"><span class="fill" data-w="${pct}"></span></span><span class="pct">${pct}%</span></li>`;
  }).join('');
  requestAnimationFrame(() => document.querySelectorAll('#bars .fill').forEach((el) => { el.style.width = `${el.dataset.w}%`; }));
  $('more-link').href = `/facemap/face-shape-guide#${r.shape}`;
  $('more-link').textContent = `Read the full guide for ${NAMES[r.shape].toLowerCase()} faces`;
  $('play-link').href = playUrl(r.shape);
  renderTips();
  resultEl.classList.add('on');
}

async function handleFile(file) {
  if (!file) return;
  resultEl.classList.remove('on');
  setStatus('Loading your photo…');
  let img;
  try { img = await loadImage(file); } catch { setStatus("That file couldn't be opened as a photo. Try a JPG or PNG.", true); return; }
  const ctx = drawPhoto(img);
  stage.classList.add('on', 'busy');
  setStatus('Measuring 468 points on your face…');
  let landmarker;
  try { landmarker = await getLandmarker(); } catch {
    stage.classList.remove('busy');
    setStatus('The face detector could not load. Check your connection and try again.', true);
    return;
  }
  let res;
  try { res = landmarker.detect(canvas); } catch {
    stage.classList.remove('busy');
    setStatus('Something went wrong reading this photo. Try another one.', true);
    return;
  }
  stage.classList.remove('busy');
  const faces = res.faceLandmarks || [];
  if (faces.length === 0) { setStatus('No face found. Use a front-facing photo where your whole face is visible and well lit.', true); return; }
  // Use the largest face if there are several.
  const toPx = (lm) => lm.map((p) => ({ x: p.x * canvas.width, y: p.y * canvas.height }));
  const all = faces.map(toPx);
  const area = (pts) => { const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y); return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)); };
  const pts = all.reduce((a, b) => (area(b) > area(a) ? b : a));
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  drawOverlay(ctx, pts);
  const r = classify(measure(pts));
  if (!r) { setStatus("We couldn't measure this face reliably. Try a straight-on photo with your head level and your jaw visible.", true); return; }
  setStatus(faces.length > 1 ? 'Done. More than one face was found, so we measured the largest one.' : 'Done. Measured on your device; nothing was uploaded.');
  renderResult(r);
  resultEl.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
}

for (const id of ['pick', 'selfie']) {
  $(id).addEventListener('change', (e) => { handleFile(e.target.files[0]); e.target.value = ''; });
}
document.querySelectorAll('.who button').forEach((b) => b.addEventListener('click', () => {
  who = b.dataset.who;
  document.querySelectorAll('.who button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  renderTips();
}));

// Exposed for local testing only.
window.__faceShape = { measure, classify };
