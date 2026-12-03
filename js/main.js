async function loadProducts() {
  const res = await fetch('data/products.json');
  return await res.json();
}

function fmtPrice(p) {
  if (p.currency === 'CNY') return '¥' + p.price;
  if (p.currency === 'USD') return '$' + p.price.toFixed(2);
  return p.price;
}

function categoryName(data, id) {
  const c = data.meta.categories.find(x => x.id === id);
  return c || { id, name: id, en: '' };
}

// 产品主图上的流动光带 overlay（复刻 RIDE 的暖橙流光动效）
function lightWaveOverlay(id) {
  return `
  <svg class="light-overlay" viewBox="0 0 440 440" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <defs>
      <radialGradient id="glow-${id}">
        <stop offset="0" stop-color="currentColor" stop-opacity="0.8"/>
        <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
      </radialGradient>
      <filter id="blur-${id}"><feGaussianBlur stdDeviation="11"/></filter>
    </defs>
    <g class="ambient-light" filter="url(#blur-${id})">
      <circle cx="110" cy="140" r="80" fill="url(#glow-${id})"
        data-ride-motion="transform"
        data-values="110 140;260 90;320 180;110 140"
        data-duration="8.4" data-times="0;0.36;0.69;1"
        data-splines="0.35 0 0.61 1;0.35 0 0.61 1;0.35 0 0.61 1"
        data-transform="translate"/>
    </g>
    <path class="light-wave" fill="none" stroke="currentColor" stroke-width="1.6"
      stroke-linecap="round" filter="url(#blur-${id})" opacity="0.55"
      d="M-54 413 C40 393 91 305 164 266 C248 221 273 202 325 146 C369 98 418 70 500 83"
      data-ride-motion="d"
      data-values="M-54 413 C40 393 91 305 164 266 C248 221 273 202 325 146 C369 98 418 70 500 83;M-54 431 C42 410 84 341 167 268 C223 219 280 240 342 169 C395 106 418 68 500 71;M-54 395 C35 364 94 293 167 248 C249 198 276 224 335 158 C378 109 420 83 500 93;M-54 413 C40 393 91 305 164 266 C248 221 273 202 325 146 C369 98 418 70 500 83"
      data-duration="8.4" data-times="0;0.29;0.63;1"
      data-splines="0.37 0 0.60 1;0.35 0 0.63 1;0.37 0 0.60 1"/>
  </svg>`;
}

function entryHtml(p, idx, data, list) {
  const cat = categoryName(data, p.category);
  const price = fmtPrice(p);
  const sizes = (p.sizes || []).join(' / ');

  const images = p.images && p.images.length ? p.images : [p.image].filter(Boolean);
  const mainImg = images[0] || p.image || '';

  const heroImg = mainImg
    ? `<div class="hero-stage"><img src="${mainImg}" alt="${p.name}">${lightWaveOverlay(p.id)}</div>`
    : '';

  let pictures = '';
  if (mainImg) {
    // 多图左右滑动画廊：所有图（含主图）都可滑动浏览
    const allImgs = images.length ? images : [mainImg];
    pictures = `
    <div class="pic-gallery" data-product="${p.id}">
      <div class="pic-track">
        ${allImgs.map((g, gi) => `<div class="pic-slide"><img src="${g}" alt="${p.name} ${gi + 1}" loading="lazy"></div>`).join('')}
      </div>
      ${allImgs.length > 1 ? `
      <button class="pic-arrow pic-prev" aria-label="上一张">‹</button>
      <button class="pic-arrow pic-next" aria-label="下一张">›</button>
      <div class="pic-dots">${allImgs.map((_, gi) => `<button aria-label="第 ${gi + 1} 张"></button>`).join('')}</div>
      ` : ''}
    </div>`;
  }

  const features = p.features || [];
  let annotation = '';
  if (features.length) {
    annotation = `
    <div class="spec-head"><h4>结构与材质</h4></div>
    <ul class="annotation-key">
      ${features.map((f, i) => `
        <li>
          <span class="annotation-number">${i + 1}</span>
          <p><strong>${f.title || ''}</strong>${f.text || f}</p>
        </li>`).join('')}
    </ul>`;
  }

  const specs = p.specs || [];
  let specList = '';
  if (specs.length) {
    specList = `
    <div class="spec-head"><h4>规格参数</h4></div>
    <dl class="spec-list">
      ${specs.map(s => `<div><dt>${s.k}</dt><dd>${s.v}</dd></div>`).join('')}
    </dl>`;
  }

  let sizeTable = '';
  if (p.sizeTable && p.sizeTable.length) {
    sizeTable = `
    <div class="spec-head"><h4>尺码表</h4></div>
    <table class="size-table">
      ${p.sizeTable.map((row, ri) => {
        const cells = row.map(c => ri === 0 ? `<th>${c}</th>` : `<td>${c}</td>`).join('');
        return `<tr>${cells}</tr>`;
      }).join('')}
    </table>`;
  }

  const desc = p.desc ? `<p class="uses"><b>适用</b>${p.desc}</p>` : '';
  const tagline = p.en ? `<div class="detail-model">${p.en}</div>` : '';
  const colors = (p.colors && p.colors.length) ? p.colors.join(' / ') : '';

  const prev = idx > 0 ? list[idx - 1] : null;
  const next = idx < list.length - 1 ? list[idx + 1] : null;

  return `
  <article class="entry" id="p-${p.id}">
    <section class="hero">
      <div class="hero-top">
        <span class="brandmark">
          <img class="logosvg" src="images/logo-lilac.png" alt="antspro">
        </span>
        <span class="edition">${cat.en}</span>
      </div>
      <h2 class="reveal">${p.name}</h2>
      <div class="hero-model">${p.series || cat.name}</div>
      ${heroImg}
    </section>

    <section class="detail">
      <div class="detail-subheading">
        <h3>${p.name}</h3>
        ${tagline}
      </div>
      <dl class="facts">
        <div><dt>零售价</dt><dd>${price}</dd></div>
        <div><dt>分类</dt><dd>${cat.name}</dd></div>
        <div><dt>尺寸</dt><dd>${sizes || '—'}</dd></div>
        ${colors ? `<div><dt>颜色</dt><dd>${colors}</dd></div>` : ''}
      </dl>
      ${pictures}
      ${annotation}
      ${specList}
      ${sizeTable}
      ${desc}
    </section>

    <nav class="chapter-links" aria-label="产品翻页">
      ${prev ? `<a href="#p-${prev.id}">← ${prev.name}</a>` : `<a href="#directory">产品目录</a>`}
      ${next ? `<a href="#p-${next.id}">${next.name} →</a>` : `<a href="#directory">产品目录</a>`}
    </nav>
  </article>`;
}

function buildDirectory(data) {
  const groups = data.meta.categories.map(c => ({
    ...c,
    products: data.products.filter(p => p.category === c.id)
  })).filter(g => g.products.length > 0);

  return groups.map(g => `
    <div>
      <h2>${g.name} · ${g.en}</h2>
      <ul>
        ${g.products.map(p => `
          <a href="#p-${p.id}"><strong>${p.name}</strong><small>${fmtPrice(p)}</small></a>
        `).join('')}
      </ul>
    </div>`).join('');
}

// ---------- 动效：平滑滚动 + reveal + 光带动画 ----------
function initMotion() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // 1. 平滑锚点滚动（目录 / 翻页）
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    e.preventDefault();
    const el = target.matches('[tabindex="-1"], .entry, summary')
      ? target
      : target;
    el.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
    history.pushState(null, '', link.hash);
    if (el.matches('summary') || el.tagName === 'SUMMARY') {
      const details = el.parentElement;
      if (details) details.open = true;
    }
  });

  // 2. 滚动 reveal（产品板块淡入上移）
  const revealEls = document.querySelectorAll('.entry');
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        reveal.unobserve(entry.target);
      }
    }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
  revealEls.forEach(el => reveal.observe(el));

  // 3. 光带动画：视口内才播放
  const overlayStages = document.querySelectorAll('.hero-stage');
  const visible = new Set();
  const flowObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const svg = entry.target.querySelector('.light-overlay');
      if (!svg) continue;
      if (entry.isIntersecting) visible.add(svg);
      else visible.delete(svg);
      window.svgMotion.sync(svg, visible.has(svg), reduced.matches);
    }
  }, { rootMargin: '200px 0px' });
  overlayStages.forEach(el => flowObserver.observe(el));

  // 4. 封面标题渐入（页面加载后）
  requestAnimationFrame(() => {
    document.querySelector('.cover h1')?.classList.add('in-view');
    setTimeout(() => document.querySelector('.cover-sub')?.classList.add('in-view'), 150);
  });

  // 5. 封面轮播（左右滑动）
  initCoverCarousel(reduced);

  // 6. 产品多图滑动
  initPicGalleries(reduced);
}

// ---------- 封面轮播 ----------
function initCoverCarousel(reduced) {
  const carousel = document.getElementById('cover-carousel');
  if (!carousel) return;
  const slides = carousel.querySelector('.cover-slides');
  const items = [...carousel.querySelectorAll('.cover-slide')];
  const prevBtn = document.getElementById('cover-prev');
  const nextBtn = document.getElementById('cover-next');
  const dotsBox = document.getElementById('cover-dots');
  if (!items.length) return;

  let index = 0;
  let timer = null;

  // 圆点
  const dots = items.map((_, i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', '第 ' + (i + 1) + ' 张');
    b.addEventListener('click', () => go(i, true));
    dotsBox.appendChild(b);
    return b;
  });

  function go(i, user) {
    index = (i + items.length) % items.length;
    slides.style.transform = 'translateX(' + (-index * 100) + '%)';
    dots.forEach((d, k) => d.classList.toggle('active', k === index));
    if (user) restart();
  }

  function next() { go(index + 1, false); }
  function prev() { go(index - 1, false); }

  function start() {
    if (reduced.matches) return;
    stop();
    timer = setInterval(next, 4500);
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  function restart() { start(); }

  nextBtn.addEventListener('click', () => { next(); restart(); });
  prevBtn.addEventListener('click', () => { prev(); restart(); });

  // 触摸/拖拽滑动
  let startX = null;
  carousel.addEventListener('touchstart', e => {
    startX = e.touches[0].clientX; stop();
  }, { passive: true });
  carousel.addEventListener('touchend', e => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) { dx < 0 ? next() : prev(); }
    startX = null; restart();
  }, { passive: true });

  // 鼠标拖拽（桌面）
  let mouseX = null;
  carousel.addEventListener('mousedown', e => {
    mouseX = e.clientX; stop();
    e.preventDefault();
  });
  carousel.addEventListener('mouseup', e => {
    if (mouseX === null) return;
    const dx = e.clientX - mouseX;
    if (Math.abs(dx) > 40) { dx < 0 ? next() : prev(); }
    mouseX = null; restart();
  });
  carousel.addEventListener('mouseleave', () => {
    if (mouseX !== null) { mouseX = null; restart(); }
  });

  go(0, false);
  start();
}

// ---------- 产品多图滑动（每个产品下方的小图） ----------
function initPicGalleries(reduced) {
  document.querySelectorAll('.pic-gallery').forEach(g => {
    const track = g.querySelector('.pic-track');
    const slides = [...g.querySelectorAll('.pic-slide')];
    const prevBtn = g.querySelector('.pic-prev');
    const nextBtn = g.querySelector('.pic-next');
    const dots = [...g.querySelectorAll('.pic-dots button')];
    if (slides.length < 2) return;

    let index = 0;
    function go(i) {
      index = (i + slides.length) % slides.length;
      track.style.transform = 'translateX(' + (-index * 100) + '%)';
      dots.forEach((d, k) => d.classList.toggle('active', k === index));
    }
    function next() { go(index + 1); }
    function prev() { go(index - 1); }

    if (nextBtn) nextBtn.addEventListener('click', next);
    if (prevBtn) prevBtn.addEventListener('click', prev);
    dots.forEach((d, k) => d.addEventListener('click', () => go(k)));

    // 触摸滑动
    let startX = null;
    g.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
    g.addEventListener('touchend', e => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) { dx < 0 ? next() : prev(); }
      startX = null;
    }, { passive: true });

    // 鼠标拖拽
    let mouseX = null;
    g.addEventListener('mousedown', e => { mouseX = e.clientX; e.preventDefault(); });
    g.addEventListener('mouseup', e => {
      if (mouseX === null) return;
      const dx = e.clientX - mouseX;
      if (Math.abs(dx) > 40) { dx < 0 ? next() : prev(); }
      mouseX = null;
    });
    g.addEventListener('mouseleave', () => { mouseX = null; });

    go(0);
  });
}

async function render() {
  const data = await loadProducts();
  document.title = data.meta.title + ' | ' + data.meta.brand;

  document.getElementById('cover-title').textContent = data.meta.coverTitle || data.meta.title;
  document.getElementById('cover-sub').textContent = data.meta.subtitle || '';
  document.getElementById('cover-edition').textContent = data.meta.edition || '';
  document.getElementById('cover-tagline').textContent = data.meta.tagline || '';

  if (data.meta.coverImage) {
    // 封面已改为轮播（6 张 cover-01~06），此处保留兼容但不再使用
  }

  document.getElementById('directory-groups').innerHTML = buildDirectory(data);

  const list = data.products;
  document.getElementById('main').innerHTML = list.map((p, i) => entryHtml(p, i, data, list)).join('');

  document.getElementById('year').textContent = new Date().getFullYear();

  initMotion();
}

render();
