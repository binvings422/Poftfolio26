// ─────────────────────────────────────────────
// 티저 애니메이션 (약 16초 반복)
// 1) 가운데를 기준으로 좌우 대칭인 흰 막대들이 세 줄로 넓어졌다 좁아짐
// 2) 막대가 가운데로 모여 사라지면, 작은 고정폭 글자가 스크램블되며 문구가 됨
//    양쪽으로 흩어진 단어 → 가운데 한 줄로 모임 → 가운데 단어가 바뀜
//
// 문구를 바꾸려면 LINE1, WORDS, LINE3 만 고치면 됩니다.
// 주소 뒤에 ?t=초 를 붙이면 그 시점에서 멈춘 화면을 볼 수 있습니다 (예: ?t=9).
// ─────────────────────────────────────────────
(() => {
  const LINE1 = "Something";
  const WORDS = ["exciting", "creative", "•••"];
  const LINE3 = "is coming";
  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

  // 시간표 (초)
  const BAR_START = 0.3, BAR_STEP = 0.85, BAR_KEYS = 7;   // 막대: 0.85초마다 다음 모양으로
  const T = {
    in0: 5.7, in1: 7.3,     // 글자 등장 (흩어진 상태)
    mv0: 8.2, mv1: 9.3,     // 가운데 한 줄로 모임
    w2: 10.7,               // creative
    w3: 12.9,               // •••
    out0: 15.0, out1: 15.8, // 사라짐
  };
  const LOOP = 16.4;

  const canvas = document.getElementById("shapes");
  const ctx = canvas.getContext("2d");
  const spans = [...document.querySelectorAll("#words span")];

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

  // ── 1) 대칭 막대
  // 세 줄(위/가운데/아래), 줄마다 가장자리 8개 → 4개의 막대 (넓은 면 + 가는 선)
  const BANDS = [[0, 0.31], [0.31, 0.64], [0.64, 1]];
  const EDGES = 8;
  const KEYS = BANDS.map((_, b) => {
    const keys = [];
    for (let k = 0; k < BAR_KEYS; k++) {
      if (k === 0 || k === BAR_KEYS - 1) { keys.push(new Array(EDGES).fill(0)); continue; } // 처음·끝은 가운데 한 점
      const gaps = [];
      for (let i = 0; i < EDGES; i++) {
        const r = hash(b * 100 + k, i);
        gaps.push(i % 2 === 1 && r < 0.5 ? 0.004 + r * 0.012 : 0.03 + r * 0.2); // 일부 막대는 가는 선
      }
      const total = gaps.reduce((a, g) => a + g, 0);
      const span = 0.35 + 0.75 * hash(b * 100 + k, 99) * (k / (BAR_KEYS - 1) < 0.5 ? 1 : 1);
      let acc = 0;
      keys.push(gaps.map((g) => (acc += g) / total * span));
    }
    return keys;
  });

  function edgesAt(b, t) {
    const local = (t - BAR_START - b * 0.1) / BAR_STEP; // 줄마다 조금씩 늦게 → 계단처럼 움직임
    if (local <= 0) return KEYS[b][0];
    if (local >= BAR_KEYS - 1) return KEYS[b][BAR_KEYS - 1];
    const k = Math.floor(local);
    const f = ease(clamp((local - k) / 0.7)); // 0.7 동안 움직이고 잠깐 멈춤
    return KEYS[b][k].map((v, i) => lerp(v, KEYS[b][k + 1][i], f));
  }

  let W = 0, H = 0, dpr = 1, cw = 8;
  function drawBars(t) {
    ctx.clearRect(0, 0, W, H);
    if (t > BAR_START + BAR_STEP * (BAR_KEYS - 1) + 0.4) return;
    ctx.fillStyle = "#fff";
    const half = W / 2;
    // 위아래 작은 글자와 겹치지 않도록 여백을 두고 그림
    const pad = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--pad")) || 24;
    const M = pad * 2 + 12, AH = H - M * 2;
    BANDS.forEach(([y0, y1], b) => {
      const e = edgesAt(b, t);
      const top = Math.round(M + y0 * AH), h = Math.round(M + y1 * AH) - top;
      for (let i = 0; i < EDGES; i += 2) {
        const a = e[i] * half, z = e[i + 1] * half;
        const w = Math.max(z - a, 0);
        if (w < 0.3) continue;
        ctx.fillRect(half + a, top, w, h);   // 오른쪽
        ctx.fillRect(half - z, top, w, h);   // 왼쪽 (거울)
      }
    });
  }

  // ── 2) 글자 스크램블
  function scramble(from, to, t0, t1, t, seed) {
    if (t <= t0) return from;
    if (t >= t1) return to;
    const n = Math.max(from.length, to.length);
    const tick = Math.floor(t * 14); // 초당 14번 글자가 바뀜
    let s = "";
    for (let i = 0; i < n; i++) {
      // 왼쪽부터 대략 순서대로, 약간씩 어긋나게 잠김
      const lock = t0 + (t1 - t0) * (0.2 + 0.5 * (i / n) + 0.3 * hash(seed, i));
      if (t >= lock) s += to[i] || "";
      else s += GLYPHS[(hash(seed * 7 + i, tick) * GLYPHS.length) | 0];
    }
    return s;
  }

  function texts(t) {
    const [a, b, c] = WORDS;
    let l1, l2, l3;
    if (t < T.out0) {
      l1 = scramble("", LINE1, T.in0, T.in1, t, 1);
      l3 = scramble("", LINE3, T.in0 + 0.15, T.in1 + 0.15, t, 3);
      if (t < T.w2) l2 = scramble("", a, T.in0 + 0.08, T.in1 + 0.08, t, 2);
      else if (t < T.w3) l2 = scramble(a, b, T.w2, T.w2 + 0.9, t, 22);
      else l2 = scramble(b, c, T.w3, T.w3 + 0.9, t, 32);
    } else {
      l1 = scramble(LINE1, "", T.out0, T.out1, t, 11);
      l2 = scramble(c, "", T.out0 + 0.05, T.out1, t, 12);
      l3 = scramble(LINE3, "", T.out0 + 0.1, T.out1, t, 13);
    }
    return [l1, l2, l3];
  }

  // 가운데 단어 길이 (자리 계산용, 바뀔 때 부드럽게)
  function midLen(t) {
    const L = WORDS.map((w) => w.length);
    if (t < T.w2) return L[0];
    if (t < T.w3) return lerp(L[0], L[1], ease(prog(t, T.w2, T.w2 + 0.9)));
    return lerp(L[1], L[2], ease(prog(t, T.w3, T.w3 + 0.9)));
  }

  function drawWords(t) {
    const tx = texts(t);
    const pad = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--pad")) || 24;
    const L0 = LINE1.length, L2 = LINE3.length, L1 = midLen(t);
    // A: 화면 양끝과 가운데로 흩어짐 / B: 가운데 한 줄
    const A = [pad, W / 2 - (L1 * cw) / 2, W - pad - L2 * cw];
    const total = (L0 + 1 + L1 + 1 + L2) * cw;
    const x0 = W / 2 - total / 2;
    const B = [x0, x0 + (L0 + 1) * cw, x0 + (L0 + L1 + 2) * cw];
    const m = ease(prog(t, T.mv0, T.mv1));
    spans.forEach((el, i) => {
      if (el.textContent !== tx[i]) el.textContent = tx[i];
      // 모일 때 단어마다 시간차
      const mi = ease(prog(t, T.mv0 + i * 0.06, T.mv1 + i * 0.06));
      el.style.transform = `translate(${lerp(A[i], B[i], i === 1 ? m : mi).toFixed(1)}px, -50%)`;
    });
  }

  function layout() {
    W = innerWidth; H = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const probe = spans[0], keep = probe.textContent;
    probe.textContent = "M".repeat(20);
    cw = probe.getBoundingClientRect().width / 20 || 8;
    probe.textContent = keep;
  }

  function render(t) { drawBars(t); drawWords(t); }

  layout();

  if (fixedT !== null || reduce) {
    render(fixedT !== null ? fixedT % LOOP : T.mv1 + 0.5);
    return;
  }

  const start = performance.now();
  function tick(now) {
    if (!document.hidden) render(((now - start) / 1000) % LOOP);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  let rt, lastW = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === lastW && innerWidth < 760) return; // 휴대폰 주소창 높이 변화는 무시
    lastW = innerWidth;
    clearTimeout(rt); rt = setTimeout(layout, 150);
  });
})();
