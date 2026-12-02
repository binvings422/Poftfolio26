(() => {
  const list = document.getElementById("project-list");
  const filters = document.querySelector(".filters");
  const grid = document.getElementById("project-grid");
  const work = document.querySelector(".work");
  document.getElementById("year").textContent = new Date().getFullYear();

  const pad = (n) => String(n).padStart(2, "0");
  const yearText = (y) => (y ? y : '<span class="placeholder">YYYY</span>');

  // 연도 내림차순, 연도 없는 작업은 뒤로
  const projects = [...PROJECTS].sort((a, b) => (b.year || 0) - (a.year || 0));

  // ── 목록 그리기
  list.innerHTML = projects
    .map(
      (p, i) => `
      <li data-cats="${p.categories.join("|")}">
        <a href="project.html#${p.id}" data-id="${p.id}">
          <span class="no">${pad(i + 1)}</span>
          <span class="title">${p.title}<small>${p.type}</small></span>
          <span class="cat">${p.categories.join(", ")}</span>
          <span class="year">${yearText(p.year)}</span>
        </a>
      </li>`
    )
    .join("");
  // ── 오른쪽 이미지 그리드 (PC)
  grid.innerHTML = projects
    .map(
      (p) => `
      <a class="card" href="project.html#${p.id}" data-id="${p.id}" data-cats="${p.categories.join("|")}">
        <figure class="ph"${p.cover ? ` style="background-image:url('${p.cover}')"` : ""}>${p.cover ? "" : "Cover image"}</figure>
        <span class="card-cap"><span>${p.title}</span><span class="year">${yearText(p.year)}</span></span>
      </a>`
    )
    .join("");

  const empty = document.createElement("p");
  empty.className = "empty";
  empty.textContent = "이 카테고리의 작업은 준비 중입니다.";
  empty.hidden = true;
  list.after(empty);

  const wc = document.getElementById("work-count");
  if (wc) wc.textContent = `(${PROJECTS.length})`;

  // ── 필터 버튼
  const count = (c) => PROJECTS.filter((p) => p.categories.includes(c)).length;
  const buttons = ["All", ...CATEGORIES].map((c) => {
    const n = c === "All" ? PROJECTS.length : count(c);
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.cat = c;
    b.innerHTML = `${c}<sup>${n}</sup>`;
    b.setAttribute("aria-pressed", c === "All");
    b.addEventListener("click", () => apply(c));
    filters.append(b);
    return b;
  });

  function apply(cat) {
    buttons.forEach((b) => b.setAttribute("aria-pressed", b.dataset.cat === cat));
    let shown = 0;
    list.querySelectorAll("li").forEach((li) => {
      const on = cat === "All" || li.dataset.cats.split("|").includes(cat);
      li.classList.toggle("hidden", !on);
      if (on) li.querySelector(".no").textContent = pad(++shown);
    });
    grid.querySelectorAll(".card").forEach((c) => {
      c.classList.toggle("hidden", !(cat === "All" || c.dataset.cats.split("|").includes(cat)));
    });
    empty.hidden = shown > 0;
    const hash = cat === "All" ? "#work" : "#" + encodeURIComponent(cat);
    history.replaceState(null, "", hash);
  }

  // 주소에 카테고리가 있으면 그 필터로 시작 (예: portfolio.html#Editorial)
  const initial = decodeURIComponent(location.hash.slice(1));
  if (CATEGORIES.includes(initial)) apply(initial);

  // ── 목록과 그리드 연결: 한쪽에 마우스를 올리면 같은 작업이 양쪽에서 강조됨
  const links = work.querySelectorAll("a[data-id]");
  work.addEventListener("mouseover", (e) => {
    const a = e.target.closest("a[data-id]");
    if (!a) return;
    work.classList.add("hovering");
    links.forEach((l) => l.classList.toggle("active", l.dataset.id === a.dataset.id));
  });
  work.addEventListener("mouseleave", () => {
    work.classList.remove("hovering");
    links.forEach((l) => l.classList.remove("active"));
  });
})();
