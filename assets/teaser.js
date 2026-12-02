// ─────────────────────────────────────────────
// 티저 애니메이션
// 1) 기하학 도형 그리드가 나타나고 돌고 바뀌다가 점으로 줄어듦
// 2) 화면 가득 알아볼 수 없는 고정폭 문자 → 문구가 한 글자씩 잠기며 나타남
// 3) 가운데 단어가 EXCITING → CREATIVE → ••• 로 스크램블 전환, 다시 처음부터 반복
//
// 문구를 바꾸려면 아래 LINE1, WORDS, LINE3 만 고치면 됩니다.
// 주소 뒤에 ?t=초 를 붙이면 그 시점에서 멈춘 화면을 볼 수 있습니다 (예: ?t=9).
// ─────────────────────────────────────────────
(() => {
  const LINE1 = "Something";
  const WORDS = ["exciting", "creative", "•••"];
  const LINE3 = "is coming";

  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=-_/\\<>[]{}?!@$§¶:;~^|";

  // 시간표 (초)
  const T = {
    line: 0.2,      // 가로선 그리기 시작
    grid: 0.7,      // 도형 등장
    shrink: 3.7,    // 도형 → 점
    burst: 4.5,     // 문자 폭발
    lock: 7.4,      // 문구가 다 잠기는 시간
    w2: 10.0,       // creative 로
    w3: 13.0,       // ••• 로
    out: 16.2,      // 흩어지기 시작
    end: 17.6,      // 다음 루프
  };
  const LOOP = T.end;

  const canvas = document.getElementById("shapes");
  const ctx = canvas.getContext("2d");
  const noiseEl = document.getElementById("noise");
  const lines = [...document.querySelectorAll(".phrase .line")];

  const params = new URLSearchParams(location.search);
  const fixedT = params.has("t") ? parseFloat(params.get("t")) : null;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ── 유틸
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const easeIn = (x) => x * x * x;
  const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const backOut = (x) => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  function hash(a, b = 0) { // 0~1 고정 난수
    let h = (a * 374761393 + b * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  const rnd = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];

  // ── 크기
  let W = 0, H = 0, dpr = 1, cells = [], cell = 0, nCols = 0, nRows = 0, charW = 7, charH = 12;

  function layout() {
    W = innerWidth; H = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 도형 격자: 세로 화면 3열, 가로 화면은 높이 3.2칸 기준
    const cols = W < H ? 3 : Math.max(4, Math.round(W / (H / 3.2)));
    cell = W / cols;
    const rows = Math.ceil(H / cell);
    const offY = (H - rows * cell) / 2;
    cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      cells.push({
        x: (c + 0.5) * cell, y: offY + (r + 0.5) * cell, i,
        delay: hash(i, 1) * 0.9,
        kind: (hash(i, 2) * 7) | 0,
        rot: ((hash(i, 3) * 4) | 0) * Math.PI / 2,
        spin: hash(i, 4) < 0.5 ? 1 : -1,
      });
    }

    // 문자 격자
    const probe = document.createElement("span");
    probe.textContent = "M".repeat(20);
    noiseEl.textContent = ""; noiseEl.append(probe);
    charW = probe.getBoundingClientRect().width / 20 || 7;
    probe.remove();
    charH = parseFloat(getComputedStyle(noiseEl).lineHeight) || 12;
    nCols = Math.ceil(W / charW); nRows = Math.ceil(H / charH);
  }

  // ── 1) 도형
  function drawShape(kind, s) {
    ctx.beginPath();
    switch (kind) {
      case 0: ctx.arc(0, 0, s, 0, Math.PI * 2); ctx.fill(); break;                       // 원
      case 1: ctx.rect(-s, -s, s * 2, s * 2); ctx.fill(); break;                          // 사각형
      case 2: ctx.moveTo(-s, s); ctx.lineTo(s, s); ctx.lineTo(-s, -s); ctx.closePath(); ctx.fill(); break; // 직각삼각형
      case 3: ctx.arc(0, s, s * 1.0, Math.PI, 0); ctx.closePath(); ctx.fill(); break;        // 반원
      case 4: ctx.moveTo(-s, s); ctx.arc(-s, s, s * 2, -Math.PI / 2, 0); ctx.closePath(); ctx.fill(); break; // 사분원
      case 5: ctx.lineWidth = s * 0.28; ctx.arc(0, 0, s * 0.86, 0, Math.PI * 2); ctx.stroke(); break;        // 링
      case 6: { const w = s * 0.34; ctx.rect(-s, -w, s * 2, w * 2); ctx.rect(-w, -s, w * 2, s * 2); ctx.fill(); break; } // 십자
    }
  }

  function drawShapes(t) {
    ctx.clearRect(0, 0, W, H);
    if (t > T.burst + 0.05) return;
    ctx.fillStyle = ctx.strokeStyle = "#fff";

    // 시작: 가운데 가로선이 그어졌다가 사라짐
    const lp = easeInOut(prog(t, T.line, T.grid + 0.3));
    const lf = 1 - prog(t, T.grid + 0.3, T.grid + 0.8);
    if (lp > 0 && lf > 0) {
      ctx.globalAlpha = lf;
      ctx.fillRect(0, H / 2 - 1, W * lp, 2);
      ctx.globalAlpha = 1;
    }

    const shrink = easeIn(prog(t, T.shrink, T.burst));
    for (const c of cells) {
      const a = prog(t, T.grid + c.delay, T.grid + c.delay + 0.55);
      if (a <= 0) continue;
      // 0.45초 박자마다 일부 칸은 모양이 바뀌고, 모든 칸이 90도씩 돌아감
      const beat = Math.max(0, (t - T.grid) / 0.45);
      const b = Math.floor(beat), bf = easeInOut(clamp((beat - b) / 0.5));
      let kind = c.kind;
      for (let k = 1; k <= b; k++) if (hash(c.i, 10 + k) < 0.35) kind = (kind + 1 + ((hash(c.i, 40 + k) * 5) | 0)) % 7;
      const rot = c.rot + c.spin * (b + bf) * Math.PI / 2;
      let s = cell * 0.36 * backOut(a);
      // 줄어들기: 점이 되면서 살짝 가운데로 모임
      s = s * (1 - shrink) + cell * 0.035 * shrink;
      const pull = shrink * 0.18;
      ctx.save();
      ctx.translate(c.x + (W / 2 - c.x) * pull, c.y + (H / 2 - c.y) * pull);
      ctx.rotate(rot * (1 - shrink));
      drawShape(shrink > 0.85 ? 0 : kind, s);
      ctx.restore();
    }
  }

  // ── 2) 문자 노이즈
  let noiseCache = "", noiseFrame = -1;
  function noiseDensity(t) {
    if (t < T.burst) return 0;
    let d = 1 - easeOut(prog(t, T.burst + 0.2, T.lock)) * 0.97;       // 1 → 0.03
    d = Math.max(d, 0.35 * burstAt(t, T.w2) + 0.35 * burstAt(t, T.w3)); // 단어 바뀔 때 잠깐 다시 일어남
    d = Math.max(d, easeIn(prog(t, T.out, T.end - 0.35)));            // 끝: 다시 가득
    d *= 1 - prog(t, T.end - 0.3, T.end);                             // 루프 직전 비움
    return d;
  }
  function burstAt(t, at) { return Math.max(0, 1 - Math.abs(t - at - 0.3) / 0.7); }

  function drawNoise(t, frame) {
    const d = noiseDensity(t);
    if (d <= 0.001) { if (noiseCache) { noiseCache = ""; noiseEl.textContent = ""; } return; }
    if (frame === noiseFrame) return;
    noiseFrame = frame;
    let out = "";
    for (let r = 0; r < nRows; r++) {
      // 줄마다 밀도를 다르게 → 가로 띠처럼 보이는 글리치
      const rowD = d * (0.55 + 0.9 * hash(r, frame % 997));
      for (let c = 0; c < nCols; c++) out += Math.random() < rowD ? rnd() : " ";
      out += "\n";
    }
    noiseCache = out;
    noiseEl.textContent = out;
  }

  // ── 3) 문구 스크램블
  // from → to 로, 글자마다 다른 시간에 잠김
  function scramble(from, to, t0, t1, t, seed) {
    if (t <= t0) return from;
    if (t >= t1) return to;
    const n = Math.max(from.length, to.length);
    let s = "";
    for (let i = 0; i < n; i++) {
      const lock = t0 + (t1 - t0) * (0.25 + 0.75 * hash(seed, i));
      if (t >= lock) s += to[i] || "";
      else s += Math.random() < 0.12 ? " " : rnd();
    }
    return s;
  }

  function lineText(t) {
    const ws = WORDS;
    // 첫·셋째 줄
    let l1, l3;
    if (t < T.burst) l1 = l3 = "";
    else if (t < T.out) {
      l1 = scramble("", LINE1, T.burst, T.lock - 0.4, t, 1);
      l3 = scramble("", LINE3, T.burst + 0.3, T.lock, t, 3);
    } else {
      l1 = scramble(LINE1, "", T.out, T.end - 0.4, t, 11);
      l3 = scramble(LINE3, "", T.out + 0.1, T.end - 0.3, t, 13);
    }
    // 가운데 단어
    let l2;
    if (t < T.burst) l2 = "";
    else if (t < T.w2) l2 = scramble("", ws[0], T.burst + 0.15, T.lock - 0.2, t, 2);
    else if (t < T.w3) l2 = scramble(ws[0], ws[1], T.w2, T.w2 + 1.1, t, 22);
    else if (t < T.out) l2 = scramble(ws[1], ws[2], T.w3, T.w3 + 1.1, t, 32);
    else l2 = scramble(ws[2], "", T.out, T.end - 0.4, t, 42);
    return [l1, l2, l3];
  }

  function glitchAmount(t) {
    return Math.max(
      1 - prog(t, T.burst, T.lock),          // 처음 나타날 때 가장 세게
      burstAt(t, T.w2) * 0.6, burstAt(t, T.w3) * 0.6,
      prog(t, T.out, T.end) * 0.8,
    ) * (t >= T.burst ? 1 : 0);
  }

  function drawPhrase(t) {
    const txt = lineText(t);
    const g = glitchAmount(t);
    lines.forEach((el, i) => {
      if (el.textContent !== txt[i]) el.textContent = txt[i];
      if (g > 0.02 && Math.random() < 0.7) {
        const dx = (Math.random() - 0.5) * g * W * 0.22;
        const sy = 1 + (Math.random() < 0.25 ? (Math.random() * 1.6 * g) : 0);
        el.style.transform = `translateX(${dx.toFixed(1)}px) scaleY(${sy.toFixed(2)})`;
      } else el.style.transform = "";
    });
  }

  // 화면 반전 깜빡임 (짧게, 몇 번만)
  const FLASHES = [T.burst, T.w2 + 0.05, T.w3 + 0.05];
  function drawFlash(t) {
    const on = FLASHES.some((f) => t >= f && t < f + 0.06);
    document.body.classList.toggle("flash", on);
  }

  // ── 루프
  function render(t, frame) {
    drawShapes(t);
    drawNoise(t, frame);
    drawPhrase(t);
    drawFlash(t);
  }

  layout();

  if (fixedT !== null || reduce) {
    render(fixedT !== null ? fixedT % LOOP : T.lock + 1, 1);
    document.body.classList.remove("flash");
    lines.forEach((el) => (el.style.transform = ""));
    return;
  }

  let start = performance.now(), last = 0, frame = 0;
  const STEP = 1000 / 30;
  function tick(now) {
    requestAnimationFrame(tick);
    if (document.hidden || now - last < STEP - 1) return;
    last = now; frame++;
    render(((now - start) / 1000) % LOOP, frame);
  }
  requestAnimationFrame(tick);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) last = 0; });

  let rt, lastW = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === lastW && innerWidth < 760) return; // 휴대폰 주소창 높이 변화는 무시
    lastW = innerWidth;
    clearTimeout(rt); rt = setTimeout(layout, 150);
  });
})();
