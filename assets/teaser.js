// ─────────────────────────────────────────────
// 티저 애니메이션: 서로 맞물려 도는 톱니바퀴 (특허 도면 같은 선화)
//
// 0~3초   : 팔각 격자, 톱니바퀴, 신경망 같은 선, 도면 번호가 선으로 그려지며 등장
//           톱니는 실제로 이가 맞물리도록 계산되어 하나가 돌면 전체가 같이 돎
// 3초~    : 장치는 계속 돌고 살짝 옅어짐
//           하단 좌우 분야 목록 → 가운데 문구 → 연락처가 글자 스크램블로 등장
//
// 휴대폰(세로)은 390×844, PC(가로)는 1440×900 기준 배치로 화면을 채움.
// 글자는 index.html 의 data-t 값을 고치면 됩니다. 번갈아 나오는 문장은 아래 LINES.
// 주소 뒤에 ?t=초 를 붙이면 그 시점의 화면을 볼 수 있습니다 (예: ?t=2, ?t=12).
// ─────────────────────────────────────────────
(() => {
  // 번갈아 나오는 문장 (Assembling 뒤 단어만 바뀜)
  const LINES = ["Something is in the works", "All parts are moving...", "Assembling ideas", "Assembling identities", "Assembling visual systems"];
  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  // 기본은 흰 배경 + 회색. 다른 색은 ?theme=red|green|cobalt|paper|black
  const inkParam = new URLSearchParams(location.search).get("ink");
  if (inkParam) document.body.dataset.ink = inkParam;
  // 메인 문구 고정폭 버전: ?type=mono
  const typeParam = new URLSearchParams(location.search).get("type");
  if (typeParam) document.body.dataset.type = typeParam;
  const inkText = new URLSearchParams(location.search).get("inktext");
  if (inkText) document.body.dataset.inktext = inkText;
  // 색 조합 시안: ?theme=green | cobalt | paper | black
  const themeParam = new URLSearchParams(location.search).get("theme");
  if (themeParam) document.body.dataset.theme = themeParam;
  // 배경 시안: ?bg=white (그라디언트 없이 흰색) | citrus (연한 라임·살구·주황)
  const BG = new URLSearchParams(location.search).get("bg") || "";
  let INK = getComputedStyle(document.body).getPropertyValue("--ink").trim() || "#8a8a8a";
  const MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';

  const T = {
    build: [0.0, 3.0],    // 선이 그려지는 구간
    dim: [3.2, 4.4],      // 장치가 옅어지는 구간
    fields: 3.2,          // 분야가 가운데에 하나씩 쌓이며 등장
    spread: [5.5, 6.7],   // 분야가 각자 모서리로 이동
    phrase: 6.9,          // 가운데 문구
    contact: 9.0,         // 연락처
    cycle: 11.0,          // 문장 바뀌기 시작
    slot: 3.0,
  };

  const stage = document.getElementById("stage");
  const canvas = document.getElementById("gears");
  let ctx = canvas.getContext("2d");
  const params = new URLSearchParams(location.search);
  const fixedT = params.has("t") ? parseFloat(params.get("t")) : null;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const TAU = Math.PI * 2, RAD = Math.PI / 180;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const lerp = (a, b, k) => a + (b - a) * k;
  function hash(a, b = 0) {
    let h = (a * 374761393 + b * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  // ─────────────────────────────────────────────
  // 1) 기어열 설계 (390×844 기준 좌표)
  //    mesh: 맞물리는 바퀴와 방향(도). on: 같은 축에 붙은 바퀴(같이 돎)
  // ─────────────────────────────────────────────
  let MOD = 2.3; // 이 크기 (모든 바퀴 공통이라 서로 맞물림). PC 배치는 3.2
  const SPEC = [
    { id: "A", N: 100, x: 284, y: 150, w: 0.09, style: "spoke", spokes: 6, dial: true, label: 2 },
    { id: "K", N: 22, mesh: "A", ang: -28, style: "plain", label: 9 },
    { id: "B", N: 20, mesh: "A", ang: 196, style: "plain", label: 4 },
    { id: "B2", N: 54, on: "B", style: "window", label: 3 },
    { id: "C", N: 14, mesh: "B2", ang: 118, style: "plain" },
    { id: "C2", N: 46, on: "C", style: "disc", label: 13 },
    { id: "D", N: 26, mesh: "C2", ang: 64, style: "spoke", spokes: 5, label: 16 },
    { id: "E", N: 34, mesh: "A", ang: 102, style: "disc", label: 6 },
    { id: "E2", N: 12, on: "E", style: "plain" },
    { id: "F", N: 66, mesh: "E2", ang: 72, style: "spoke", spokes: 5, label: 20 },
    { id: "L", N: 28, mesh: "F", ang: 8, style: "spoke", spokes: 4, label: 22 },
    { id: "G", N: 18, mesh: "F", ang: 152, style: "plain" },
    { id: "G2", N: 52, on: "G", style: "window", label: 14 },
    { id: "H", N: 22, mesh: "G2", ang: 104, style: "plain" },
    { id: "H2", N: 72, on: "H", style: "spoke", spokes: 6, label: 30, dial: true },
    { id: "I", N: 16, mesh: "H2", ang: 18, style: "plain", label: 34 },
    { id: "I2", N: 40, on: "I", style: "disc" },
    { id: "J", N: 38, mesh: "H2", ang: 212, style: "disc", label: 33 },
    { id: "M", N: 24, mesh: "J", ang: 120, style: "spoke", spokes: 4 },
    // 아래쪽 두 번째 장치 (밸런스 휠 쪽)
    { id: "N", N: 58, x: 92, y: 716, w: -0.16, style: "window", label: 40 },
    { id: "O", N: 16, mesh: "N", ang: -30, style: "plain" },
    { id: "O2", N: 40, on: "O", style: "spoke", spokes: 5, label: 42 },
    { id: "P", N: 22, mesh: "N", ang: 205, style: "disc", label: 44 },
    { id: "Q", N: 30, mesh: "N", ang: 95, style: "spoke", spokes: 4 },
  ];

  // 간소화: 아래 목록에 있는 바퀴만 그림 (지우거나 다시 넣어 개수 조절)
  const USE = ["A", "K", "B", "B2", "E", "E2", "F", "L", "N", "P"];

  // PC(가로 화면) 배치: 1440×900 기준. 오른쪽 위 큰 장치, 왼쪽 아래 작은 장치,
  // 가운데 아래 밸런스 휠. 왼쪽 가운데(문구 자리)는 비워 둠
  const SPEC_WIDE = [
    { id: "A", N: 100, x: 1060, y: 250, w: 0.09, style: "spoke", spokes: 6, dial: true, label: 2 },
    { id: "K", N: 22, mesh: "A", ang: -20, style: "plain", label: 9 },
    { id: "B", N: 20, mesh: "A", ang: 172, style: "plain", label: 4 },
    { id: "B2", N: 54, on: "B", style: "window", label: 3 },
    { id: "C", N: 14, mesh: "B2", ang: 122, style: "plain" },
    { id: "C2", N: 46, on: "C", style: "disc", label: 13 },
    { id: "E", N: 34, mesh: "A", ang: 95, style: "disc", label: 6 },
    { id: "E2", N: 12, on: "E", style: "plain" },
    { id: "F", N: 66, mesh: "E2", ang: 60, style: "spoke", spokes: 5, label: 20 },
    { id: "L", N: 28, mesh: "F", ang: 0, style: "spoke", spokes: 4, label: 22 },
    { id: "N", N: 58, x: 500, y: 770, w: -0.16, style: "window", label: 40 },
    { id: "P", N: 22, mesh: "N", ang: 205, style: "disc", label: 44 },
    { id: "Q", N: 30, mesh: "N", ang: -40, style: "spoke", spokes: 4 },
  ];
  const USE_WIDE = SPEC_WIDE.map((g) => g.id);

  // 화면 비율에 따라 배치를 고름 (세로: 휴대폰, 가로: PC)
  const LAYOUTS = {
    tall: {
      DW: 390, DH: 844, MOD: 2.3, spec: SPEC, use: USE,
      bal: { x: 304, y: 748, r: 44 }, fig: [16, 100],
      nodes: [-10, 300, 250, 380], crosses: [20, 340, 250, 420], dots: [20, 160, 640], link: 170,
    },
    wide: {
      DW: 1440, DH: 900, MOD: 3.2, spec: SPEC_WIDE, use: USE_WIDE,
      bal: { x: 830, y: 720, r: 58 }, fig: [40, 110],
      nodes: [260, 540, 120, 420], crosses: [60, 1340, 130, 700], dots: [80, 260, 690], link: 230,
    },
  };
  let MODE = "tall", L0 = LAYOUTS.tall;

  function buildGears() {
    const map = {}, list = [];
    for (const s of L0.spec.filter((g) => L0.use.includes(g.id))) {
      const g = { ...s, r: (MOD * s.N) / 2 };
      if (s.mesh) {
        const p = map[s.mesh];
        const th = s.ang * RAD, d = p.r + g.r;
        g.x = p.x + Math.cos(th) * d; g.y = p.y + Math.sin(th) * d;
        g.w = (-p.w * p.N) / g.N;
        // 이와 홈이 정확히 맞물리도록 시작 각도 계산
        g.phi0 = th + Math.PI + (p.N / g.N) * (th - p.phi0) - Math.PI / g.N;
      } else if (s.on) {
        const p = map[s.on];
        g.x = p.x; g.y = p.y; g.w = p.w; g.phi0 = p.phi0 + 0.3;
        g.compound = true;
      } else {
        g.phi0 = 0;
      }
      g.appear = 0.15 + hash(list.length, 3) * 1.4; // 등장 시간
      map[g.id] = g; list.push(g);
    }
    // 큰 바퀴를 먼저 그리고 작은 바퀴를 위에
    return list.sort((a, b) => b.r - a.r);
  }
  let GEARS = [], BAL = L0.bal;
  function buildScene() {
    MOD = L0.MOD; BAL = L0.bal;
    GEARS = buildGears();
    const [nx, nw, ny, nh] = L0.nodes, [cx0, cw, cy0, ch] = L0.crosses, [dx0, dw, dy] = L0.dots;
    NODES = Array.from({ length: MODE === "wide" ? 22 : 16 }, (_, i) => ({
      x: nx + hash(i, 11) * nw, y: ny + hash(i, 12) * nh,
      ph: hash(i, 13) * TAU, sp: 0.3 + hash(i, 14) * 0.5,
    }));
    LINKS = [];
    NODES.forEach((a, i) => NODES.forEach((b, j) => {
      if (j <= i) return;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < L0.link && hash(i, j) < 0.34) LINKS.push([i, j]);
    }));
    CROSSES = Array.from({ length: MODE === "wide" ? 28 : 16 }, (_, i) => ({ x: cx0 + hash(i, 21) * cw, y: cy0 + hash(i, 22) * ch, s: 3 + hash(i, 23) * 3, rot: hash(i, 24) < 0.5 }));
    DOTS = Array.from({ length: 26 }, (_, i) => ({ x: dx0 + hash(i, 31) * dw, y0: hash(i, 32), r: 0.8 + hash(i, 33) * 2.2, sp: 6 + hash(i, 34) * 10 }));
    DOT_Y = dy;
  }

  // 화면 크기
  let W = 0, H = 0, S = 1, dpr = 1, OX = 0, OY = 0;
  function layout() {
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    // 가로가 넓은 화면(PC)은 1440×900 배치, 아니면 390×844 배치
    const mode = W / H > 1.05 && W >= 700 ? "wide" : "tall";
    if (mode !== MODE || !GEARS.length) { MODE = mode; L0 = LAYOUTS[mode]; buildScene(); }
    if (MODE === "wide") S = Math.max(W / L0.DW, H / L0.DH);   // 화면을 꽉 채움 (넘치는 가장자리는 잘림)
    else S = Math.min(W / 390, H / 844 * 1.08);
    OX = (W - L0.DW * S) / 2; OY = (H - L0.DH * S) / 2;
    gridCache = null;
    drawBackground();
    measureFields();
    measureCenter();
  }


  // ─────────────────────────────────────────────
  // 0) 배경: 달걀 모양 타원 그라디언트 + 가운데 세로로 빛나는 색 블록
  // ─────────────────────────────────────────────
  const eggCv = document.getElementById("bg-egg"), dotCv = document.getElementById("bg-dots");
  const BLOCKS = ["#f6b59a", "#8b2be2", "#b9f5a2", "#33c6ff", "#f2c230", "#7a3fe6", "#e9e2a0", "#ff86a6", "#1f9b8b",
    "#ffffff", "#b3303c", "#f59b2a", "#e883d3", "#f6f1b4", "#9a9de8", "#ff4f7a", "#ffe04a", "#f0a040"];
  function drawBackground() {
    if (!eggCv) return;
    for (const c of [eggCv, dotCv]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    const e = eggCv.getContext("2d");
    e.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cx = W / 2, top = H * 0.02, bot = H * 0.985, hw = W * 0.47;
    const glow = (x, y, r, col) => { const g = e.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(255,255,255,0)"); e.fillStyle = g; e.fillRect(0, 0, W, H); };
    if (BG === "white") { e.fillStyle = "#ffffff"; e.fillRect(0, 0, W, H); }
    else {
      const citrus = BG === "citrus";
      // 바탕 (가장자리)
      e.fillStyle = citrus ? "#f3f2ec" : "#eceaf0"; e.fillRect(0, 0, W, H);
      // 달걀: 위는 조금 좁고 아래는 둥글게
      e.beginPath();
      e.moveTo(cx, top);
      e.bezierCurveTo(cx + hw * 0.95, top, cx + hw * 1.08, H * 0.55, cx + hw * 0.96, H * 0.74);
      e.bezierCurveTo(cx + hw * 0.82, bot, cx - hw * 0.82, bot, cx - hw * 0.96, H * 0.74);
      e.bezierCurveTo(cx - hw * 1.08, H * 0.55, cx - hw * 0.95, top, cx, top);
      e.closePath();
      const lg = e.createLinearGradient(0, top, 0, bot);
      if (citrus) {
        // 노란빛 도는 채도 낮은 네온그린 → 살구 → 주황
        lg.addColorStop(0, "#d3d89a"); lg.addColorStop(0.3, "#dcdc9c"); lg.addColorStop(0.58, "#ecd0a6");
        lg.addColorStop(0.8, "#efbd92"); lg.addColorStop(1, "#ea9f6c");
      } else {
        // 라벤더 회색 → 피치 (하늘색·분홍 삭제)
        lg.addColorStop(0, "#c8c7d0"); lg.addColorStop(0.35, "#bfbec9"); lg.addColorStop(0.6, "#cbc6c6");
        lg.addColorStop(0.82, "#d5c3b8"); lg.addColorStop(1, "#dbbca8");
      }
      e.fillStyle = lg; e.fill();
      if (citrus) {
        glow(cx, H * 0.22, W * 0.36, "rgba(222,232,150,0.55)");
        glow(cx, H * 0.55, W * 0.3, "rgba(255,255,255,0.3)");
        glow(cx, H * 0.8, W * 0.42, "rgba(240,150,90,0.4)");
      } else {
        glow(cx, H * 0.55, W * 0.3, "rgba(255,255,255,0.35)");
        glow(cx, H * 0.8, W * 0.4, "rgba(240,175,130,0.26)");
      }
    }
    // 블록
    const d = dotCv.getContext("2d");
    d.setTransform(dpr, 0, 0, dpr, 0, 0);
    d.clearRect(0, 0, W, H);
    const y0 = H * 0.205, y1 = H * 0.83, n = BLOCKS.length, sz = Math.max(8, W * 0.032);
    BLOCKS.forEach((col, i) => {
      const y = y0 + ((y1 - y0) * i) / (n - 1);
      const edge = i === 0 || i === n - 1 ? 0.45 : 1;     // 맨 위·아래는 흐리게
      const g = d.createRadialGradient(cx, y, 0, cx, y, sz * 2.6);
      g.addColorStop(0, col); g.addColorStop(1, "rgba(255,255,255,0)");
      d.globalAlpha = 0.55 * edge; d.fillStyle = g; d.fillRect(cx - sz * 3, y - sz * 3, sz * 6, sz * 6);
      d.globalAlpha = edge; d.fillStyle = col; d.fillRect(cx - sz / 2, y - sz / 2, sz, sz);
    });
    d.globalAlpha = 1;
  }

  // ─────────────────────────────────────────────
  // 2) 그리기 도구
  // ─────────────────────────────────────────────
  // 선 두께와 진하기 (THIN, FAINT 값으로 전체 조절)
  const cssNum = (n, d) => parseFloat(getComputedStyle(document.body).getPropertyValue(n)) || d;
  const THIN = cssNum("--line-w", 0.55), FAINT = cssNum("--line-a", 0.8); // teaser.css 에서 색 조합마다 조절
  // 만년필 느낌: 획마다 굵기가 조금씩 다르고(펜 압력), 가장자리가 살짝 번짐
  let strokeN = 0;
  function line(w, a = 1) {
    strokeN++;
    const press = 0.7 + 0.75 * hash(strokeN, 77);
    ctx.lineWidth = (w * THIN * press * (MODE === "wide" ? 1.3 : 1)) / S;
    ctx.globalAlpha = a * globalA * FAINT * (0.8 + 0.2 * hash(strokeN, 78));
  }
  let globalA = 1;

  // 원 (f: 그려진 비율)
  function circle(x, y, r, f = 1, start = -Math.PI / 2) {
    if (f <= 0) return;
    ctx.beginPath(); ctx.arc(x, y, r, start, start + TAU * f); ctx.stroke();
  }

  // 톱니 윤곽
  function teeth(g, phi, f) {
    const N = g.N, p = TAU / N;
    const ra = g.r + MOD * 0.95, rd = g.r - MOD * 1.15;
    const n = Math.ceil(N * f);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = phi + i * p;
      const pts = [[rd, a - 0.5 * p], [rd, a - 0.27 * p], [ra, a - 0.13 * p], [ra, a + 0.13 * p], [rd, a + 0.27 * p], [rd, a + 0.5 * p]];
      pts.forEach(([r, aa], k) => {
        const x = g.x + Math.cos(aa) * r, y = g.y + Math.sin(aa) * r;
        if (i === 0 && k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
    }
    if (f >= 1) ctx.closePath();
    ctx.stroke();
  }

  // 바큇살 (두 줄로 된 팔)
  function spokes(g, phi, f, count, rin, rout) {
    for (let i = 0; i < count; i++) {
      const a = phi + (i / count) * TAU;
      const half = (TAU / count) * 0.08;
      for (const s of [-1, 1]) {
        const a0 = a + s * half * 1.6, a1 = a + s * half * 0.55;
        const x0 = g.x + Math.cos(a0) * rin, y0 = g.y + Math.sin(a0) * rin;
        const x1 = g.x + Math.cos(a1) * lerp(rin, rout, f), y1 = g.y + Math.sin(a1) * lerp(rin, rout, f);
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      }
    }
  }

  // 부채꼴 창 (Fig.2 같은 뚫린 부분)
  function windows(g, phi, f, count, rin, rout) {
    for (let i = 0; i < count; i++) {
      const a = phi + (i / count) * TAU, span = (TAU / count) * 0.72 * f;
      ctx.beginPath();
      ctx.arc(g.x, g.y, rout, a, a + span);
      ctx.arc(g.x, g.y, rin, a + span, a, true);
      ctx.closePath(); ctx.stroke();
    }
  }

  // 원을 따라 숫자 배치 (바퀴와 같이 돎)
  function textOnCircle(cx, cy, r, phi, str, size, f) {
    ctx.save();
    ctx.font = `${size}px ${MONO}`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const step = (size * 0.9) / r;
    const n = Math.min(str.length, Math.floor(TAU / step) - 1);
    for (let i = 0; i < n * f; i++) {
      const a = phi + i * step;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillText(str[i], 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawGear(g, t) {
    const f = easeOut(prog(t, g.appear, g.appear + 1.2));
    if (f <= 0) return;
    const phi = g.phi0 + g.w * t;
    const R = g.r;
    line(0.9); teeth(g, phi, f);
    const fi = prog(f, 0.3, 1);
    line(0.7);
    if (g.style !== "plain" || R > 20) circle(g.x, g.y, R - MOD * 3, fi, phi);           // 테두리 안쪽 링
    if (g.style === "spoke") {
      circle(g.x, g.y, R * 0.3, fi, phi);
      spokes(g, phi, fi, g.spokes || 5, R * 0.3, R - MOD * 3);
    } else if (g.style === "window") {
      windows(g, phi + 0.2, fi, 5, R * 0.3, R - MOD * 4.5);
    } else if (g.style === "disc") {
      circle(g.x, g.y, R * 0.62, fi, phi);
      // 디스크 위 작은 구멍들
      for (let i = 0; i < 4; i++) {
        const a = phi + (i / 4) * TAU;
        circle(g.x + Math.cos(a) * R * 0.45, g.y + Math.sin(a) * R * 0.45, R * 0.06, fi);
      }
    }
    // 축
    line(0.8);
    circle(g.x, g.y, Math.max(2.4, R * 0.12), fi);
    circle(g.x, g.y, Math.max(1.2, R * 0.05), fi);
    if (g.compound) circle(g.x, g.y, Math.max(3.4, R * 0.18), fi);
    // 눈금과 숫자 링
    if (g.dial) {
      line(0.5);
      const rr = R * 0.78, n = 60;
      for (let i = 0; i < n * fi; i++) {
        const a = phi + (i / n) * TAU, l = i % 5 === 0 ? 5 : 2.5;
        ctx.beginPath();
        ctx.moveTo(g.x + Math.cos(a) * rr, g.y + Math.sin(a) * rr);
        ctx.lineTo(g.x + Math.cos(a) * (rr - l), g.y + Math.sin(a) * (rr - l));
        ctx.stroke();
      }
      ctx.globalAlpha = globalA * FAINT;
      textOnCircle(g.x, g.y, R * 0.66, phi, "0 1 4 1 0 4 4 1 1 0 4 1 4 0 1 1 4 0 4 1 0 0 1 4 1 4 0 1 4 1 1 0 4 0 1 4 4 1 0 1 4 1 0 4 1 1", 6.5, fi);
    }
    // 숫자가 선을 따라 흐르는 바깥 궤도
    if (g.path) {
      line(0.5);
      ctx.setLineDash([2, 3]);
      circle(g.x, g.y, R + MOD * 5, fi, 0);
      ctx.setLineDash([]);
      ctx.globalAlpha = globalA * FAINT;
      textOnCircle(g.x, g.y, R + MOD * 8, -g.w * 0.5 * t, "1 4 1 0 0 4 1 1 4 0 1 4 4 0 1 1 0 4 1 4 0 0 1 4 1 1 4 0 1 0 4 4 1 0 1 4 1 0 4 1 0 0 4 1 1 4 0 1 4 1 0 4 1 1 0 4 1 0 4 4 1 0 1 1 4 0", 6, fi);
    }
  }

  // 밸런스 휠 + 태엽 (좌우로 진동)
  function drawBalance(t) {
    const f = easeOut(prog(t, 1.0, 2.2));
    if (f <= 0) return;
    const { x, y, r } = BAL;
    const osc = Math.sin(t * TAU * 1.1) * 1.6; // 진동 각도
    line(0.9);
    circle(x, y, r, f, osc);
    circle(x, y, r - 4, f, osc);
    // 무게 나사 4개
    for (let i = 0; i < 4; i++) {
      const a = osc + (i / 4) * TAU + Math.PI / 4;
      circle(x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3), 2.6 * f);
    }
    // 가로대
    line(0.8);
    for (const s of [0, Math.PI]) {
      const a = osc + s;
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6);
      ctx.lineTo(x + Math.cos(a) * (r - 4) * f, y + Math.sin(a) * (r - 4) * f); ctx.stroke();
    }
    // 태엽: 진동에 따라 감겼다 풀림
    line(0.55);
    ctx.beginPath();
    const turns = 9, steps = 420;
    for (let i = 0; i <= steps * f; i++) {
      const s = i / steps;
      const rr = lerp(4, r * 0.82, s);
      const a = s * turns * TAU + osc * (1 - s) + 0.5;
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    line(0.8); circle(x, y, 3, f);
  }

  // ─────────────────────────────────────────────
  // 3) 팔각 격자 (오른쪽 위에서 퍼져 나옴)
  // ─────────────────────────────────────────────
  let gridCache = null;
  const CELL = 15;
  function gridMask(cx, cy) {
    // 오른쪽 위가 채워지고 가장자리는 들쭉날쭉
    const edge = 0.15 + 0.55 * (cy / 844) + (hash(Math.round(cx), Math.round(cy)) - 0.5) * 0.14;
    return cx / 390 > edge && cy < 560;
  }
  function octagon(cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * (TAU / 8);
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath(); ctx.stroke();
  }
  function drawGrid(t) {
    const f = prog(t, 0.0, 2.6);
    if (f <= 0) return;
    if (f >= 1 && gridCache) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = globalA / 1; ctx.drawImage(gridCache, 0, 0); ctx.restore(); return; }
    const r = CELL / 2 / Math.cos(Math.PI / 8) * 0.99;
    const drawAll = () => {
      for (let cy = CELL / 2; cy < 844; cy += CELL) for (let cx = CELL / 2; cx < 400; cx += CELL) {
        if (!gridMask(cx, cy)) continue;
        // 오른쪽 위에서부터 퍼짐
        const d = Math.hypot(390 - cx, cy) / 700;
        if (d > f * 1.15) continue;
        octagon(cx, cy, r);
        // 사이의 작은 마름모
        const dx = cx + CELL / 2, dy = cy + CELL / 2, q = CELL * 0.2;
        ctx.beginPath(); ctx.moveTo(dx, dy - q); ctx.lineTo(dx + q, dy); ctx.lineTo(dx, dy + q); ctx.lineTo(dx - q, dy); ctx.closePath(); ctx.stroke();
      }
    };
    line(0.45, 0.55);
    drawAll();
    if (f >= 1 && !gridCache) {
      // 다 그려지면 한 장으로 저장해 두고 재사용 (가벼움)
      gridCache = document.createElement("canvas");
      gridCache.width = canvas.width; gridCache.height = canvas.height;
      const c2 = gridCache.getContext("2d");
      c2.setTransform(dpr * S, 0, 0, dpr * S, dpr * OX, dpr * OY);
      c2.strokeStyle = INK; c2.lineWidth = (0.45 * THIN) / S; c2.globalAlpha = 0.55 * FAINT;
      ctxSwap(c2, drawAll);
    }
  }
  function ctxSwap(c2, fn) { const o = ctx; ctx = c2; fn(); ctx = o; }

  // ─────────────────────────────────────────────
  // 4) 신경망 같은 선 + 십자 + 흩날리는 점
  // ─────────────────────────────────────────────
  let NODES = [], LINKS = [], CROSSES = [], DOTS = [], DOT_Y = 640;

  function nodePos(n, t) {
    return [n.x + Math.sin(t * n.sp + n.ph) * 8, n.y + Math.cos(t * n.sp * 0.8 + n.ph) * 6];
  }
  function drawWeb(t) {
    const f = prog(t, 0.9, 2.8);
    if (f <= 0) return;
    line(0.45, 0.85);
    LINKS.forEach(([i, j], k) => {
      const lf = clamp(f * 1.6 - hash(k, 41) * 0.6);
      if (lf <= 0) return;
      const [ax, ay] = nodePos(NODES[i], t), [bx, by] = nodePos(NODES[j], t);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(lerp(ax, bx, lf), lerp(ay, by, lf)); ctx.stroke();
    });
    line(0.6);
    NODES.forEach((n, i) => { if (hash(i, 15) < 0.4) { const [x, y] = nodePos(n, t); circle(x, y, 1.4 + hash(i, 16) * 2, f); } });
    // 흩어진 숫자 (예전 x 표시 자리)
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    CROSSES.forEach((c, i) => {
      if (hash(i, 25) > f) return;
      ctx.globalAlpha = globalA * FAINT * 0.9;
      ctx.font = `${Math.round(6 + c.s * 1.4)}px ${MONO}`;
      ctx.fillText("0142739"[(hash(i, 26) * 7) | 0], c.x, c.y);
    });
    // 왼쪽 아래로 흩날리는 작은 원
    line(0.6);
    DOTS.forEach((d) => {
      const y = DOT_Y + ((d.y0 * 200 + t * d.sp) % 200);
      const a = 1 - (y - DOT_Y) / 200;
      ctx.globalAlpha = globalA * a * f * FAINT;
      circle(d.x + Math.sin(t + d.y0 * 9) * 4, y, d.r);
    });
  }

  // ─────────────────────────────────────────────
  // 5) 특허 도면식 번호, 지시선, 회전 화살표
  // ─────────────────────────────────────────────
  function drawLabels(t) {
    const f = prog(t, 1.6, 3.0);
    if (f <= 0) return;
    ctx.font = `9px ${MONO}`;
    ctx.textBaseline = "middle";
    GEARS.forEach((g, i) => {
      if (!g.label) return;
      const lf = clamp(f * 1.5 - hash(i, 51) * 0.5);
      if (lf <= 0) return;
      // 바퀴 바깥 고정된 방향으로 지시선
      const a = (hash(i, 52) * 360) * RAD;
      const px = g.x + Math.cos(a) * g.r * 0.55, py = g.y + Math.sin(a) * g.r * 0.55;
      const lx = g.x + Math.cos(a) * (g.r + 22), ly = g.y + Math.sin(a) * (g.r + 22);
      const cx = lerp(px, lx, 0.5) + Math.sin(a) * 8, cy = lerp(py, ly, 0.5) - Math.cos(a) * 8;
      line(0.5);
      ctx.beginPath(); ctx.moveTo(lx, ly);
      // 그려지는 길이만큼만
      const steps = 16;
      for (let k = 1; k <= steps * lf; k++) {
        const s = k / steps, u = 1 - s;
        ctx.lineTo(u * u * lx + 2 * u * s * cx + s * s * px, u * u * ly + 2 * u * s * cy + s * s * py);
      }
      ctx.stroke();
      ctx.globalAlpha = globalA * lf * FAINT;
      ctx.textAlign = Math.cos(a) >= 0 ? "left" : "right";
      ctx.fillText(String(g.label), lx + Math.cos(a) * 3, ly + Math.sin(a) * 3);
      // 회전 방향 화살표 (큰 바퀴만)
      if (g.r > 40) {
        const ar = g.r + MOD * 4, dir = Math.sign(g.w), a0 = a + 0.5, span = 0.45 * dir * lf;
        line(0.6);
        ctx.beginPath(); ctx.arc(g.x, g.y, ar, a0, a0 + span, dir < 0); ctx.stroke();
        const ea = a0 + span, ex = g.x + Math.cos(ea) * ar, ey = g.y + Math.sin(ea) * ar;
        const tx = -Math.sin(ea) * dir, ty = Math.cos(ea) * dir; // 진행 방향
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - tx * 5 + ty * 2.2, ey - ty * 5 - tx * 2.2);
        ctx.lineTo(ex - tx * 5 - ty * 2.2, ey - ty * 5 + tx * 2.2);
        ctx.closePath(); ctx.globalAlpha = globalA * lf * FAINT; ctx.fillStyle = INK; ctx.fill();
      }
    });
    // 축을 지나는 점선
    line(0.5, f);
    ctx.setLineDash([6, 3, 1.5, 3]);
    const A = GEARS.find((g) => g.id === "A"), H2 = GEARS.find((g) => g.id === "N") || A;
    ctx.beginPath(); ctx.moveTo(A.x - 160, A.y - 90); ctx.lineTo(lerp(A.x - 160, A.x + 60, f), lerp(A.y - 90, A.y + 34, f)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(H2.x + 140, H2.y + 40); ctx.lineTo(lerp(H2.x + 140, H2.x - 40, f), lerp(H2.y + 40, H2.y - 12, f)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = globalA * f * FAINT;
    ctx.font = `14px ${MONO}`; ctx.textAlign = "left";
    ctx.fillText("Fig. 1", L0.fig[0], L0.fig[1]);
    ctx.font = `9px ${MONO}`;
    ctx.fillText("1", BAL.x - BAL.r - 26, BAL.y - 30);
    line(0.5, f);
    ctx.beginPath(); ctx.moveTo(BAL.x - BAL.r - 20, BAL.y - 28); ctx.quadraticCurveTo(BAL.x - BAL.r - 4, BAL.y - 34, BAL.x - BAL.r + 6, BAL.y - 18); ctx.stroke();
  }

  // ─────────────────────────────────────────────
  function drawScene(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * S, 0, 0, dpr * S, dpr * OX, dpr * OY);
    ctx.strokeStyle = INK; ctx.fillStyle = INK;
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    strokeN = 0;
    // 잉크 번짐
    ctx.shadowColor = INK; ctx.shadowBlur = 1.4 * dpr;
    globalA = lerp(1, 0.72, ease(prog(t, T.dim[0], T.dim[1])));
    // drawGrid(t); // 팔각 격자 (간소화하면서 끔)
    drawWeb(t);
    GEARS.forEach((g) => drawGear(g, t));
    drawBalance(t);
    drawLabels(t);
    ctx.shadowBlur = 0;
    // 잉크가 종이에 덜 묻은 듯한 결 (고정된 거친 무늬로 살짝 지움)
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = 1;
    ctx.fillStyle = grainPattern();
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }

  let GRAIN = null;
  function grainPattern() {
    if (GRAIN) return GRAIN;
    const c = document.createElement("canvas"); c.width = c.height = 160;
    const g = c.getContext("2d"), img = g.createImageData(160, 160);
    for (let i = 0; i < 160 * 160; i++) {
      const v = hash(i, 91), v2 = hash(i >> 2, 92); // 작은 점 + 조금 큰 얼룩
      img.data[i * 4 + 3] = v > 0.82 ? 150 + v * 100 : v2 > 0.9 ? 90 : 0;
    }
    g.putImageData(img, 0, 0);
    GRAIN = ctx.createPattern(c, "repeat");
    return GRAIN;
  }

  // ─────────────────────────────────────────────
  // 6) 글자 스크램블
  // ─────────────────────────────────────────────
  function scramble(from, to, t0, t1, t, seed) {
    if (t <= t0) return from;
    if (t >= t1) return to;
    const n = Math.max(from.length, to.length);
    const tick = Math.floor(t * 14);
    let s = "";
    for (let i = 0; i < n; i++) {
      const lock = t0 + (t1 - t0) * (0.2 + 0.5 * (i / n) + 0.3 * hash(seed, i));
      if (t >= lock || (from[i] && from[i] === to[i])) s += to[i] || "";
      else if (to[i] === " " || to[i] === "\n") s += to[i];
      else {
        const c = GLYPHS[(hash(seed * 7 + i, tick) * GLYPHS.length) | 0];
        s += to[i] && to[i] !== to[i].toUpperCase() ? c.toLowerCase() : c; // 소문자 자리는 소문자로
      }
    }
    return s;
  }

  const fields = [...document.querySelectorAll(".fields li")];
  const phraseEl = document.getElementById("phrase");
  const contact = [...document.querySelectorAll(".contact [data-t]")];
  function set(el, s) { if (el.textContent !== s) el.textContent = s; el.style.visibility = s ? "" : "hidden"; }

  function phraseAt(t) {
    if (t < T.cycle) return scramble("", LINES[0], T.phrase, T.phrase + 1.5, t, 21);
    const k = Math.floor((t - T.cycle) / T.slot);
    const from = LINES[k % LINES.length], to = LINES[(k + 1) % LINES.length];
    const t0 = T.cycle + k * T.slot;
    return scramble(from, to, t0, t0 + 1.0, t, 30 + (k % 7));
  }

  // 분야: 가운데에 세로로 쌓인 자리 → 원래 모서리 자리까지의 거리
  let FIELD_OFF = [];
  function measureFields() {
    const sr = stage.getBoundingClientRect();
    const keep = fields.map((el) => el.textContent);
    fields.forEach((el) => { el.style.transform = ""; el.style.visibility = ""; el.textContent = el.dataset.t; });
    const rects = fields.map((el) => el.getBoundingClientRect());
    const lineH = 20, n = fields.length;
    FIELD_OFF = rects.map((r, i) => {
      const cx = sr.left + sr.width / 2 - r.width / 2;
      const cy = sr.top + sr.height / 2 - (n * lineH) / 2 + i * lineH;
      return [cx - r.left, cy - r.top];
    });
    fields.forEach((el, i) => (el.textContent = keep[i]));
  }

  // 연락처가 나올 때 문구가 위로 올라가 (문구+연락처) 묶음이 가운데에 오도록
  const phraseBox = document.querySelector(".phrase");
  const contactBox = document.querySelector(".contact");
  const GAP = 26, CONTACT_H = 15, LIFT = 18; // LIFT: 문구만 추가로 더 위로
  let SHIFT = (GAP + CONTACT_H) / 2;
  function measureCenter() {
    const ph = (parseFloat(getComputedStyle(phraseBox).fontSize) || 13.5) * 1.1 + 12; // 문구 한 줄 높이 (span 위아래 여백 포함)
    SHIFT = (GAP + CONTACT_H) / 2;
    contactBox.style.top = `calc(50% + ${(ph / 2 - SHIFT + GAP).toFixed(1)}px)`;
  }

  function drawText(t) {
    fields.forEach((el, i) => {
      // 하나씩 차례로 가운데에 등장
      const t0 = T.fields + i * 0.45;
      set(el, scramble("", el.dataset.t, t0, t0 + 1.0, t, 100 + i));
      // 모서리로 퍼짐 (조금씩 시간차)
      const m = ease(prog(t, T.spread[0], T.spread[1]));
      const [dx, dy] = FIELD_OFF[i] || [0, 0];
      el.style.transform = m >= 1 ? "" : `translate(${(dx * (1 - m)).toFixed(1)}px, ${(dy * (1 - m)).toFixed(1)}px)`;
    });
    set(phraseEl, phraseAt(t));
    const up = ease(prog(t, T.contact - 0.2, T.contact + 0.7));
    phraseBox.style.transform = up > 0 ? `translateY(${(-(SHIFT + LIFT) * up).toFixed(1)}px)` : "";
    contact.forEach((el, i) => set(el, scramble("", el.dataset.t, T.contact + i * 0.15, T.contact + 1.2 + i * 0.15, t, 300 + i)));
  }


  function render(t) { drawScene(t); drawText(t); }

  let staticT = null; // 멈춘 화면(?t=, 움직임 줄이기)일 때 시점
  function start() {
    layout();
    if (fixedT !== null || reduce) { staticT = fixedT !== null ? fixedT : 12; render(staticT); return; }
    const t0 = performance.now();
    let last = 0;
    function tick(now) {
      requestAnimationFrame(tick);
      if (document.hidden || now - last < 1000 / 60 - 2) return;
      last = now;
      render((now - t0) / 1000);
    }
    requestAnimationFrame(tick);
  }

  const fontReady = document.fonts
    ? Promise.race([
        Promise.all([document.fonts.load('10px "IBM Plex Mono"'), document.fonts.load('500 10px "IBM Plex Mono"')]),
        new Promise((r) => setTimeout(r, 1500)),
      ]).catch(() => {})
    : Promise.resolve();
  fontReady.then(start);

  let rt, lastW = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === lastW && innerWidth < 700) return;
    lastW = innerWidth;
    clearTimeout(rt); rt = setTimeout(() => { layout(); if (staticT !== null) render(staticT); }, 150);
  });
})();
