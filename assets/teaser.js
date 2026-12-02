// ─────────────────────────────────────────────
// 티저 애니메이션: 서로 맞물려 도는 톱니바퀴 (특허 도면 같은 선화)
//
// 0~3초   : 팔각 격자, 톱니바퀴, 신경망 같은 선, 도면 번호가 선으로 그려지며 등장
//           톱니는 실제로 이가 맞물리도록 계산되어 하나가 돌면 전체가 같이 돎
// 3초~    : 장치는 계속 돌고 살짝 옅어짐
//           하단 좌우 분야 목록 → 가운데 문구 → 연락처가 글자 스크램블로 등장
//
// 화면은 휴대폰 비율(390×844) 기준. PC에서는 가운데에 띄우고 바깥은 검정.
// 글자는 index.html 의 data-t 값을 고치면 됩니다. 번갈아 나오는 문장은 아래 LINES.
// 주소 뒤에 ?t=초 를 붙이면 그 시점의 화면을 볼 수 있습니다 (예: ?t=2, ?t=12).
// ─────────────────────────────────────────────
(() => {
  // 번갈아 나오는 문장 (Assembling 뒤 단어만 바뀜)
  const LINES = ["Something is\nin the works", "All parts\nare moving", "Assembling\nideas", "Assembling\nidentities", "Assembling\nsystems"]; // \n = 줄바꿈
  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const INK = "#141012";
  const MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';

  const T = {
    build: [0.0, 3.0],    // 선이 그려지는 구간
    dim: [3.2, 4.4],      // 장치가 옅어지는 구간
    fields: 3.4,          // 하단 목록
    phrase: 5.8,          // 가운데 문구
    contact: 8.4,         // 연락처
    cycle: 10.4,          // 가운데 단어 바뀌기 시작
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
  const MOD = 2.3; // 이 크기 (모든 바퀴 공통이라 서로 맞물림)
  const SPEC = [
    { id: "A", N: 100, x: 262, y: 178, w: 0.09, style: "spoke", spokes: 6, dial: true, label: 2 },
    { id: "K", N: 22, mesh: "A", ang: -28, style: "plain", label: 9 },
    { id: "B", N: 20, mesh: "A", ang: 196, style: "plain", label: 4 },
    { id: "B2", N: 54, on: "B", style: "window", label: 3 },
    { id: "C", N: 14, mesh: "B2", ang: 118, style: "plain" },
    { id: "C2", N: 46, on: "C", style: "disc", label: 13 },
    { id: "D", N: 26, mesh: "C2", ang: 64, style: "spoke", spokes: 5, label: 16 },
    { id: "E", N: 34, mesh: "A", ang: 102, style: "disc", label: 6 },
    { id: "E2", N: 12, on: "E", style: "plain" },
    { id: "F", N: 66, mesh: "E2", ang: 72, style: "spoke", spokes: 5, label: 20, path: true },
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
    { id: "N", N: 58, x: 120, y: 712, w: -0.16, style: "window", label: 40 },
    { id: "O", N: 16, mesh: "N", ang: -30, style: "plain" },
    { id: "O2", N: 40, on: "O", style: "spoke", spokes: 5, label: 42 },
    { id: "P", N: 22, mesh: "N", ang: 205, style: "disc", label: 44 },
    { id: "Q", N: 30, mesh: "N", ang: 95, style: "spoke", spokes: 4 },
  ];

  function buildGears() {
    const map = {}, list = [];
    for (const s of SPEC) {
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
  const GEARS = buildGears();

  // 탈진기(밸런스 휠 + 태엽) 위치
  const BAL = { x: 304, y: 748, r: 44 };

  // 화면 크기
  let W = 0, H = 0, S = 1, dpr = 1, OX = 0, OY = 0;
  function layout() {
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    // 390×844 설계를 화면에 맞춤 (가로 기준, 세로가 길면 가운데 정렬)
    S = Math.min(W / 390, H / 844 * 1.08);
    OX = (W - 390 * S) / 2; OY = (H - 844 * S) / 2;
    gridCache = null;
    typeCv.width = canvas.width; typeCv.height = canvas.height;
  }

  // ─────────────────────────────────────────────
  // 2) 그리기 도구
  // ─────────────────────────────────────────────
  // 선 두께와 진하기 (THIN, FAINT 값으로 전체 조절)
  const THIN = 0.6, FAINT = 0.62;
  function line(w, a = 1) { ctx.lineWidth = (w * THIN) / S; ctx.globalAlpha = a * globalA * FAINT; }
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
  const NODES = Array.from({ length: 16 }, (_, i) => ({
    x: -10 + hash(i, 11) * 300, y: 250 + hash(i, 12) * 380,
    ph: hash(i, 13) * TAU, sp: 0.3 + hash(i, 14) * 0.5,
  }));
  const LINKS = [];
  NODES.forEach((a, i) => NODES.forEach((b, j) => {
    if (j <= i) return;
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d < 170 && hash(i, j) < 0.34) LINKS.push([i, j]);
  }));
  const CROSSES = Array.from({ length: 16 }, (_, i) => ({ x: 20 + hash(i, 21) * 340, y: 250 + hash(i, 22) * 420, s: 3 + hash(i, 23) * 3, rot: hash(i, 24) < 0.5 }));
  const DOTS = Array.from({ length: 26 }, (_, i) => ({ x: 20 + hash(i, 31) * 160, y0: hash(i, 32), r: 0.8 + hash(i, 33) * 2.2, sp: 6 + hash(i, 34) * 10 }));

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
    // 십자
    line(0.7);
    CROSSES.forEach((c, i) => {
      if (hash(i, 25) > f) return;
      ctx.save(); ctx.translate(c.x, c.y); if (c.rot) ctx.rotate(Math.PI / 4);
      ctx.beginPath(); ctx.moveTo(-c.s, 0); ctx.lineTo(c.s, 0); ctx.moveTo(0, -c.s); ctx.lineTo(0, c.s); ctx.stroke();
      ctx.restore();
    });
    // 왼쪽 아래로 흩날리는 작은 원
    line(0.6);
    DOTS.forEach((d) => {
      const y = 640 + ((d.y0 * 200 + t * d.sp) % 200);
      const a = 1 - (y - 640) / 200;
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
    const A = GEARS.find((g) => g.id === "A"), H2 = GEARS.find((g) => g.id === "H2");
    ctx.beginPath(); ctx.moveTo(A.x - 160, A.y - 90); ctx.lineTo(lerp(A.x - 160, A.x + 60, f), lerp(A.y - 90, A.y + 34, f)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(H2.x + 140, H2.y + 40); ctx.lineTo(lerp(H2.x + 140, H2.x - 40, f), lerp(H2.y + 40, H2.y - 12, f)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = globalA * f * FAINT;
    ctx.font = `14px ${MONO}`; ctx.textAlign = "left";
    ctx.fillText("Fig. 1", 16, 100);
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
    globalA = lerp(1, 0.5, ease(prog(t, T.dim[0], T.dim[1])));
    drawGrid(t);
    drawWeb(t);
    GEARS.forEach((g) => drawGear(g, t));
    drawBalance(t);
    drawLabels(t);
    ctx.globalAlpha = 1;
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
  const contact = [...document.querySelectorAll(".contact [data-t]")];
  function set(el, s) { if (el.textContent !== s) el.textContent = s; el.style.visibility = s ? "" : "hidden"; }

  function phraseAt(t) {
    if (t < T.cycle) return scramble("", LINES[0], T.phrase, T.phrase + 1.5, t, 21);
    const k = Math.floor((t - T.cycle) / T.slot);
    const from = LINES[k % LINES.length], to = LINES[(k + 1) % LINES.length];
    const t0 = T.cycle + k * T.slot;
    return scramble(from, to, t0, t0 + 1.0, t, 30 + (k % 7));
  }

  function drawText(t) {
    fields.forEach((el, i) => set(el, scramble("", el.dataset.t, T.fields + i * 0.18, T.fields + 1.3 + i * 0.18, t, 100 + i)));
    drawGlassType(phraseAt(t), t);
    contact.forEach((el, i) => set(el, scramble("", el.dataset.t, T.contact + i * 0.15, T.contact + 1.2 + i * 0.15, t, 300 + i)));
  }


  // ─────────────────────────────────────────────
  // 7) 유리 타이포: 글자 안에 뒤의 톱니가 굴절돼 비치고, 크롬처럼 빛이 흐름
  // ─────────────────────────────────────────────
  const typeCv = document.getElementById("type");
  const tctx = typeCv.getContext("2d");
  const mk = () => { const c = document.createElement("canvas"); return [c, c.getContext("2d")]; };
  const [lensCv, lensC] = mk(), [glassCv, glassC] = mk(), [rimCv, rimC] = mk(), [maskCv, maskC] = mk();
  const TYPE_FONT = (px) => `400 ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;

  function drawGlassType(str, t) {
    tctx.setTransform(1, 0, 0, 1, 0, 0);
    tctx.clearRect(0, 0, typeCv.width, typeCv.height);
    if (!str) return;
    const fs = Math.min(58, W * 0.145) * dpr;          // 글자 크기
    const lh = fs * 0.98;
    const lines = str.split("\n");
    const cx = (W / 2) * dpr, cy = (H / 2 - 16) * dpr;
    const bandH = Math.ceil(lh * lines.length + fs * 0.6), bandW = typeCv.width;
    const y0 = Math.round(cy - bandH / 2);
    for (const c of [lensCv, glassCv, rimCv, maskCv]) { if (c.width !== bandW || c.height !== bandH) { c.width = bandW; c.height = bandH; } }
    const baseY = (i) => bandH / 2 - ((lines.length - 1) * lh) / 2 + i * lh;
    const text = (c, dx = 0, dy = 0) => {
      c.font = TYPE_FONT(fs); c.textAlign = "center"; c.textBaseline = "middle";
      lines.forEach((l, i) => c.fillText(l, cx + dx, baseY(i) + dy));
    };
    // 1) 렌즈: 뒤 톱니를 확대 + 물결처럼 휘게 해서 흰 선으로
    lensC.globalCompositeOperation = "source-over";
    lensC.clearRect(0, 0, bandW, bandH);
    const mag = 1.7, strip = Math.max(2, Math.round(3 * dpr));
    for (let y = 0; y < bandH; y += strip) {
      const wave = Math.sin(y / (fs * 0.22) + t * 1.4) * 10 * dpr + Math.sin(y / (fs * 0.07) - t * 2) * 2 * dpr;
      const sy = cy + (y0 + y - cy) / mag;
      lensC.drawImage(canvas, cx - bandW / 2 / mag + wave / mag, sy, bandW / mag, strip / mag, 0, y, bandW, strip);
    }
    lensC.globalCompositeOperation = "source-in";
    lensC.fillStyle = "#fff"; lensC.fillRect(0, 0, bandW, bandH);
    // 옅은 선을 또렷하게 (자기 자신을 겹쳐 그려 진하게)
    lensC.globalCompositeOperation = "source-over";
    lensC.drawImage(lensCv, 0, 0); lensC.drawImage(lensCv, 0, 0);
    // 2) 크롬 그라디언트 (줄마다)
    glassC.globalCompositeOperation = "source-over";
    glassC.globalAlpha = 1;
    glassC.clearRect(0, 0, bandW, bandH);
    lines.forEach((_, i) => {
      const top = baseY(i) - fs * 0.5, g = glassC.createLinearGradient(0, top, 0, top + fs);
      g.addColorStop(0, "#141012"); g.addColorStop(0.3, "#4d3b44"); g.addColorStop(0.48, "#f7eef2");
      g.addColorStop(0.56, "#9c7f8c"); g.addColorStop(0.78, "#241b20"); g.addColorStop(1, "#141012");
      glassC.fillStyle = g; glassC.fillRect(0, top - 2, bandW, fs + 4);
    });
    // 흐르는 빛
    const sweep = ((t * 0.18) % 1.6 - 0.3) * bandW;
    const sg = glassC.createLinearGradient(sweep - bandW * 0.15, 0, sweep + bandW * 0.15, bandH * 0.4);
    sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(0.5, "rgba(255,240,246,0.55)"); sg.addColorStop(1, "rgba(255,255,255,0)");
    glassC.fillStyle = sg; glassC.fillRect(0, 0, bandW, bandH);
    // 굴절된 톱니 선 (밝은 곳은 어둡게, 어두운 곳은 밝게 보이도록 반전)
    glassC.globalCompositeOperation = "difference";
    glassC.globalAlpha = 0.9;
    glassC.drawImage(lensCv, 0, 0);
    glassC.globalAlpha = 1;
    // 글자 모양으로 자르기
    // (줄마다 따로 자르면 서로 지워지므로, 글자 전체를 한 장의 마스크로)
    maskC.clearRect(0, 0, bandW, bandH);
    maskC.fillStyle = "#000"; text(maskC);
    glassC.globalCompositeOperation = "destination-in";
    glassC.drawImage(maskCv, 0, 0);
    glassC.globalCompositeOperation = "source-over";
    // 3) 윗 테두리 하이라이트
    rimC.globalCompositeOperation = "source-over";
    rimC.clearRect(0, 0, bandW, bandH);
    rimC.fillStyle = "#fff"; text(rimC);
    rimC.globalCompositeOperation = "destination-out"; text(rimC, 0, 1.6 * dpr);
    glassC.globalAlpha = 0.85; glassC.drawImage(rimCv, 0, 0); glassC.globalAlpha = 1;
    // 4) 화면에: 가장자리 색 번짐 + 유리 글자
    tctx.save();
    tctx.translate(0, y0);
    tctx.globalAlpha = 0.55;
    tctx.fillStyle = "#ff3d6e"; text(tctx, -1.8 * dpr, 0);
    tctx.fillStyle = "#2fb7c4"; text(tctx, 1.8 * dpr, 0.6 * dpr);
    tctx.globalAlpha = 1;
    tctx.drawImage(glassCv, 0, 0);
    tctx.restore();
  }

  function render(t) { drawScene(t); drawText(t); }

  function start() {
    layout();
    if (fixedT !== null || reduce) { render(fixedT !== null ? fixedT : 12); return; }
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
    if (innerWidth === lastW && innerWidth < 760) return;
    lastW = innerWidth;
    clearTimeout(rt); rt = setTimeout(layout, 150);
  });
})();
