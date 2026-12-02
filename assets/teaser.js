// ─────────────────────────────────────────────
// 티저 애니메이션
// 0~3초   : 음영이 있는 아스키 꽃(칼라 릴리)이 바람에 좌우로 살랑 흔들림
// 3초~    : 꽃이 흐려지며 배경으로 물러남 (계속 흔들림)
//           하단 좌우에 분야 목록이 글자 스크램블로 나타남
// 6초~    : 가운데 문구 SOMETHING EXCITING IS COMING
//           가운데 단어는 EXCITING → CREATIVE → ••• 로 계속 바뀜
// 8.5초~  : 문구 아래에 연락처
//
// 글자는 index.html 의 data-t 값을 고치면 됩니다. 가운데 단어 목록은 아래 WORDS.
// 주소 뒤에 ?t=초 를 붙이면 그 시점의 화면을 볼 수 있습니다 (예: ?t=2, ?t=12).
// ─────────────────────────────────────────────
(() => {
  const WORDS = ["exciting", "creative", "•••"];
  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  // 밝음 → 짙음 순서의 문자 (점 하나부터 꽉 찬 글자까지)
  const RAMP = " .'`,:;-~=+<>icvxzrtfjoaeunsJ7YVZXUOQ0dbpqkhw#%8&$MW@";

  const T = {
    reveal: [0.0, 1.1],   // 꽃이 나타남
    fade: [3.0, 4.4],     // 꽃이 흐려짐
    fields: 3.4,          // 하단 목록 시작
    phrase: 5.8,          // 가운데 문구
    contact: 8.4,         // 연락처
    cycle: 10.4,          // 가운데 단어 바뀌기 시작
    slot: 2.8,            // 단어 하나가 머무는 시간
  };

  const pre = document.getElementById("flower");
  const params = new URLSearchParams(location.search);
  const fixedT = params.has("t") ? parseFloat(params.get("t")) : null;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const lerp = (a, b, k) => a + (b - a) * k;
  function hash(a, b = 0) {
    let h = (a * 374761393 + b * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  // ─────────────────────────────────────────────
  // 1) 꽃: 보이지 않는 캔버스에 명암(흰색 = 짙은 잉크)으로 그린 뒤 글자로 바꿈
  // ─────────────────────────────────────────────
  const off = document.createElement("canvas");
  const g = off.getContext("2d", { willReadFrequently: true });
  const SS = 2; // 한 글자 칸을 2×2 픽셀로 샘플링
  let W = 0, H = 0, cw = 6, ch = 10, cols = 0, rows = 0, U = 1, GRAIN;

  const ink = (v) => { const c = Math.round(clamp(v) * 255); return `rgb(${c},${c},${c})`; };

  // 꽃 배치 (화면 비율 기준). bx: 줄기 시작, hx/hy: 꽃 위치, s: 크기, tilt: 기울기, ph: 흔들림 위상
  const LAND = [
    { bx: 0.40, hx: 0.27, hy: 0.52, s: 0.26, tilt: -0.6, ph: 0.0 },
    { bx: 0.46, hx: 0.41, hy: 0.40, s: 0.29, tilt: -0.2, ph: 1.4 },
    { bx: 0.53, hx: 0.58, hy: 0.44, s: 0.28, tilt: 0.25, ph: 2.3 },
    { bx: 0.57, hx: 0.73, hy: 0.58, s: 0.24, tilt: 0.7, ph: 3.4 },
    { bx: 0.49, hx: 0.50, hy: 0.66, s: 0.16, tilt: 0.05, ph: 4.4, bud: true },
  ];
  const PORT = [
    { bx: 0.40, hx: 0.24, hy: 0.46, s: 0.29, tilt: -0.5, ph: 0.0 },
    { bx: 0.47, hx: 0.48, hy: 0.36, s: 0.31, tilt: -0.08, ph: 1.4 },
    { bx: 0.55, hx: 0.72, hy: 0.45, s: 0.27, tilt: 0.42, ph: 2.3 },
    { bx: 0.52, hx: 0.60, hy: 0.60, s: 0.19, tilt: 0.25, ph: 3.4, bud: true },
  ];
  const LEAVES = [
    { bx: 0.34, len: 0.42, dir: -1, w: 0.07, ph: 0.6 },
    { bx: 0.63, len: 0.38, dir: 1, w: 0.065, ph: 2.0 },
    { bx: 0.45, len: 0.30, dir: -1, w: 0.05, ph: 3.1 },
    { bx: 0.56, len: 0.27, dir: 1, w: 0.045, ph: 4.0 },
  ];

  // 바람: 느린 흔들림 + 짧은 살랑임
  const sway = (t, ph, amp = 1) =>
    amp * (0.075 * Math.sin((t / 3.4) * Math.PI * 2 + ph) + 0.025 * Math.sin((t / 1.25) * Math.PI * 2 + ph * 1.7));

  // 칼라 릴리 꽃잎(옆모습). 원점 = 꽃 밑동, 위쪽이 -y
  function spathe(s, bud) {
    const k = bud ? 0.55 : 1;
    // 바깥 꽃잎 (원통처럼 보이도록 좌우 그라디언트)
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(-0.32 * s, -0.22 * s, -0.56 * s * k, -0.66 * s, -0.44 * s * k, -1.0 * s);
    g.bezierCurveTo(-0.26 * s * k, -1.16 * s, 0.06 * s, -1.1 * s, 0.34 * s * k, -1.38 * s);
    g.bezierCurveTo(0.26 * s * k, -1.02 * s, 0.30 * s * k, -0.52 * s, 0.07 * s, 0);
    g.closePath();
    const lg = g.createLinearGradient(-0.5 * s * k, 0, 0.35 * s * k, 0);
    lg.addColorStop(0, ink(0.7));
    lg.addColorStop(0.26, ink(0.1));    // 빛 받는 면
    lg.addColorStop(0.5, ink(0.32));
    lg.addColorStop(0.8, ink(0.78));
    lg.addColorStop(1, ink(1));         // 그늘
    g.fillStyle = lg; g.fill();
    // 밑동 쪽은 더 짙게 (꽃받침으로 이어지는 그늘)
    const vg = g.createLinearGradient(0, 0, 0, -0.6 * s);
    vg.addColorStop(0, "rgba(255,255,255,0.55)");
    vg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = vg; g.fill();
    // 윤곽선
    g.strokeStyle = ink(0.95); g.lineWidth = 0.022 * s; g.stroke();
    if (bud) return;
    // 안쪽 (열린 목) — 가장 짙은 부분
    g.beginPath();
    g.moveTo(-0.44 * s, -1.0 * s);
    g.bezierCurveTo(-0.26 * s, -1.16 * s, 0.06 * s, -1.1 * s, 0.34 * s, -1.38 * s);
    g.bezierCurveTo(0.12 * s, -1.0 * s, -0.12 * s, -0.86 * s, -0.44 * s, -1.0 * s);
    g.closePath();
    const ig = g.createRadialGradient(-0.02 * s, -0.98 * s, 0.02 * s, -0.02 * s, -0.98 * s, 0.42 * s);
    ig.addColorStop(0, ink(1));
    ig.addColorStop(1, ink(0.7));
    g.fillStyle = ig; g.fill();
    // 꽃술
    g.lineCap = "round";
    g.strokeStyle = ink(0.42); g.lineWidth = 0.07 * s;
    g.beginPath(); g.moveTo(-0.04 * s, -0.9 * s); g.quadraticCurveTo(-0.02 * s, -1.05 * s, 0.03 * s, -1.16 * s); g.stroke();
    // 말린 꽃잎 가장자리 하이라이트
    g.strokeStyle = ink(0.12); g.lineWidth = 0.035 * s;
    g.beginPath(); g.moveTo(-0.44 * s, -1.0 * s);
    g.bezierCurveTo(-0.26 * s, -1.16 * s, 0.06 * s, -1.1 * s, 0.34 * s, -1.38 * s); g.stroke();
  }

  // 원통처럼 보이는 줄기
  function stem(x0, y0, cx, cy, x1, y1, w) {
    g.lineCap = "round";
    g.strokeStyle = ink(0.82); g.lineWidth = w;
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke();
    g.strokeStyle = ink(0.45); g.lineWidth = w * 0.32;
    g.beginPath(); g.moveTo(x0 - w * 0.2, y0); g.quadraticCurveTo(cx - w * 0.2, cy, x1 - w * 0.2, y1); g.stroke();
  }

  // 길쭉한 잎
  function leaf(L, t) {
    const a = sway(t, L.ph, 0.7);
    const x0 = L.bx * W, y0 = H + 10;
    const len = L.len * H, w = L.w * U;
    const tipX = x0 + L.dir * (0.28 * len) + Math.sin(a) * len * 0.9;
    const tipY = y0 - len * Math.cos(a * 0.5);
    const mx = lerp(x0, tipX, 0.35) - L.dir * w * 0.2, my = lerp(y0, tipY, 0.55);
    // 잎 두 면: 한쪽은 밝고 한쪽은 어두워서 접힌 것처럼 보임
    g.beginPath(); g.moveTo(x0 - w * 0.5, y0); g.quadraticCurveTo(mx - w, my, tipX, tipY); g.quadraticCurveTo(mx, my, x0, y0); g.closePath();
    g.fillStyle = ink(L.dir < 0 ? 0.55 : 0.85); g.fill();
    g.beginPath(); g.moveTo(x0 + w * 0.5, y0); g.quadraticCurveTo(mx + w, my, tipX, tipY); g.quadraticCurveTo(mx, my, x0, y0); g.closePath();
    g.fillStyle = ink(L.dir < 0 ? 0.85 : 0.5); g.fill();
  }

  function drawFlower(t) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = "#000"; g.fillRect(0, 0, off.width, off.height);
    g.setTransform(SS / cw, 0, 0, SS / ch, 0, 0); // 화면 픽셀 좌표로 그림
    const F = W < H ? PORT : LAND;
    LEAVES.forEach((L) => leaf(L, t));
    F.forEach((f) => {
      const a = sway(t, f.ph);
      const x0 = f.bx * W, y0 = H + 20;
      const len = y0 - f.hy * H;
      const hx = f.hx * W + Math.sin(a) * len * 0.55;
      const hy = f.hy * H + (1 - Math.cos(a)) * len * 0.3;
      const cx = lerp(x0, hx, 0.15), cy = lerp(y0, hy, 0.55);
      const s = f.s * U;
      stem(x0, y0, cx, cy, hx, hy + 0.02 * s, 0.055 * s);
      g.save();
      g.translate(hx, hy);
      g.rotate(f.tilt + a * 1.6);
      spathe(s, f.bud);
      g.restore();
    });
  }

  function toAscii(t) {
    drawFlower(t);
    const data = g.getImageData(0, 0, off.width, off.height).data;
    const ow = off.width;
    const rev = ease(prog(t, T.reveal[0], T.reveal[1]));
    const n = RAMP.length - 1;
    let out = "";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let v = 0;
        for (let dy = 0; dy < SS; dy++) for (let dx = 0; dx < SS; dx++) v += data[((r * SS + dy) * ow + c * SS + dx) * 4];
        v = v / (SS * SS * 255);
        const i = r * cols + c;
        // 판화 같은 결: 칸마다 고정된 미세한 차이
        v = v * (0.9 + 0.2 * GRAIN[i]);
        // 나타날 때: 아래에서 위로, 칸마다 다른 시간에
        if (rev < 1 && GRAIN[i] * 0.35 + (1 - r / rows) * 0.65 > rev) v = 0;
        out += v < 0.06 ? " " : RAMP[Math.min(n, Math.round(v * n))];
      }
      out += "\n";
    }
    pre.textContent = out;
    // 흐려지며 배경으로
    const f = ease(prog(t, T.fade[0], T.fade[1]));
    pre.style.opacity = lerp(1, 0.26, f).toFixed(3);
    pre.style.filter = f > 0.01 ? `blur(${(f * 1.6).toFixed(2)}px)` : "";
  }

  function layout() {
    W = innerWidth; H = innerHeight;
    const probe = document.createElement("span");
    probe.textContent = "M".repeat(20);
    pre.textContent = ""; pre.append(probe);
    cw = probe.getBoundingClientRect().width / 20 || 6;
    probe.remove();
    ch = parseFloat(getComputedStyle(pre).lineHeight) || 10;
    cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
    off.width = cols * SS; off.height = rows * SS;
    U = W < H ? Math.min(W * 1.05, H * 0.55) : Math.min(W * 0.6, H * 0.85);
    GRAIN = new Float32Array(cols * rows);
    for (let i = 0; i < GRAIN.length; i++) GRAIN[i] = hash(i, 5);
  }

  // ─────────────────────────────────────────────
  // 2) 글자 스크램블
  // ─────────────────────────────────────────────
  function scramble(from, to, t0, t1, t, seed) {
    if (t <= t0) return from;
    if (t >= t1) return to;
    const n = Math.max(from.length, to.length);
    const tick = Math.floor(t * 14);
    let s = "";
    for (let i = 0; i < n; i++) {
      const lock = t0 + (t1 - t0) * (0.2 + 0.5 * (i / n) + 0.3 * hash(seed, i));
      if (t >= lock) s += to[i] || "";
      else if (to[i] === " ") s += " ";
      else s += GLYPHS[(hash(seed * 7 + i, tick) * GLYPHS.length) | 0];
    }
    return s;
  }

  const fields = [...document.querySelectorAll(".fields li")];
  const phrase = [...document.querySelectorAll(".phrase span")];
  const contact = [...document.querySelectorAll(".contact [data-t]")];

  function set(el, s) { if (el.textContent !== s) el.textContent = s; }

  function midWord(t) {
    if (t < T.cycle) return scramble("", WORDS[0], T.phrase + 0.1, T.phrase + 1.4, t, 21);
    const k = Math.floor((t - T.cycle) / T.slot);
    const from = WORDS[k % WORDS.length], to = WORDS[(k + 1) % WORDS.length];
    const t0 = T.cycle + k * T.slot;
    return scramble(from, to, t0, t0 + 0.9, t, 30 + (k % 7));
  }

  function drawText(t) {
    fields.forEach((el, i) => set(el, scramble("", el.dataset.t, T.fields + i * 0.18, T.fields + 1.3 + i * 0.18, t, 100 + i)));
    phrase.forEach((el, i) => set(el, i === 1 ? midWord(t) : scramble("", el.dataset.t, T.phrase + i * 0.1, T.phrase + 1.4 + i * 0.1, t, 200 + i)));
    contact.forEach((el, i) => set(el, scramble("", el.dataset.t, T.contact + i * 0.15, T.contact + 1.2 + i * 0.15, t, 300 + i)));
  }

  function render(t) { toAscii(t); drawText(t); }

  function start() {
    layout();
    if (fixedT !== null || reduce) { render(fixedT !== null ? fixedT : 12); return; }
    const t0 = performance.now();
    let last = 0;
    function tick(now) {
      requestAnimationFrame(tick);
      if (document.hidden || now - last < 1000 / 30 - 1) return; // 초당 30번
      last = now;
      render((now - t0) / 1000);
    }
    requestAnimationFrame(tick);
  }

  // 글꼴이 다 불러와진 뒤에 글자 크기를 재야 칸이 맞음
  const fontReady = document.fonts
    ? Promise.race([
        Promise.all([document.fonts.load('10px "IBM Plex Mono"'), document.fonts.load('500 10px "IBM Plex Mono"')]),
        new Promise((r) => setTimeout(r, 1500)),
      ]).catch(() => {})
    : Promise.resolve();
  fontReady.then(start);

  let rt, lastW = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === lastW && innerWidth < 760) return; // 휴대폰 주소창 높이 변화는 무시
    lastW = innerWidth;
    clearTimeout(rt); rt = setTimeout(layout, 150);
  });
})();
