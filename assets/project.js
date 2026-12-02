(() => {
  document.getElementById("year").textContent = new Date().getFullYear();
  const root = document.getElementById("project");
  // 주소 형식: project.html#arka (예전 형식 project.html?id=arka 도 지원)
  const id = location.hash.slice(1) || new URLSearchParams(location.search).get("id");
  addEventListener("hashchange", () => location.reload());
  const i = PROJECTS.findIndex((p) => p.id === id);

  if (i < 0) {
    root.innerHTML = `<section class="project-head"><h1>Not found</h1><p><a href="portfolio.html#work">← All projects</a></p></section>`;
    return;
  }

  const p = PROJECTS[i];
  const next = PROJECTS[(i + 1) % PROJECTS.length];
  document.title = `${p.title} — Yeobin Jeong`;

  // 이미지가 없으면 자리표시자 5칸 (첫 칸과 마지막 칸은 가로로 길게)
  const imgs = p.images.length ? p.images : Array(5).fill(null);
  const figures = imgs
    .map((src, n) => {
      const full = n === 0 || n === imgs.length - 1 ? "full" : "";
      const inner = src
        ? `<img src="${src}" alt="${p.title} ${n + 1}" loading="lazy" />`
        : `<div class="ph">Image ${String(n + 1).padStart(2, "0")}</div>`;
      return `<figure class="${full}">${inner}</figure>`;
    })
    .join("");

  root.innerHTML = `
    <section class="project-head">
      <h1>${p.title}</h1>
      <dl class="project-meta">
        <dt>Year</dt><dd>${p.year || "YYYY"}</dd>
        <dt>Client</dt><dd>${p.client}</dd>
        <dt>Type</dt><dd>${p.type}</dd>
        <dt>Category</dt><dd>${p.categories.join(", ")}</dd>
      </dl>
      <p class="project-summary">${p.summary}</p>
    </section>
    <section class="project-images">${figures}</section>
    <nav class="project-nav">
      <a href="portfolio.html#work">← All projects</a>
      <a class="next" href="project.html#${next.id}">Next project<strong>${next.title} →</strong></a>
    </nav>`;
})();
