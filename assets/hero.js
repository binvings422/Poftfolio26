// ─────────────────────────────────────────────
// 랜딩 배경 아스키 애니메이션
//
// 여러 장면이 시간표(TIMELINE)에 따라 서로 겹치고, 움직이고, 흩어지며 바뀝니다.
//   바람 · 나이테 원 · 앵무새 · 휘는 점선 물결 · 궤도선과 막대 · Yeobin Jeong
// 글자(ASCII)로 그리며, 이미지·영상 없이 수식과 글꼴로만 계산하므로 이 파일 하나로 끝납니다.
// 화면 비율(PC 가로 / 모바일 세로)에 맞춰 장면 배치가 달라집니다.
// - 화면에 보이지 않거나 탭이 숨겨지면 멈춤
// - '동작 줄이기' 설정 사용자에게는 멈춘 한 장면만 표시
// - 초당 약 24프레임으로 제한
// ─────────────────────────────────────────────
(() => {
  const hero = document.querySelector(".hero");
  const pre = document.getElementById("ascii");
  if (!hero || !pre) return;

  // ── 조절하기 쉬운 값들
  const RAMP = " .:-~=+*?7IYVXAHNM";   // 밝음 → 어두움
  const WORD = ["Yeobin Jeong"];        // 가로 화면: 한 줄
  const WORD_TALL = ["Yeobin", "Jeong"]; // 세로 화면: 두 줄
  const WORD_FONT = '700 {size}px "Helvetica Neue", Helvetica, Arial, sans-serif';
  const FPS = 24;

  // 장면 시간표 (초). 앞뒤 장면과 FADE 만큼 겹쳐서 함께 보입니다. [장면 이름, 시작, 끝]
  const LOOP = 42, FADE = 2.4;
  const TIMELINE = [
    ["wind",   0,  8],
    ["rings",  5, 15],
    ["parrot", 12, 21],
    ["waves",  18, 28],
    ["orbit",  25, 35],
    ["word",   32, 40],
    ["wind",   38, 46],   // 다음 바퀴의 바람으로 이어짐
  ];

  // ── 도형 도구 (부호 있는 거리 함수: 안쪽이 음수)
  const circle = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r;
  const ellipse = (x, y, cx, cy, a, b, rot = 0) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    const dx = x - cx, dy = y - cy;
    const u = (dx * c + dy * s) / a, v = (-dx * s + dy * c) / b;
    return (Math.hypot(u, v) - 1) * Math.min(a, b);
  };
  const stick = (x, y, ax, ay, bx, by, r1, r2 = r1) => {
    const px = x - ax, py = y - ay, bx_ = bx - ax, by_ = by - ay;
    const h = Math.max(0, Math.min(1, (px * bx_ + py * by_) / (bx_ * bx_ + by_ * by_)));
    return Math.hypot(px - bx_ * h, py - by_ * h) - (r1 + (r2 - r1) * h);
  };
  const U = Math.min, CUT = (a, b) => Math.max(a, -b);
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const fract = (v) => v - Math.floor(v);

  // 화면 크기 정보 (layout에서 채움)
  // HX, HY: 화면 중앙에서 가장자리까지 거리 (도형 단위). PC는 약 1.75 × 1.25, 휴대폰은 약 0.7 × 1.5
  let CELL = 0.03, HX = 1.75, HY = 1.25, SX = 1, SY = 1;

  // ── 앵무새 (화면 중앙, 나뭇가지는 화면 양 끝까지)
  function parrot(x, y) {
    x += 0.12; // 앵무새 몸이 화면 가운데 오도록
    let d = circle(x, y, 0.16, 0.5, 0.2);
    let beak = ellipse(x, y, 0.38, 0.42, 0.12, 0.11, -0.5);
    beak = CUT(beak, circle(x, y, 0.33, 0.28, 0.08));
    d = U(d, beak);
    d = U(d, ellipse(x, y, 0.02, 0.1, 0.25, 0.42, -0.35));
    d = U(d, stick(x, y, -0.1, -0.18, -0.34, -0.95, 0.1, 0.015));
    d = U(d, Math.abs(y - (-0.27 + 0.025 * x)) - 0.03);            // 가지: 화면 끝까지
    d = U(d, stick(x, y, -1.3, -0.3, -1.55, -0.12, 0.018, 0.008)); // 잔가지
    d = U(d, stick(x, y, 1.1, -0.25, 1.35, -0.42, 0.018, 0.008));
    d = U(d, circle(x, y, 0.02, -0.25, 0.045));
    d = U(d, circle(x, y, 0.1, -0.24, 0.045));
    d = CUT(d, circle(x, y, 0.21, 0.56, 0.035));
    d = CUT(d, stick(x, y, 0.3, 0.46, 0.36, 0.38, 0.014));
    const wing = ellipse(x, y, -0.07, 0.02, 0.16, 0.36, -0.45);
    return [d, wing];
  }

  function shade([d, wing], edge) {
    const fill = clamp(0.5 - d / edge);
    if (!fill) return 0;
    const inner = clamp(-d / 0.09);
    let v = fill * (0.55 + 0.4 * inner);
    if (wing < 0) v = Math.max(v, fill * 0.95);
    return v;
  }

  // ── 움직이는 장면들 (매 프레임 계산)
  const line = (d) => smooth(CELL * 1.3, CELL * 0.15, Math.abs(d)); // 한 칸 굵기의 선

  // 바람: 화면 높이에 맞춰 줄 수가 달라짐
  let STREAMS = [];
  function wind(x, y, t) {
    let v = 0;
    for (let k = 0; k < STREAMS.length; k++) {
      const y0 = STREAMS[k]
        + 0.13 * Math.sin(x * 1.4 + t * 0.7 + k * 1.3)
        + 0.045 * Math.sin(x * 4.2 - t * 1.4 + k * 2.1);
      const dy = (y - y0) / 0.05;
      const gust = 0.5 + 0.5 * Math.sin(x * 2.4 - t * 2.4 + k * 1.7);
      v += Math.exp(-dy * dy) * gust * gust;
    }
    return Math.min(1, v) * 0.85;
  }

  // 나이테처럼 울퉁불퉁한 동심원. 중심이 천천히 떠다니고 원이 바깥으로 퍼짐
  function rings(x, y, t) {
    const cx = HX * (-0.3 + 0.2 * Math.sin(t * 0.13)), cy = HY * (0.1 + 0.15 * Math.cos(t * 0.11));
    const dx = x - cx, dy = y - cy;
    const a = Math.atan2(dy, dx);
    const r = Math.hypot(dx, dy) * (1 + 0.05 * Math.sin(a * 3 + t * 0.4) + 0.025 * Math.sin(a * 7 - t * 0.3));
    const base = 0.8 * Math.max(HX, HY);
    const outer = base * (1 + 0.18 * Math.sin(a * 2 + 1) + 0.09 * Math.sin(a * 5 + t * 0.2)); // 바깥 가장자리가 들쭉날쭉
    const band = Math.pow(0.5 + 0.5 * Math.cos((r * 9 - t * 0.5) * Math.PI * 2), 8);
    const broken = 0.55 + 0.45 * Math.sin(a * 40 + r * 30);  // 손으로 그은 듯 끊김
    return band * clamp(0.4 + broken) * smooth(outer, outer - 0.25, r) * 0.95;
  }

  // 세로 점선이 물결처럼 휘는 장면
  function waves(x, y, t) {
    const S = CELL * 3;                                     // 선 간격 = 세 칸 (격자에 맞춰야 선이 끊기지 않음)
    const cx = 0.25 * HX * Math.sin(t * 0.18);
    const w = 0.4 * HX * HX;
    const bend = 0.22 * HX * Math.sin(y * 1.6 + t * 0.5) * Math.exp(-((x - cx) ** 2) / w); // 가운데가 크게 휨
    const xd = x + bend;
    const dx = xd - Math.round(xd / S) * S;                 // 가장 가까운 선까지 거리
    const ln = smooth(CELL * 0.75, CELL * 0.25, Math.abs(dx));
    const dash = fract(y * 3.2 - t * 0.15) < 0.72 ? 1 : 0.15;  // 길게 끊어진 점선
    const fade = 0.55 + 0.45 * smooth(-HY, HY * 0.5, y);   // 위쪽이 더 진하게
    return ln * dash * fade * 0.9;
  }

  // 큰 원 궤도 + 점선 궤도 + 떠다니는 막대(속 빈 윤곽선)
  // 막대와 선의 위치는 PC 화면 기준(1.75 × 1.25)으로 적고, 화면 비율에 맞춰 늘이거나 줄입니다
  const BARS = [
    [-1.2, 0.9, 1.5, -0.2, 0.0], [0.2, 1.0, 0.9, -0.9, 1.3], [-0.9, -0.2, -0.1, 0.8, 2.1],
    [0.6, 0.7, 1.3, 0.2, 2.9], [-0.4, -0.5, 0.5, -0.1, 3.7], [0.9, -0.3, 1.0, -0.95, 4.4],
    [-1.4, -0.8, -0.6, -0.1, 5.2], [0.1, 0.3, 0.5, 0.85, 6.1],
  ];
  const LINES = [[-1.7, -1.085, 1.7, 0.785, 1], [0.2, 0.84, 1.1, -0.78, -1]]; // 점선 직선 (x1,y1,x2,y2,방향)
  let bars = [], lines = [], R = 0.95, dotC = [-0.5, -0.45], dotR = 0.75;
  function fitOrbit() {
    bars = BARS.map(([ax, ay, bx, by, s]) => [ax * SX, ay * SY, bx * SX, by * SY, s]);
    lines = LINES.map(([ax, ay, bx, by, dir]) => [ax * SX, ay * SY, bx * SX, by * SY, dir]);
    R = Math.min(0.76 * HY, 0.95 * HX);
    dotC = [-0.5 * SX, -0.45 * SY]; dotR = R * 0.78;
  }
  function segDist(x, y, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
    return [((x - ax) * dy - (y - ay) * dx) / L, ((x - ax) * dx + (y - ay) * dy) / L];
  }
  function orbit(x, y, t) {
    let v = 0;
    const cx = 0.05 * HX * Math.sin(t * 0.15), cy = 0;
    const r = Math.hypot(x - cx, y - cy), a = Math.atan2(y - cy, x - cx);
    v = Math.max(v, line(r - R));                                               // 큰 원
    const r2 = Math.hypot(x - dotC[0], y - dotC[1]);
    const a2 = Math.atan2(y - dotC[1], x - dotC[0]);
    if (Math.sin(a2 * 70 + t * 2) > 0.2) v = Math.max(v, line(r2 - dotR) * 0.8); // 점선 원
    for (const [ax, ay, bx, by, dir] of lines) {                                // 점선 직선
      const [d, along] = segDist(x, y, ax, ay, bx, by);
      if (Math.sin(along * 55 - dir * t * 3) > 0.3) v = Math.max(v, line(d) * 0.8);
    }
    const w = Math.max(0.06, CELL * 2.2);
    for (const [ax, ay, bx, by, s] of bars) {                                   // 막대: 미끄러지며 회전
      const ang = 0.15 * Math.sin(t * 0.25 + s), drift = 0.12 * Math.sin(t * 0.3 + s * 1.7);
      const mx = (ax + bx) / 2, my = (ay + by) / 2, c = Math.cos(ang), sn = Math.sin(ang);
      const hx = (bx - ax) / 2, hy = (by - ay) / 2;
      const ex = hx * c - hy * sn, ey = hx * sn + hy * c;
      const ox = mx + drift * ex, oy = my + drift * ey;
      v = Math.max(v, line(stick(x, y, ox - ex, oy - ey, ox + ex, oy + ey, w)));  // 속 빈 윤곽선
    }
    return v * (0.75 + 0.25 * Math.sin(a * 3 + t));
  }

  // "Yeobin Jeong" 글자를 화면 크기 캔버스에 그려 칸마다 덮인 정도를 잼
  function wordField(W, H, cw, ch, cols, rows) {
    const words = W < H ? WORD_TALL : WORD;
    const c = document.createElement("canvas");
    c.width = Math.ceil(W); c.height = Math.ceil(H);
    const g = c.getContext("2d");
    g.font = WORD_FONT.replace("{size}", 100);
    const widest = Math.max(...words.map((w) => g.measureText(w).width)) / 100;
    const lh = 0.95;                                       // 줄 간격 (글자 크기 배수)
    const size = Math.min((W * 0.86) / widest, (H * 0.62) / (words.length * lh));
    g.font = WORD_FONT.replace("{size}", Math.round(size));
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#000";
    words.forEach((w, k) => g.fillText(w, W / 2, H / 2 + (k - (words.length - 1) / 2) * size * lh + size * 0.04));
    const data = g.getImageData(0, 0, c.width, c.height).data;
    const out = new Float32Array(cols * rows);
    const f = [0.25, 0.5, 0.75];
    for (let r = 0, i = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++, i++) {
        let a = 0;
        for (const fy of f) for (const fx of f) {
          const px = Math.min(c.width - 1, ((k + fx) * cw) | 0), py = Math.min(c.height - 1, ((r + fy) * ch) | 0);
          a += data[(py * c.width + px) * 4 + 3];
        }
        out[i] = (a / 9 / 255) * 0.92;
      }
    }
    return out;
  }

  // ── 화면 격자
  let cols = 0, rows = 0, cw = 1, ch = 1, W = 0, H = 0, WX, WY, NOISE, VAL, STATIC = {};

  function measureChar() {
    const probe = document.createElement("span");
    probe.textContent = "M".repeat(20);
    pre.textContent = "";
    pre.append(probe);
    const r = probe.getBoundingClientRect();
    probe.remove();
    // 줄 높이는 글자 상자 높이가 아니라 글자 크기로 고정 (iOS에서 세로가 덜 차던 문제)
    const fs = parseFloat(getComputedStyle(pre).fontSize) || 11;
    pre.style.lineHeight = fs + "px";
    return { w: r.width / 20, h: fs };
  }

  let ready = false;
  function layout() {
    ready = false;
    W = hero.clientWidth; H = hero.clientHeight;
    const m = measureChar();
    if (!(m.w > 0) || !(m.h > 0)) return;
    cw = m.w; ch = m.h;
    cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
    const n = cols * rows;
    // 도형 크기: 가로 화면은 높이 기준, 세로 화면(휴대폰)은 너비 기준으로 크게
    const unit = W >= H ? Math.min(H * 0.4, W * 0.42) : Math.min(W * 0.75, H * 0.33);
    CELL = cw / unit;
    HX = W / 2 / unit; HY = H / 2 / unit;
    SX = HX / 1.75; SY = HY / 1.25;
    const nS = Math.max(5, Math.round((HY * 2) / 0.32));
    STREAMS = Array.from({ length: nS }, (_, k) => -HY * 0.92 + (k + 0.5) * (HY * 1.84) / nS);
    fitOrbit();
    WX = new Float32Array(n); WY = new Float32Array(n); NOISE = new Float32Array(n); VAL = new Float32Array(n);
    const P = new Float32Array(n);
    const edge = 1.4 * CELL;
    for (let r = 0, i = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++, i++) {
        const x = ((c + 0.5) * cw - W / 2) / unit, y = (H / 2 - (r + 0.5) * ch) / unit;
        WX[i] = x; WY[i] = y;
        NOISE[i] = fract(Math.sin(c * 12.9898 + r * 78.233) * 43758.5453);
        P[i] = shade(parrot(x, y), edge);
      }
    }
    STATIC = { parrot: P, word: wordField(W, H, cw, ch, cols, rows) };
    ready = true;
  }

  const MOVING = { wind, rings, waves, orbit };

  function sceneValue(name, i, t) {
    if (MOVING[name]) return MOVING[name](WX[i], WY[i], t);
    const f = STATIC[name];
    if (!f) return 0;
    const ripple = name === "word" ? 0.92 + 0.08 * Math.sin(WX[i] * 6 - t * 2)
      : 0.82 + 0.18 * Math.sin(WX[i] * 9 - t * 2.2 + Math.sin(WY[i] * 6 + t));
    return f[i] * ripple;
  }

  // 지금 보이는 장면과 각각의 진행도(0~1, 나타남 → 사라짐)
  function activeScenes(t) {
    const tt = t % LOOP, list = [];
    for (const [name, s, e] of TIMELINE) {
      for (const off of [0, -LOOP]) {
        const lt = tt - off;
        if (lt < s - FADE || lt > e + FADE) continue;
        list.push([name, smooth(s - FADE, s + FADE, lt), smooth(e - FADE, e + FADE, lt)]);
      }
    }
    return list;
  }

  function compute(t) {
    const scenes = activeScenes(t);
    for (let i = 0, n = cols * rows; i < n; i++) {
      // 칸마다 나타나고 사라지는 순간이 조금씩 달라 흩어지듯 바뀜 (왼쪽에서 오른쪽으로 쓸림)
      const th = 0.55 * clamp((WX[i] + HX) / (2 * HX)) + 0.45 * NOISE[i];
      let v = 0;
      for (const [name, appear, vanish] of scenes) {
        const on = smooth(th - 0.15, th + 0.15, appear * 1.3 - 0.15) * (1 - smooth(th - 0.15, th + 0.15, vanish * 1.3 - 0.15));
        if (on <= 0.001) continue;
        v = Math.max(v, sceneValue(name, i, t) * on);  // 겹치는 장면은 진한 쪽이 보임
      }
      VAL[i] = clamp(v);
    }
  }

  function draw() {
    const L = RAMP.length - 1;
    let out = "";
    for (let r = 0, i = 0; r < rows; r++) {
      let row = "";
      for (let c = 0; c < cols; c++, i++) row += RAMP[Math.round(VAL[i] * L)];
      out += row + "\n";
    }
    pre.textContent = out;
  }

  function frame(t) {
    if (!ready) return;
    compute(t);
    draw();
  }

  // ── 실행 제어
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STILL = 16.5; // 동작 줄이기: 앵무새 장면
  let visible = true, raf = 0, last = 0;
  const start = performance.now();
  // 테스트용: 주소 끝에 ?t=초 를 붙이면 그 시점부터 재생
  const t0 = parseFloat(new URLSearchParams(location.search).get("t")) || 0;
  const now_ = () => t0 + (performance.now() - start) / 1000;

  function loop(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    if (now - last >= 1000 / FPS) { last = now; frame(now_()); }
    raf = requestAnimationFrame(loop);
  }
  const play = () => { if (!raf && !reduce) raf = requestAnimationFrame(loop); };

  function init() {
    layout();
    frame(reduce ? STILL : now_());
    play();
  }

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; play(); }).observe(hero);
  document.addEventListener("visibilitychange", play);
  // 휴대폰은 스크롤할 때 주소창 때문에 높이가 자주 바뀌므로, 너비가 바뀔 때만 다시 계산
  let rt, lastW = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === lastW && innerWidth < 760) return;
    lastW = innerWidth;
    clearTimeout(rt); rt = setTimeout(init, 150);
  });

  const header = document.querySelector(".site-header");
  const onScroll = () => header.classList.toggle("solid", scrollY > hero.offsetHeight - header.offsetHeight);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  (document.fonts ? document.fonts.ready : Promise.resolve()).then(init);
})();
