// ─────────────────────────────────────────────
// 랜딩 배경 애니메이션
//
// 여러 장면이 시간표(TIMELINE)에 따라 서로 겹치고, 움직이고, 흩어지며 바뀝니다.
//   바람 · 나이테 원 · 앵무새 · 휘는 점선 물결 · 궤도선과 막대 · Yeobin Jeong
// 표현은 두 가지이고 같은 계산을 씁니다.
//   - ASCII : 글자로 그림 (<pre>)
//   - DOTS  : 하프톤 점과 링으로 그림 (<canvas>)
// 이미지·영상 없이 수식과 글꼴로만 그리므로 이 파일 하나로 끝납니다.
// - 화면에 보이지 않거나 탭이 숨겨지면 멈춤
// - '동작 줄이기' 설정 사용자에게는 멈춘 한 장면만 표시
// - 초당 약 24프레임으로 제한
// ─────────────────────────────────────────────
(() => {
  const hero = document.querySelector(".hero");
  const pre = document.getElementById("ascii");
  const canvas = document.getElementById("dots");
  if (!hero || !pre || !canvas) return;
  const ctx = canvas.getContext("2d");

  // ── 조절하기 쉬운 값들
  const INK = getComputedStyle(document.documentElement).getPropertyValue("--ascii").trim() || "#4a4a4a";
  const RAMP = " .:-~=+*?7IYVXAHNM";   // ASCII: 밝음 → 어두움
  const WORD = "Yeobin Jeong";          // 타이포 장면 글자
  const WORD_FONT = '700 {size}px "Helvetica Neue", Helvetica, Arial, sans-serif';
  const FPS = 24;
  const DOT_GAP = () => (innerWidth < 760 ? 10 : 12); // 하프톤 점 간격(px)

  // 장면 시간표 (초). 앞뒤 장면과 FADE 만큼 겹쳐서 함께 보입니다.
  // [장면 이름, 시작, 끝]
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

  // ── 앵무새 (화면 중앙, 나뭇가지는 화면 양 끝까지)
  function parrot(x, y) {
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
    if (wing !== 1 && wing < 0) v = Math.max(v, fill * 0.95);
    return v;
  }

  // ── 움직이는 장면들 (매 프레임 계산). x, y는 화면 중앙 기준 좌표, CELL은 한 칸 크기
  let CELL = 0.03;
  const line = (d, w = 1) => smooth(CELL * (0.9 * w + 0.4), CELL * 0.15 * w, Math.abs(d)); // 가는 선

  const STREAMS = [-0.7, -0.38, -0.08, 0.22, 0.5, 0.78];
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
    const cx = -0.55 + 0.35 * Math.sin(t * 0.13), cy = 0.15 + 0.2 * Math.cos(t * 0.11);
    const dx = x - cx, dy = y - cy;
    const a = Math.atan2(dy, dx);
    const r = Math.hypot(dx, dy) * (1 + 0.05 * Math.sin(a * 3 + t * 0.4) + 0.025 * Math.sin(a * 7 - t * 0.3));
    const outer = 1.35 + 0.25 * Math.sin(a * 2 + 1) + 0.12 * Math.sin(a * 5 + t * 0.2); // 바깥 가장자리가 들쭉날쭉
    const band = Math.pow(0.5 + 0.5 * Math.cos((r * 9 - t * 0.5) * Math.PI * 2), 8);
    const broken = 0.55 + 0.45 * Math.sin(a * 40 + r * 30);  // 손으로 그은 듯 끊김
    return band * clamp(0.4 + broken) * smooth(outer, outer - 0.25, r) * 0.95;
  }

  // 세로 점선이 물결처럼 휘는 장면
  function waves(x, y, t) {
    const S = CELL * 3;                                     // 선 간격 = 세 칸 (격자에 맞춰야 선이 끊기지 않음)
    const cx = 0.4 * Math.sin(t * 0.18);
    const bend = 0.38 * Math.sin(y * 1.6 + t * 0.5) * Math.exp(-((x - cx) ** 2) / 0.7); // 가운데가 크게 휨
    const xd = x + bend;
    const dx = xd - Math.round(xd / S) * S;                 // 가장 가까운 선까지 거리
    const ln = smooth(CELL * 0.75, CELL * 0.25, Math.abs(dx));
    const dash = fract(y * 3.2 - t * 0.15) < 0.72 ? 1 : 0.15;  // 길게 끊어진 점선
    const fade = 0.55 + 0.45 * smooth(-1.4, 0.6, y);       // 위쪽이 더 진하게
    return ln * dash * fade * 0.9;
  }

  // 큰 원 궤도 + 점선 궤도 + 떠다니는 막대(속 빈 윤곽선)
  const BARS = [
    [-1.2, 0.9, 1.5, -0.2, 0.0], [0.2, 1.0, 0.9, -0.9, 1.3], [-0.9, -0.2, -0.1, 0.8, 2.1],
    [0.6, 0.7, 1.3, 0.2, 2.9], [-0.4, -0.5, 0.5, -0.1, 3.7], [0.9, -0.3, 1.0, -0.95, 4.4],
    [-1.4, -0.8, -0.6, -0.1, 5.2], [0.1, 0.3, 0.5, 0.85, 6.1],
  ];
  function orbit(x, y, t) {
    let v = 0;
    const cx = 0.1 + 0.08 * Math.sin(t * 0.15), cy = 0.02;
    const r = Math.hypot(x - cx, y - cy), a = Math.atan2(y - cy, x - cx);
    v = Math.max(v, line(r - 0.95));                                           // 큰 원
    const r2 = Math.hypot(x + 0.5, y + 0.45);
    v = Math.max(v, line(r2 - 0.75) * (Math.sin(Math.atan2(y + 0.45, x + 0.5) * 70 + t * 2) > 0.2 ? 1 : 0) * 0.8); // 점선 원
    // 점선 직선 두 개
    const l1 = (y - (0.55 * x - 0.15)) / Math.hypot(1, 0.55);
    v = Math.max(v, line(l1) * (Math.sin((x * 0.9 + y * 0.5) * 55 - t * 3) > 0.3 ? 0.8 : 0));
    const l2 = (y - (-1.8 * x + 1.2 + 0.1 * Math.sin(t * 0.3))) / Math.hypot(1, 1.8);
    v = Math.max(v, line(l2) * (Math.sin((x * 0.5 - y * 0.9) * 55 + t * 3) > 0.3 ? 0.8 : 0));
    // 막대: 각자 천천히 미끄러지고 회전
    for (const [ax, ay, bx, by, s] of BARS) {
      const ang = 0.15 * Math.sin(t * 0.25 + s), drift = 0.12 * Math.sin(t * 0.3 + s * 1.7);
      const mx = (ax + bx) / 2, my = (ay + by) / 2, c = Math.cos(ang), sn = Math.sin(ang);
      const hx = (bx - ax) / 2, hy = (by - ay) / 2;
      const ex = hx * c - hy * sn, ey = hx * sn + hy * c;
      const ox = mx + drift * ex, oy = my + drift * ey;
      const d = stick(x, y, ox - ex, oy - ey, ox + ex, oy + ey, Math.max(0.06, CELL * 2.2));
      v = Math.max(v, line(d));                                                // 속 빈 윤곽선
    }
    return v * (0.75 + 0.25 * Math.sin(a * 3 + t));
  }

  // "Yeobin Jeong" 글자를 화면 크기 캔버스에 그려 칸마다 덮인 정도를 잼
  function wordField(W, H, cw, ch, cols, rows) {
    const c = document.createElement("canvas");
    c.width = Math.ceil(W); c.height = Math.ceil(H);
    const g = c.getContext("2d");
    let size = 100;
    g.font = WORD_FONT.replace("{size}", size);
    size = Math.min((W * 0.86) / (g.measureText(WORD).width / size), H * 0.36);
    g.font = WORD_FONT.replace("{size}", Math.round(size));
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#000";
    g.fillText(WORD, W / 2, H / 2 + size * 0.04);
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

  // ── 표현 방식
  let mode = "dots";
  try { mode = localStorage.getItem("hero-mode") || "dots"; } catch (e) {}

  // ── 화면 격자
  let cols = 0, rows = 0, cw = 1, ch = 1, W = 0, H = 0, WX, WY, NOISE, VAL, STATIC = {};

  function measureChar() {
    const probe = document.createElement("span");
    probe.textContent = "M".repeat(20);
    pre.textContent = "";
    pre.append(probe);
    const r = probe.getBoundingClientRect();
    probe.remove();
    return { w: r.width / 20, h: r.height || parseFloat(getComputedStyle(pre).fontSize) };
  }

  let ready = false;
  function layout() {
    ready = false;
    W = hero.clientWidth; H = hero.clientHeight;
    pre.hidden = mode !== "ascii";
    canvas.hidden = mode === "ascii";
    if (mode === "ascii") {
      const m = measureChar();
      if (!(m.w > 0) || !(m.h > 0)) return;
      cw = m.w; ch = m.h;
    } else {
      cw = ch = DOT_GAP();
      const dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
    const n = cols * rows;
    const unit = Math.min(H * 0.4, W * (W > 900 ? 0.42 : 0.6));
    CELL = cw / unit;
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
      for (const off of [0, -LOOP]) {               // 이어지는 바퀴도 확인
        const lt = tt - off;
        if (lt < s - FADE || lt > e + FADE) continue;
        const appear = smooth(s - FADE, s + FADE, lt);
        const vanish = smooth(e - FADE, e + FADE, lt);
        list.push([name, appear, vanish]);
      }
    }
    return list;
  }

  // 마우스 주변 돋보기
  const mouse = { x: -1e4, y: -1e4, k: 0 };
  hero.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = hero.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.k = 1;
  });
  hero.addEventListener("pointerleave", () => { mouse.k = 0; });
  let lens = 0;

  function compute(t) {
    const scenes = activeScenes(t);
    for (let i = 0, n = cols * rows; i < n; i++) {
      // 칸마다 나타나고 사라지는 순간이 조금씩 달라 흩어지듯 바뀜 (왼쪽에서 오른쪽으로 쓸림)
      const th = 0.55 * clamp((WX[i] + 1.8) / 3.6) + 0.45 * NOISE[i];
      let v = 0;
      for (const [name, appear, vanish] of scenes) {
        const on = smooth(th - 0.15, th + 0.15, appear * 1.3 - 0.15) * (1 - smooth(th - 0.15, th + 0.15, vanish * 1.3 - 0.15));
        if (on <= 0.001) continue;
        v = Math.max(v, sceneValue(name, i, t) * on);  // 겹치는 장면은 진한 쪽이 보임
      }
      VAL[i] = clamp(v);
    }
  }

  function drawAscii() {
    const L = RAMP.length - 1;
    let out = "";
    for (let r = 0, i = 0; r < rows; r++) {
      let line_ = "";
      for (let c = 0; c < cols; c++, i++) line_ += RAMP[Math.round(VAL[i] * L)];
      out += line_ + "\n";
    }
    pre.textContent = out;
  }

  function drawDots() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = ctx.strokeStyle = INK;
    lens += ((mouse.k ? 1 : 0) - lens) * 0.15;
    const R = cw * 9, R2 = R * R;
    const dots = new Path2D(), rings_ = new Path2D(), faint = new Path2D();
    for (let r = 0, i = 0; r < rows; r++) {
      const y = (r + 0.5) * ch;
      for (let c = 0; c < cols; c++, i++) {
        const x = (c + 0.5) * cw;
        let v = VAL[i];
        if (lens > 0.01) {
          const dx = x - mouse.x, dy = y - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < R2 * 2.5) v = Math.min(1, v + 0.55 * lens * Math.exp(-d2 / R2));
        }
        if (v < 0.12) {
          dots.rect(x - 0.7, y - 0.7, 1.4, 1.4);
        } else {
          const rad = cw * (0.12 + 0.36 * v);
          const p = v < 0.35 ? faint : rings_;
          p.moveTo(x + rad, y);
          p.arc(x, y, rad, 0, Math.PI * 2);
        }
      }
    }
    ctx.globalAlpha = 0.5; ctx.fill(dots);
    ctx.lineWidth = 0.9;
    ctx.globalAlpha = 0.45; ctx.stroke(faint);
    ctx.globalAlpha = 1; ctx.stroke(rings_);
  }

  function frame(t) {
    if (!ready) return;
    compute(t);
    mode === "ascii" ? drawAscii() : drawDots();
  }

  // ── 실행 제어
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STILL = 15.5; // 동작 줄이기: 앵무새 장면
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

  // ── ASCII / DOTS 전환 버튼
  const toggle = document.querySelector(".mode-toggle");
  if (toggle) {
    const sync = () => toggle.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === mode));
    toggle.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || b.dataset.mode === mode) return;
      mode = b.dataset.mode;
      try { localStorage.setItem("hero-mode", mode); } catch (err) {}
      sync(); init();
    });
    sync();
  }

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; play(); }).observe(hero);
  document.addEventListener("visibilitychange", play);
  let rt;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(init, 150); });

  const header = document.querySelector(".site-header");
  const onScroll = () => header.classList.toggle("solid", scrollY > hero.offsetHeight - header.offsetHeight);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  (document.fonts ? document.fonts.ready : Promise.resolve()).then(init);
})();
