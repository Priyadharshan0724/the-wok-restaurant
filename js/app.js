(() => {
  const DATA = window.THE_WOK_DATA;
  if (!DATA) return;

  const formatINR = (n) => "₹" + Number(n).toLocaleString("en-IN");
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  /* =========================================================
     1. TOP NAV, SCROLL PROGRESS & BOTTOM TICKER
     ========================================================= */
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const navScrollProgress = document.getElementById("navScrollProgress");
  const navMobileToggle = document.getElementById("navMobileToggle");
  const navMobileDrawer = document.getElementById("navMobileDrawer");

  navMobileToggle.addEventListener("click", () => {
    navMobileDrawer.classList.toggle("open");
  });
  navMobileDrawer.querySelectorAll("a, button").forEach((el) => {
    el.addEventListener("click", () => navMobileDrawer.classList.remove("open"));
  });

  // Populate infinite ticker
  const tickerTrack = document.getElementById("tickerTrack");
  const tickerHtml = DATA.tickerItems
    .map((txt) => `<span class="ticker-item">${txt} <span class="ticker-star">✦</span></span>`)
    .join("");
  tickerTrack.innerHTML = tickerHtml + tickerHtml;

  let sectionOffsets = [];
  function measureSections() {
    sectionOffsets = ["hero", "cocktails", "menu-book", "kitchen"].map((id) => {
      const el = document.getElementById(id);
      return { id, top: el ? el.offsetTop : 0 };
    });
  }

  function updateNavOnScroll() {
    const sy = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    navScrollProgress.style.width = `${clamp((sy / maxScroll) * 100, 0, 100)}%`;

    let activeId = "hero";
    const probe = sy + window.innerHeight * 0.32;
    for (const s of sectionOffsets) {
      if (probe >= s.top) activeId = s.id;
    }
    navLinks.forEach((a) => {
      a.classList.toggle("active", a.dataset.section === activeId);
    });
  }

  /* =========================================================
     2. HERO: ROTATING DINNER TABLE + OPEN HOURS PILL
     ========================================================= */
  const heroDishes = DATA.signatureDishes;
  const heroDishesRing = document.getElementById("heroDishesRing");
  const heroTableStage = document.getElementById("heroTableStage");
  const tableLinenSurface = document.querySelector(".table-linen-surface");
  const activeBrushRing = document.getElementById("activeBrushRing");
  const heroCounter = document.getElementById("heroCounter");
  const heroCategory = document.getElementById("heroCategory");
  const heroTitle = document.getElementById("heroTitle");
  const heroDesc = document.getElementById("heroDesc");
  const heroDietMark = document.getElementById("heroDietMark");
  const heroPrice = document.getElementById("heroPrice");
  const heroSegments = document.getElementById("heroSegments");
  const heroPrevBtn = document.getElementById("heroPrevBtn");
  const heroNextBtn = document.getElementById("heroNextBtn");
  const heroViewDishBtn = document.getElementById("heroViewDishBtn");

  // Front dish sits at 205deg (upper-left arc of table, matching screenshot 01)
  const FRONT_ANGLE_DEG = 205;
  let currentDishIdx = 2; // Start on 03 / 08 Kung Pao Prawns
  let currentTableDeg = -currentDishIdx * 45;
  let heroRadius = 370;

  function computeHeroGeometry() {
    const w = heroTableStage.clientWidth || 1140;
    heroRadius = Math.round(w * 0.335);
    const rad = (FRONT_ANGLE_DEG * Math.PI) / 180;
    const bx = w / 2 + Math.cos(rad) * heroRadius;
    const by = w / 2 + Math.sin(rad) * heroRadius;
    activeBrushRing.style.left = `${Math.round(bx)}px`;
    activeBrushRing.style.top = `${Math.round(by)}px`;
  }

  // Two-stage image loader: small image first, swap full image after decode
  function loadProgressiveImg(imgEl, smSrc, fullSrc) {
    imgEl.src = smSrc;
    const hi = new Image();
    hi.src = fullSrc;
    hi.decode?.()
      .then(() => { imgEl.src = fullSrc; })
      .catch(() => {
        hi.onload = () => { imgEl.src = fullSrc; };
      });
  }

  function renderHeroRing() {
    heroDishesRing.innerHTML = "";
    heroSegments.innerHTML = "";
    const step = 360 / heroDishes.length;

    heroDishes.forEach((dish, i) => {
      const slot = document.createElement("div");
      slot.className = "hero-dish-item";
      slot.dataset.index = i;
      const angle = FRONT_ANGLE_DEG + i * step;
      slot.style.transform = `rotate(${angle}deg) translateX(var(--hero-r, 370px)) rotate(${-angle}deg)`;

      const img = document.createElement("img");
      img.alt = dish.name;
      loadProgressiveImg(img, dish.imageSm, dish.image);
      slot.appendChild(img);

      slot.addEventListener("click", () => {
        if (Math.abs(dragDeltaDeg) > 4) return;
        if (i === currentDishIdx) {
          openDishModal(dish);
        } else {
          goToDish(i);
        }
      });

      heroDishesRing.appendChild(slot);

      const seg = document.createElement("button");
      seg.type = "button";
      seg.className = "hero-seg-btn";
      seg.setAttribute("aria-label", dish.name);
      seg.addEventListener("click", () => goToDish(i));
      heroSegments.appendChild(seg);
    });
  }

  function applyHeroRotation(deg, animate = true) {
    heroDishesRing.classList.toggle("dragging", !animate);
    heroDishesRing.style.setProperty("--hero-r", `${heroRadius}px`);
    heroDishesRing.style.transform = `rotate(${deg}deg)`;
    tableLinenSurface.style.transform = `rotate(${deg}deg)`;

    const items = heroDishesRing.querySelectorAll(".hero-dish-item");
    items.forEach((slot, i) => {
      slot.querySelector("img").style.transform = `rotate(${-deg}deg)`;
      slot.classList.toggle("is-active", i === currentDishIdx);
    });
  }

  function goToDish(idx) {
    const n = heroDishes.length;
    const next = ((idx % n) + n) % n;
    // Shortest angular delta
    let diff = next - currentDishIdx;
    if (diff > n / 2) diff -= n;
    if (diff < -n / 2) diff += n;
    currentDishIdx = next;
    currentTableDeg -= diff * 45;
    applyHeroRotation(currentTableDeg, true);
    updateHeroCopy();
  }

  function updateHeroCopy() {
    const d = heroDishes[currentDishIdx];
    heroCounter.textContent = `${d.index} / 0${heroDishes.length}`;
    heroCategory.textContent = d.categoryTag;
    heroTitle.innerHTML = `<span class="title-white">${d.titleTop}</span><span class="title-yellow">${d.titleBottom}</span>`;
    heroDesc.textContent = d.description;
    heroPrice.textContent = formatINR(d.price);
    heroDietMark.className = `diet-mark ${d.veg ? "veg" : "non-veg"}`;

    heroSegments.querySelectorAll(".hero-seg-btn").forEach((b, i) => {
      b.classList.toggle("active", i === currentDishIdx);
    });
  }

  heroPrevBtn.addEventListener("click", () => goToDish(currentDishIdx - 1));
  heroNextBtn.addEventListener("click", () => goToDish(currentDishIdx + 1));
  heroViewDishBtn.addEventListener("click", () => openDishModal(heroDishes[currentDishIdx]));

  // Drag-to-rotate pointer interaction
  let isDraggingTable = false;
  let dragStartAngle = 0;
  let dragBaseDeg = 0;
  let dragDeltaDeg = 0;

  function getPointerAngle(e) {
    const rect = heroTableStage.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
  }

  heroTableStage.addEventListener("pointerdown", (e) => {
    isDraggingTable = true;
    dragDeltaDeg = 0;
    dragStartAngle = getPointerAngle(e);
    dragBaseDeg = currentTableDeg;
    heroTableStage.setPointerCapture(e.pointerId);
  });

  heroTableStage.addEventListener("pointermove", (e) => {
    if (!isDraggingTable) return;
    let delta = getPointerAngle(e) - dragStartAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    dragDeltaDeg = delta;
    currentTableDeg = dragBaseDeg + delta;
    applyHeroRotation(currentTableDeg, false);
  });

  function endTableDrag() {
    if (!isDraggingTable) return;
    isDraggingTable = false;
    // Snap to nearest 45deg
    const snapped = Math.round(currentTableDeg / 45) * 45;
    const n = heroDishes.length;
    const rawIdx = Math.round(-snapped / 45);
    currentDishIdx = ((rawIdx % n) + n) % n;
    currentTableDeg = snapped;
    applyHeroRotation(currentTableDeg, true);
    updateHeroCopy();
  }

  heroTableStage.addEventListener("pointerup", endTableDrag);
  heroTableStage.addEventListener("pointercancel", endTableDrag);

  // Live open status pill
  function updateOpenStatus() {
    const pill = document.getElementById("openStatusPill");
    const txt = document.getElementById("openStatusText");
    const now = new Date();
    const dayInfo = DATA.openingHours[now.getDay()];
    if (!dayInfo || dayInfo.closed) {
      pill.classList.add("is-closed");
      txt.textContent = "CLOSED MONDAYS · OPENS TUE 17:30";
      return;
    }
    const minsNow = now.getHours() * 60 + now.getMinutes();
    const [oh, om] = dayInfo.open.split(":").map(Number);
    const [ch, cm] = dayInfo.close.split(":").map(Number);
    const openMins = oh * 60 + om;
    const closeMins = ch < oh ? (ch + 24) * 60 + cm : ch * 60 + cm;

    if (minsNow >= openMins && minsNow <= closeMins) {
      pill.classList.remove("is-closed");
      txt.textContent = `OPEN NOW · UNTIL ${dayInfo.close}`;
    } else if (minsNow < openMins) {
      pill.classList.remove("is-closed");
      txt.textContent = `OPENS TODAY · AT ${dayInfo.open}`;
    } else {
      pill.classList.add("is-closed");
      txt.textContent = `CLOSED NOW · OPENS ${dayInfo.open}`;
    }
  }

  /* =========================================================
     DISH DETAIL MODAL + FLYING INGREDIENT PROPS
     ========================================================= */
  const dishModal = document.getElementById("dishModal");
  const dishModalClose = document.getElementById("dishModalClose");
  const dishModalImg = document.getElementById("dishModalImg");
  const dishModalProps = document.getElementById("dishModalProps");
  const dishModalCat = document.getElementById("dishModalCat");
  const dishModalTitle = document.getElementById("dishModalTitle");
  const dishModalDesc = document.getElementById("dishModalDesc");
  const dishModalTags = document.getElementById("dishModalTags");
  const dishModalPrice = document.getElementById("dishModalPrice");
  const dishModalAddBtn = document.getElementById("dishModalAddBtn");
  let activeModalDish = null;

  function openDishModal(dish) {
    activeModalDish = dish;
    dishModalImg.src = dish.image;
    dishModalImg.alt = dish.name;
    dishModalCat.textContent = `${dish.categoryTag} · ${dish.prepTime}`;
    dishModalTitle.textContent = `${dish.titleTop} ${dish.titleBottom}`;
    dishModalDesc.textContent = dish.description;
    dishModalPrice.textContent = formatINR(dish.price);
    dishModalTags.innerHTML = dish.ingredients.map((t) => `<span>${t}</span>`).join("");

    // Fly out loose ingredient props around the plate
    dishModalProps.innerHTML = "";
    const propCoords = [
      { x: "-170px", y: "-145px", r: "-22deg" },
      { x: "115px", y: "-155px", r: "28deg" },
      { x: "-175px", y: "95px", r: "16deg" },
      { x: "120px", y: "105px", r: "-24deg" },
    ];
    (dish.props || [0, 2, 4, 7]).forEach((propIdx, i) => {
      const p = document.createElement("img");
      p.src = `assets/img/prop-${propIdx}.png`;
      p.alt = "";
      p.className = "flying-prop";
      const pos = propCoords[i % propCoords.length];
      p.style.setProperty("--tx", pos.x);
      p.style.setProperty("--ty", pos.y);
      p.style.setProperty("--rot", pos.r);
      p.style.animationDelay = `${i * 55}ms`;
      dishModalProps.appendChild(p);
    });

    dishModal.hidden = false;
  }

  dishModalClose.addEventListener("click", () => { dishModal.hidden = true; });
  dishModal.addEventListener("click", (e) => { if (e.target === dishModal) dishModal.hidden = true; });
  dishModalAddBtn.addEventListener("click", () => {
    if (!activeModalDish) return;
    addTableDish(activeModalDish.id);
    dishModal.hidden = true;
    document.getElementById("set-table").scrollIntoView({ behavior: "smooth" });
  });

  /* =========================================================
     3. SET YOUR OWN TABLE (INTERACTIVE BUILDER + TICKET)
     ========================================================= */
  const builderTabs = document.getElementById("builderTabs");
  const builderDishList = document.getElementById("builderDishList");
  const builderPlacedLayer = document.getElementById("builderPlacedLayer");
  const builderEmptyHint = document.getElementById("builderEmptyHint");
  const ticketItemCount = document.getElementById("ticketItemCount");
  const ticketLines = document.getElementById("ticketLines");
  const ticketTotalVal = document.getElementById("ticketTotalVal");
  const ticketClearBtn = document.getElementById("ticketClearBtn");
  const orderWithBookingBtn = document.getElementById("orderWithBookingBtn");

  // Pre-seed a realistic sample table matching screenshot 02, editable by user
  const tableOrder = { xlb: 3, kungpao: 2, mango: 2, dandan: 1, wontons: 1 };
  let activeTableTab = DATA.tableTabs[0];

  // Clean slots around the round wooden table
  const TABLE_SLOTS = [
    { x: 50, y: 26 },
    { x: 75, y: 44 },
    { x: 66, y: 72 },
    { x: 34, y: 72 },
    { x: 24, y: 44 },
    { x: 50, y: 50 },
    { x: 50, y: 82 },
    { x: 24, y: 26 },
    { x: 76, y: 26 },
  ];

  function findDishById(id) {
    return DATA.tableDishes.find((d) => d.id === id) || DATA.signatureDishes.find((d) => d.id === id);
  }

  function addTableDish(id) {
    tableOrder[id] = (tableOrder[id] || 0) + 1;
    renderTableBuilder();
  }

  function removeTableDish(id) {
    if (!tableOrder[id]) return;
    tableOrder[id] -= 1;
    if (tableOrder[id] <= 0) delete tableOrder[id];
    renderTableBuilder();
  }

  function renderTableTabs() {
    builderTabs.innerHTML = "";
    DATA.tableTabs.forEach((tab) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `builder-tab-btn${tab === activeTableTab ? " active" : ""}`;
      btn.textContent = tab;
      btn.addEventListener("click", () => {
        activeTableTab = tab;
        renderTableTabs();
        renderTableDishList();
      });
      builderTabs.appendChild(btn);
    });
  }

  function renderTableDishList() {
    const dishes = DATA.tableDishes.filter((d) => d.tab === activeTableTab);
    builderDishList.innerHTML = "";
    dishes.forEach((dish) => {
      const qty = tableOrder[dish.id] || 0;
      const row = document.createElement("div");
      row.className = "builder-dish-row";
      row.innerHTML = `
        <div class="builder-dish-thumb">
          <img src="${dish.imageSm}" alt="${dish.name}" loading="lazy" />
          ${qty > 0 ? `<span class="thumb-count-pill">${qty}</span>` : ""}
        </div>
        <div class="builder-dish-info">
          <div class="builder-dish-title-line">
            <span class="builder-dish-name ${qty === 0 ? "is-zero" : ""}">${dish.name}</span>
            <span class="${dish.veg ? "dot-veg" : "dot-nonveg"}" title="${dish.veg ? "Veg" : "Non-veg"}"></span>
          </div>
          <p class="builder-dish-desc">${dish.desc}</p>
        </div>
        <div class="builder-dish-actions">
          <span class="builder-dish-price">${formatINR(dish.price)}</span>
          <button type="button" class="btn-plus-circle" aria-label="Add ${dish.name}">+</button>
        </div>
      `;
      row.querySelector(".btn-plus-circle").addEventListener("click", () => addTableDish(dish.id));
      builderDishList.appendChild(row);
    });
  }

  function renderTableSurfaceAndTicket() {
    const entries = Object.entries(tableOrder)
      .map(([id, qty]) => ({ dish: findDishById(id), qty }))
      .filter((e) => e.dish && e.qty > 0);

    builderEmptyHint.style.display = entries.length ? "none" : "flex";
    builderPlacedLayer.innerHTML = "";

    entries.forEach((entry, idx) => {
      const spot = TABLE_SLOTS[idx % TABLE_SLOTS.length];
      const el = document.createElement("div");
      el.className = "placed-dish";
      el.style.left = `${spot.x}%`;
      el.style.top = `${spot.y}%`;
      el.innerHTML = `
        <img src="${entry.dish.imageSm}" alt="${entry.dish.name}" />
        ${entry.qty > 1 ? `<span class="placed-qty-badge">× ${entry.qty}</span>` : ""}
      `;
      builderPlacedLayer.appendChild(el);
    });

    const totalItems = entries.reduce((sum, e) => sum + e.qty, 0);
    const totalPrice = entries.reduce((sum, e) => sum + e.dish.price * e.qty, 0);
    ticketItemCount.textContent = `— ${totalItems} ${totalItems === 1 ? "ITEM" : "ITEMS"}`;
    ticketTotalVal.textContent = formatINR(totalPrice);

    if (!entries.length) {
      ticketLines.innerHTML = `<p class="ticket-empty-msg">Tap + beside any dish to build your spread.</p>`;
    } else {
      ticketLines.innerHTML = "";
      entries.forEach(({ dish, qty }) => {
        const line = document.createElement("div");
        line.className = "ticket-line-row";
        line.innerHTML = `
          <span class="ticket-line-name">${qty > 1 ? `<span class="ticket-line-qty">${qty}×</span>` : ""}${dish.name}</span>
          <span class="ticket-line-price">${formatINR(dish.price * qty)}</span>
          <button type="button" class="btn-minus-sm" aria-label="Remove one ${dish.name}">−</button>
        `;
        line.querySelector(".btn-minus-sm").addEventListener("click", () => removeTableDish(dish.id));
        ticketLines.appendChild(line);
      });
    }
  }

  function renderTableBuilder() {
    renderTableTabs();
    renderTableDishList();
    renderTableSurfaceAndTicket();
  }

  ticketClearBtn.addEventListener("click", () => {
    Object.keys(tableOrder).forEach((k) => delete tableOrder[k]);
    renderTableBuilder();
    syncPreorderToBooking();
  });

  function syncPreorderToBooking() {
    const entries = Object.entries(tableOrder)
      .map(([id, qty]) => ({ dish: findDishById(id), qty }))
      .filter((e) => e.dish && e.qty > 0);
    const row = document.getElementById("bookingPreorderRow");
    const sum = document.getElementById("bookingPreorderSummary");
    if (!entries.length) {
      row.hidden = true;
      sum.textContent = "";
      return;
    }
    const total = entries.reduce((s, e) => s + e.dish.price * e.qty, 0);
    const names = entries.slice(0, 3).map((e) => `${e.qty}× ${e.dish.name}`).join(", ");
    const more = entries.length > 3 ? ` +${entries.length - 3} more` : "";
    row.hidden = false;
    sum.textContent = `Pre-order · ${formatINR(total)} · ${names}${more}`;
  }

  orderWithBookingBtn.addEventListener("click", () => {
    syncPreorderToBooking();
    document.getElementById("booking").scrollIntoView({ behavior: "smooth" });
  });

  /* =========================================================
     4. KITCHEN COMBOS & PRE-BLURRED EMBER / STEAM CANVASES
     ========================================================= */
  const combosGrid = document.getElementById("combosGrid");
  combosGrid.innerHTML = DATA.combos
    .map(
      (c) => `
      <article class="combo-card">
        <div class="combo-media">
          <img src="${c.image}" alt="${c.title}" loading="lazy" />
          <span class="combo-tag-pill">${c.tag}</span>
          <span class="combo-badge-pill">${c.badge}</span>
          <span class="combo-rating-pill">${c.rating} ★ | ${c.reviews}</span>
        </div>
        <div class="combo-body">
          <h3 class="combo-title">${c.title}</h3>
          <p class="combo-sub">${c.subtitle}</p>
          <div class="combo-price-bar">
            <div class="combo-prices">
              <span class="combo-old">${formatINR(c.oldPrice)}</span>
              <span class="combo-now">${formatINR(c.price)}</span>
            </div>
            <span class="combo-save-pill">Save ${formatINR(c.save)}</span>
          </div>
        </div>
      </article>`
    )
    .join("");

  // Pre-blurred offscreen ember sprite for 60fps zero-blur particle rendering
  function createGlowSprite(innerColor, outerColor, size) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.35, outerColor);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  const emberSprite = createGlowSprite("rgba(255,230,140,0.95)", "rgba(245,105,30,0.4)", 26);
  const steamSprite = createGlowSprite("rgba(255,255,255,0.16)", "rgba(255,245,235,0.05)", 96);

  function initParticleCanvas(canvasId, type) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const sprite = type === "steam" ? steamSprite : emberSprite;
    const count = type === "steam" ? 16 : 28;
    let visible = false;
    let rafId = null;

    const particles = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      vy: type === "steam" ? 0.0012 + Math.random() * 0.0016 : 0.002 + Math.random() * 0.003,
      vx: (Math.random() - 0.5) * 0.0012,
      size: type === "steam" ? 80 + Math.random() * 90 : 8 + Math.random() * 14,
      alpha: 0.35 + Math.random() * 0.55,
    }));

    function resize() {
      canvas.width = canvas.clientWidth || 600;
      canvas.height = canvas.clientHeight || 400;
    }

    function step() {
      if (!visible) { rafId = null; return; }
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      for (const p of particles) {
        p.y -= p.vy;
        p.x += p.vx;
        if (p.y < -0.15) { p.y = 1.1; p.x = Math.random(); }
        ctx.globalAlpha = p.alpha * (p.y > 0.2 ? 1 : p.y * 5);
        ctx.drawImage(sprite, p.x * w - p.size / 2, p.y * h - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(step);
    }

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0].isIntersecting;
        if (visible && !rafId) {
          resize();
          rafId = requestAnimationFrame(step);
        }
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);
    window.addEventListener("resize", resize);
  }

  initParticleCanvas("kitchenEmberCanvas", "ember");
  initParticleCanvas("fsEmberCanvas", "ember");
  initParticleCanvas("steamWispCanvas", "steam");

  /* =========================================================
     5. DINING AT THE WOK (EXPANDING PHOTO STRIPS)
     ========================================================= */
  const diningStripsRow = document.getElementById("diningStripsRow");
  let tapLockScrollY = null;

  DATA.diningStrips.forEach((s, idx) => {
    const el = document.createElement("div");
    el.className = `dining-strip${s.defaultOpen ? " is-open" : ""}`;
    el.dataset.idx = idx;
    el.innerHTML = `
      <img src="${s.image}" alt="${s.title}" loading="lazy" />
      <span class="strip-vertical-label">${s.label}</span>
      <div class="strip-open-caption">
        <span class="strip-open-eyebrow">${s.eyebrow}</span>
        <div class="strip-open-title">${s.title}</div>
        <p class="strip-open-desc">${s.desc}</p>
      </div>
    `;

    el.addEventListener("mouseenter", () => {
      if (window.innerWidth > 860) openStrip(idx);
    });
    el.addEventListener("click", () => {
      openStrip(idx);
      if (window.innerWidth <= 860) {
        tapLockScrollY = window.scrollY;
      }
    });

    diningStripsRow.appendChild(el);
  });

  function openStrip(idx) {
    diningStripsRow.querySelectorAll(".dining-strip").forEach((el, i) => {
      el.classList.toggle("is-open", i === idx);
    });
  }

  function updateMobileStripsOnScroll() {
    if (window.innerWidth > 860) return;
    if (tapLockScrollY !== null) {
      if (Math.abs(window.scrollY - tapLockScrollY) < window.innerHeight * 0.33) return;
      tapLockScrollY = null;
    }
    const targetY = window.innerHeight * 0.55;
    const strips = Array.from(diningStripsRow.querySelectorAll(".dining-strip"));
    for (let i = 0; i < strips.length; i++) {
      const r = strips[i].getBoundingClientRect();
      if (r.top <= targetY && r.bottom >= targetY) {
        if (!strips[i].classList.contains("is-open")) openStrip(i);
        break;
      }
    }
  }

  /* =========================================================
     6. COCKTAIL REEL + TYPING HEADLINE + JELLY RIBBON
     ========================================================= */
  const cocktailSection = document.getElementById("cocktails");
  const cocktailTrack = document.getElementById("cocktailTrack");
  const cocktailProgressFill = document.getElementById("cocktailProgressFill");
  const cocktailProgressCount = document.getElementById("cocktailProgressCount");
  const cocktailTypingWord = document.getElementById("cocktailTypingWord");

  const tilts = [-3.5, 2.2, -1.8, 3.0, -2.6, 2.0, -3.0, 2.5];
  DATA.cocktails.forEach((c, i) => {
    const card = document.createElement("article");
    card.className = "cocktail-card";
    card.style.setProperty("--base-tilt", `${tilts[i % tilts.length]}deg`);
    card.innerHTML = `
      <span class="cocktail-num">${c.num}</span>
      <div class="cocktail-card-inner">
        <img src="${c.image}" alt="${c.name}" loading="lazy" />
        <div class="cocktail-card-meta">
          <div class="cocktail-card-name">${c.name}</div>
          <div class="cocktail-card-note">${c.note} · ${c.price}</div>
        </div>
      </div>
    `;
    cocktailTrack.appendChild(card);
  });

  // Typing loop: Wildly / Seriously / Deliciously
  const typingWords = ["Wildly", "Seriously", "Temptingly"];
  let twIdx = 0, twChar = typingWords[0].length, twDeleting = false;
  function tickTyping() {
    const word = typingWords[twIdx];
    if (!twDeleting) {
      twChar++;
      cocktailTypingWord.textContent = word.slice(0, twChar);
      if (twChar >= word.length) {
        twDeleting = true;
        setTimeout(tickTyping, 1400);
        return;
      }
      setTimeout(tickTyping, 85);
    } else {
      twChar--;
      cocktailTypingWord.textContent = word.slice(0, twChar);
      if (twChar <= 0) {
        twDeleting = false;
        twIdx = (twIdx + 1) % typingWords.length;
        setTimeout(tickTyping, 240);
        return;
      }
      setTimeout(tickTyping, 48);
    }
  }
  setTimeout(tickTyping, 1200);

  // Jelly SVG Ribbon
  const jellyRibbonBgPath = document.getElementById("jellyRibbonBgPath");
  const jellyTextCurve = document.getElementById("jellyTextCurve");
  const jellyTextPath = document.getElementById("jellyTextPath");
  const jellyWrap = document.getElementById("jellyRibbonWrap");
  jellyTextPath.textContent = DATA.cocktailRibbon.repeat(4);

  let jellyActive = false;
  let jellyPhase = 0;
  let jellyOffset = 0;
  let mouseXNorm = 0.5;
  let mousePull = 0;

  window.addEventListener("pointermove", (e) => {
    if (!jellyActive) return;
    const rect = jellyWrap.getBoundingClientRect();
    if (e.clientY >= rect.top - 90 && e.clientY <= rect.bottom + 90) {
      mouseXNorm = clamp(e.clientX / window.innerWidth, 0, 1);
      mousePull = clamp((e.clientY - (rect.top + rect.height / 2)) * 0.35, -24, 24);
    } else {
      mousePull *= 0.9;
    }
  });

  const ribbonIO = new IntersectionObserver((entries) => {
    jellyActive = entries[0].isIntersecting;
  });
  ribbonIO.observe(jellyWrap);

  function renderJellyRibbon() {
    if (!jellyActive) return;
    jellyPhase += 0.032;
    jellyOffset = (jellyOffset + 0.055) % 25;
    mousePull *= 0.94;

    const pts = [];
    const steps = 32;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = u * 1600;
      const dist = Math.abs(u - mouseXNorm);
      const localPull = Math.exp(-dist * dist * 18) * mousePull;
      const y = 55 + Math.sin(u * Math.PI * 3.2 + jellyPhase) * 14 + localPull;
      pts.push({ x, y });
    }

    const buildWave = (dy) => {
      let d = `M ${pts[0].x} ${pts[0].y + dy}`;
      for (let i = 1; i < pts.length; i++) {
        const mx = (pts[i - 1].x + pts[i].x) / 2;
        const my = (pts[i - 1].y + pts[i].y) / 2 + dy;
        d += ` Q ${pts[i - 1].x} ${pts[i - 1].y + dy}, ${mx} ${my}`;
      }
      const last = pts[pts.length - 1];
      d += ` T ${last.x} ${last.y + dy}`;
      return d;
    };

    const topD = buildWave(-28);
    // Reverse bottom edge to close ribbon band
    let botD = "";
    for (let i = pts.length - 1; i >= 0; i--) {
      botD += ` L ${pts[i].x} ${pts[i].y + 28}`;
    }
    jellyRibbonBgPath.setAttribute("d", `${topD}${botD} Z`);
    jellyTextCurve.setAttribute("d", buildWave(8));
    jellyTextPath.setAttribute("startOffset", `${-jellyOffset}%`);
  }

  // Pinned cocktail scroll cache
  let reelTop = 0, reelSpan = 1, reelMaxX = 0;
  let reelX = 0, reelTargetX = 0, lastReelIdx = -1;

  function measureCocktailReel() {
    reelTop = cocktailSection.offsetTop;
    reelSpan = Math.max(1, cocktailSection.offsetHeight - window.innerHeight);
    reelMaxX = Math.max(0, cocktailTrack.scrollWidth - window.innerWidth + 80);
  }

  function updateCocktailReelFrame() {
    const sy = window.scrollY;
    const hold = reelSpan * 0.08;
    const p = clamp((sy - reelTop - hold) / Math.max(1, reelSpan - 2 * hold), 0, 1);
    reelTargetX = -p * reelMaxX;

    if (Math.abs(reelTargetX - reelX) < 0.15 && sy > reelTop - window.innerHeight && sy < reelTop + cocktailSection.offsetHeight) {
      return;
    }
    reelX += (reelTargetX - reelX) * 0.11;
    const vel = clamp((reelTargetX - reelX) * 0.025, -4, 4);
    cocktailTrack.style.transform = `translate3d(${reelX.toFixed(1)}px, 0, 0)`;

    const cards = cocktailTrack.children;
    for (let i = 0; i < cards.length; i++) {
      cards[i].style.setProperty("--wobble", `${vel.toFixed(2)}deg`);
    }

    const idx = Math.min(DATA.cocktails.length, Math.max(1, Math.round(p * (DATA.cocktails.length - 1)) + 1));
    if (idx !== lastReelIdx) {
      lastReelIdx = idx;
      cocktailProgressCount.textContent = `0${idx} / 0${DATA.cocktails.length}`;
    }
    cocktailProgressFill.style.width = `${12.5 + p * 87.5}%`;
  }

  /* =========================================================
     7. OFFERS SLIDER
     ========================================================= */
  const offersSlides = document.getElementById("offersSlides");
  const offersDots = document.getElementById("offersDots");
  const offerPrevBtn = document.getElementById("offerPrevBtn");
  const offerNextBtn = document.getElementById("offerNextBtn");
  let offerIdx = 0;

  offersSlides.innerHTML = DATA.offers
    .map(
      (o) => `
      <div class="offer-slide">
        <div class="offer-copy">
          <div class="offer-brand-mini">THE WOK<span>CHINESE KITCHEN</span></div>
          <div class="offer-kicker">${o.kicker}</div>
          <div class="offer-headline-top">${o.headlineTop}</div>
          <div class="offer-headline-bot">${o.headlineBottom}</div>
          <div class="offer-schedule">${o.schedule}</div>
          <div class="offer-foot-row">
            <button type="button" class="btn-offer-cta" data-action="${o.ctaAction}">${o.cta}</button>
            <div class="offer-delivery-note"><strong>${o.footHighlight}</strong>${o.footNote}</div>
          </div>
        </div>
        <div class="offer-visual">
          <div class="offer-orbit-ring">
            <img src="${o.image}" alt="${o.headlineTop}" class="offer-dish-img" loading="lazy" />
            <img src="assets/img/prop-3.png" alt="" class="offer-prop-float offer-prop-1" />
            <img src="assets/img/prop-6.png" alt="" class="offer-prop-float offer-prop-2" />
            <img src="assets/img/prop-5.png" alt="" class="offer-prop-float offer-prop-3" />
          </div>
          <div class="offer-badge-circle">
            <span class="offer-badge-top">${o.badgeTop}</span>
            <span class="offer-badge-mid">${o.badgeMid}</span>
            <span class="offer-badge-bot">${o.badgePrefix ? o.badgePrefix + " · " : ""}${o.badgeBottom}</span>
          </div>
        </div>
        <div class="offer-domain">${DATA.brand.domain}</div>
      </div>`
    )
    .join("");

  offersSlides.querySelectorAll(".btn-offer-cta").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.action === "table" ? "set-table" : "booking";
      document.getElementById(targetId).scrollIntoView({ behavior: "smooth" });
    });
  });

  DATA.offers.forEach((_, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = `offer-dot${i === 0 ? " active" : ""}`;
    dot.setAttribute("aria-label", `Offer ${i + 1}`);
    dot.addEventListener("click", () => goToOffer(i));
    offersDots.appendChild(dot);
  });

  function goToOffer(i) {
    const n = DATA.offers.length;
    offerIdx = ((i % n) + n) % n;
    offersSlides.style.transform = `translateX(-${offerIdx * 100}%)`;
    offersDots.querySelectorAll(".offer-dot").forEach((d, idx) => d.classList.toggle("active", idx === offerIdx));
  }

  offerPrevBtn.addEventListener("click", () => goToOffer(offerIdx - 1));
  offerNextBtn.addEventListener("click", () => goToOffer(offerIdx + 1));
  setInterval(() => goToOffer(offerIdx + 1), 6500);

  /* =========================================================
     8. MENU BOOK (SCROLL-DRIVEN 3D PAGE TURNS)
     ========================================================= */
  const menuBookSection = document.getElementById("menu-book");
  const book3dWrap = document.getElementById("book3dWrap");
  const bookLeavesEl = document.getElementById("bookLeaves");
  const bookChipsEl = document.getElementById("bookChips");
  const bookPrevBtn = document.getElementById("bookPrevBtn");
  const bookNextBtn = document.getElementById("bookNextBtn");

  const chapters = DATA.menuChapters.slice(1); // 6 chapters
  const leaves = [];

  function renderIntroBackHtml(chIdx) {
    const ch = chapters[Math.min(chIdx, chapters.length - 1)];
    const pageStr = String(chIdx * 2 + 2).padStart(2, "0");
    if (chIdx === 0) {
      const toc = chapters.slice(0, 5)
        .map((c) => `<div class="toc-row"><span class="toc-cn">${c.chinese}</span><span class="toc-name">${c.chip}</span><span class="toc-dots"></span><span class="toc-pg">${c.pageNum}</span></div>`)
        .join("");
      return `
        <div class="page-pad">
          <div>
            <div class="page-photo-box"><img src="${ch.photo}" alt="${ch.title}" loading="lazy" /></div>
            <div class="page-welcome-cn">镬气</div>
            <h3 class="page-welcome-title">WELCOME TO <span>THE WOK</span></h3>
            <p class="page-copy">Wok hei is the smoky breath a seasoned wok gives food only at full flame. Everything on these pages is cooked for it: fast, hot, and to order.</p>
            <div class="toc-list">${toc}</div>
          </div>
          <div class="page-foot-legend"><span>${pageStr}</span><span>THE WOK · MORJIM BEACH</span></div>
        </div>
      `;
    }
    return `
      <div class="page-pad">
        <div>
          <div class="page-photo-box" style="height:220px;"><img src="${ch.photo}" alt="${ch.title}" loading="lazy" /></div>
          <div class="page-welcome-cn">${ch.chinese}</div>
          <h3 class="page-welcome-title">${ch.chapterNum} · <span>${ch.title}</span></h3>
          <p class="page-copy">${ch.subtitle}. Prepared fresh to order on our open beachfront line.</p>
        </div>
        <div class="page-foot-legend"><span>${pageStr}</span><span>THE WOK · MORJIM BEACH</span></div>
      </div>
    `;
  }

  function renderChapterFrontHtml(ch) {
    const rows = ch.items
      .map(
        (it) => `
      <div class="menu-item-row">
        <div class="menu-item-top">
          <span class="diet-mark ${it.veg ? "veg" : "non-veg"}"><span></span></span>
          <span class="menu-item-name">${it.name}</span>
          <span class="menu-item-dots"></span>
          <span class="menu-item-price">${it.price}</span>
        </div>
        <div class="menu-item-desc">${it.desc}</div>
      </div>`
      )
      .join("");
    return `
      <div class="page-pad">
        <div>
          <div class="page-chapter-head">
            <div class="page-chapter-left">
              <span class="page-chapter-cn">${ch.chinese}</span>
              <div>
                <span class="page-chapter-num">${ch.chapterNum}</span>
                <div class="page-chapter-title">${ch.title}</div>
              </div>
            </div>
            <div class="page-stamp">${ch.stamp}</div>
          </div>
          <div class="page-wave-rule"></div>
          <p class="page-chapter-sub">${ch.subtitle}</p>
          <div class="menu-item-list">${rows}</div>
        </div>
        <div class="page-foot-legend">
          <span>Veg · Non-veg · ₹, taxes extra</span>
          <span>${ch.pageNum}</span>
        </div>
      </div>
    `;
  }

  // Leaf 0: Cover -> opens to Welcome / Chapter I (Dim Sum) spread
  // Leaves 1..chapters.length-1: Chapter I..V on front, next chapter's left photo spread on back
  for (let i = 0; i < chapters.length; i++) {
    const leaf = document.createElement("div");
    leaf.className = "book-leaf";
    const front = document.createElement("div");
    front.className = i === 0 ? "leaf-face book-cover-face" : "leaf-face";
    front.innerHTML =
      i === 0
        ? `<div class="cover-frame">
             <div class="cover-cn">镬气</div>
             <div class="cover-title">THE<br/>WOK</div>
             <div class="cover-sub">CHINESE KITCHEN BY THE SEA</div>
             <div class="cover-hint">SCROLL TO OPEN THE MENU ↓</div>
           </div>`
        : renderChapterFrontHtml(chapters[i - 1]);

    const back = document.createElement("div");
    back.className = "leaf-face leaf-back";
    back.innerHTML = renderIntroBackHtml(i);

    leaf.appendChild(front);
    leaf.appendChild(back);
    bookLeavesEl.appendChild(leaf);
    leaves.push({ el: leaf, t: 0 });
  }

  // Last fixed right-side end page (Tasting / End)
  const backCover = document.createElement("div");
  backCover.className = "book-leaf";
  backCover.style.zIndex = 0;
  backCover.innerHTML = `<div class="leaf-face">${renderChapterFrontHtml(chapters[chapters.length - 1])}</div>`;
  bookLeavesEl.appendChild(backCover);

  // Chapter chips
  DATA.menuChapters.forEach((ch, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `book-chip-btn${idx === 0 ? " active" : ""}`;
    btn.textContent = ch.chip;
    btn.addEventListener("click", () => scrollToBookSpread(idx));
    bookChipsEl.appendChild(btn);
  });

  let bookTop = 0, bookSpan = 1;
  let bookProgress = 0, lastRenderedBookP = -1;

  function measureMenuBook() {
    bookTop = menuBookSection.offsetTop;
    bookSpan = Math.max(1, menuBookSection.offsetHeight - window.innerHeight);
  }

  function scrollToBookSpread(spreadIdx) {
    const clamped = clamp(spreadIdx, 0, leaves.length);
    const ratio = clamped / leaves.length;
    const targetScroll = bookTop + ratio * bookSpan;
    window.scrollTo({ top: targetScroll, behavior: "smooth" });
  }

  bookPrevBtn.addEventListener("click", () => scrollToBookSpread(Math.round(bookProgress) - 1));
  bookNextBtn.addEventListener("click", () => scrollToBookSpread(Math.round(bookProgress) + 1));

  function updateMenuBookFrame() {
    const sy = window.scrollY;
    const raw = clamp((sy - bookTop) / bookSpan, 0, 1);
    const target = raw * leaves.length;

    if (Math.abs(target - bookProgress) < 0.0006 && lastRenderedBookP === bookProgress) return;
    bookProgress += (target - bookProgress) * 0.11;
    if (Math.abs(target - bookProgress) < 0.0008) bookProgress = target;
    lastRenderedBookP = bookProgress;

    const isMobile = window.innerWidth <= 860;
    // Center closed cover vs open spread cleanly on whole pixels
    const openFrac = clamp(bookProgress, 0, 1);
    const shiftX = isMobile ? 0 : Math.round(-180 * (1 - openFrac));
    book3dWrap.style.transform = `translate3d(${shiftX}px, 0, 0)`;

    let topRightIdx = leaves.length;
    let topLeftIdx = -1;

    for (let i = 0; i < leaves.length; i++) {
      const t = easeInOut(clamp((bookProgress - i - 0.08) / 0.84, 0, 1));
      leaves[i].t = t;
      if (t === 0 && i < topRightIdx) topRightIdx = i;
      if (t === 1) topLeftIdx = i;
    }

    for (let i = 0; i < leaves.length; i++) {
      const leaf = leaves[i];
      const t = leaf.t;
      if (t === 0) {
        // Zero 3D depth on flat pages so text renders pixel-sharp
        leaf.el.style.transform = "none";
        leaf.el.style.display = i === topRightIdx ? "block" : "none";
        leaf.el.style.zIndex = leaves.length - i;
      } else if (t === 1) {
        leaf.el.style.transform = "rotateY(-180deg)";
        leaf.el.style.display = !isMobile && i === topLeftIdx ? "block" : "none";
        leaf.el.style.zIndex = i + 1;
      } else {
        const lift = Math.sin(Math.PI * t) * 22;
        leaf.el.style.display = "block";
        leaf.el.style.transform = `translate3d(0,0,${lift.toFixed(1)}px) rotateY(${(-180 * t).toFixed(2)}deg)`;
        leaf.el.style.zIndex = 30 + Math.round(Math.sin(Math.PI * t) * 10);
      }
    }

    const activeSpread = clamp(Math.round(bookProgress), 0, DATA.menuChapters.length - 1);
    bookChipsEl.querySelectorAll(".book-chip-btn").forEach((b, i) => {
      b.classList.toggle("active", i === activeSpread);
    });
  }

  /* =========================================================
     9. FIRE & STEAM SPLIT WIPE
     ========================================================= */
  const fsFrame = document.getElementById("fsFrame");
  const fsDivider = document.getElementById("fsDivider");
  let fsAutoSweep = true;
  let fsDragging = false;
  let fsWipePct = 22;
  let fsSweepPhase = 0;

  function setFsWipe(pct) {
    fsWipePct = clamp(pct, 8, 92);
    fsFrame.style.setProperty("--wipe", `${fsWipePct.toFixed(2)}%`);
    fsDivider.setAttribute("aria-valuenow", Math.round(fsWipePct));
  }

  function updateFsPointer(clientX) {
    const r = fsFrame.getBoundingClientRect();
    setFsWipe(((clientX - r.left) / r.width) * 100);
  }

  fsDivider.addEventListener("pointerdown", (e) => {
    fsAutoSweep = false;
    fsDragging = true;
    fsDivider.setPointerCapture(e.pointerId);
    updateFsPointer(e.clientX);
  });

  fsFrame.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button")) return;
    fsAutoSweep = false;
    fsDragging = true;
    updateFsPointer(e.clientX);
  });

  window.addEventListener("pointermove", (e) => {
    if (fsDragging) updateFsPointer(e.clientX);
  });
  window.addEventListener("pointerup", () => { fsDragging = false; });

  /* =========================================================
     10. EVERY NIGHT HAS A MOOD
     ========================================================= */
  const nightsTrack = document.getElementById("nightsTrack");
  const nightTilts = [-2.2, 1.8, 0, -1.6, 2.1, -1.8];
  const nightCardsHtml = DATA.barNights
    .map(
      (n, i) => `
      <article class="night-card" style="--tilt: ${nightTilts[i % nightTilts.length]}deg">
        <div class="night-card-media">
          <img src="${n.image}" alt="${n.title}" loading="lazy" />
          <span class="night-day-pill">${n.day}</span>
        </div>
        <div class="night-card-bar">
          <span class="night-card-title">${n.title}</span>
          <span class="night-arrow-circle" aria-hidden="true">↗</span>
        </div>
        <div class="night-card-details">
          <div class="night-detail-meta">
            <span>When</span>
            <strong>${n.day}</strong>
          </div>
          <p class="night-detail-desc">${n.desc}</p>
        </div>
      </article>`
    )
    .join("");
  nightsTrack.innerHTML = nightCardsHtml + nightCardsHtml;

  nightsTrack.querySelectorAll(".night-card").forEach((card) => {
    card.addEventListener("click", () => {
      const wasActive = card.classList.contains("is-active");
      nightsTrack.querySelectorAll(".night-card").forEach((c) => c.classList.remove("is-active"));
      if (!wasActive) {
        card.classList.add("is-active");
        nightsTrack.classList.add("is-paused");
      } else {
        nightsTrack.classList.remove("is-paused");
      }
    });
  });

  /* =========================================================
     11. BOOKING CARD + 3D VENUE MODAL
     ========================================================= */
  const bookingDateChips = document.getElementById("bookingDateChips");
  const bookingTimeChips = document.getElementById("bookingTimeChips");
  const bookingZoneChips = document.getElementById("bookingZoneChips");
  const bookingZoneImg = document.getElementById("bookingZoneImg");
  const bookingZoneCaption = document.getElementById("bookingZoneCaption");
  const guestsMinusBtn = document.getElementById("guestsMinusBtn");
  const guestsPlusBtn = document.getElementById("guestsPlusBtn");
  const guestsCountVal = document.getElementById("guestsCountVal");
  const bookingForm = document.getElementById("bookingForm");
  const bookingErrorMsg = document.getElementById("bookingErrorMsg");
  const bookingConfirmNote = document.getElementById("bookingConfirmNote");
  const bookingStamp = document.getElementById("bookingStamp");
  const tktDate = document.getElementById("tktDate");
  const tktTime = document.getElementById("tktTime");
  const tktZone = document.getElementById("tktZone");
  const tktGuests = document.getElementById("tktGuests");

  const bookingState = {
    dateLabel: "",
    dayOfWeek: 2,
    time: "19:30",
    zoneId: DATA.seatZones[0].id,
    tableLabel: "",
    guests: 2,
  };

  function buildBookingDates() {
    const today = new Date();
    bookingDateChips.innerHTML = "";
    let pickedFirst = false;

    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const dow = d.getDay();
      const info = DATA.openingHours[dow];
      const closed = Boolean(info && info.closed);
      const dayName = d.toLocaleDateString("en-US", { weekday: "short" });
      const dateStr = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      const label = i === 0 ? `Today · ${dateStr}` : `${dayName} · ${dateStr}`;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-chip";
      btn.textContent = closed ? `${label} (Closed)` : label;
      btn.disabled = closed;

      if (!closed && !pickedFirst) {
        pickedFirst = true;
        btn.classList.add("active");
        bookingState.dateLabel = label;
        bookingState.dayOfWeek = dow;
      }

      btn.addEventListener("click", () => {
        bookingDateChips.querySelectorAll(".choice-chip").forEach((c) => c.classList.remove("active"));
        btn.classList.add("active");
        bookingState.dateLabel = label;
        bookingState.dayOfWeek = dow;
        buildBookingTimes();
        updateBookingTicket();
      });

      bookingDateChips.appendChild(btn);
    }
    buildBookingTimes();
  }

  function buildBookingTimes() {
    const info = DATA.openingHours[bookingState.dayOfWeek] || DATA.openingHours[2];
    const slots = info.slots.length ? info.slots : ["18:30", "19:30", "20:30", "21:30"];
    if (!slots.includes(bookingState.time)) bookingState.time = slots[0];

    bookingTimeChips.innerHTML = "";
    slots.forEach((slot) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `choice-chip${slot === bookingState.time ? " active" : ""}`;
      btn.textContent = slot;
      btn.addEventListener("click", () => {
        bookingTimeChips.querySelectorAll(".choice-chip").forEach((c) => c.classList.remove("active"));
        btn.classList.add("active");
        bookingState.time = slot;
        updateBookingTicket();
      });
      bookingTimeChips.appendChild(btn);
    });
  }

  function buildBookingZones() {
    bookingZoneChips.innerHTML = "";
    DATA.seatZones.forEach((z) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `zone-chip${z.id === bookingState.zoneId ? " active" : ""}`;
      btn.innerHTML = `
        <img src="${z.image}" alt="${z.name}" loading="lazy" />
        <div class="zone-chip-meta">
          <strong>${z.name}</strong>
          <small>${z.tag}</small>
        </div>
      `;
      btn.addEventListener("click", () => selectSeatZone(z.id));
      bookingZoneChips.appendChild(btn);
    });
  }

  function selectSeatZone(zoneId, tableLabel = "") {
    bookingState.zoneId = zoneId;
    bookingState.tableLabel = tableLabel;
    const zone = DATA.seatZones.find((z) => z.id === zoneId) || DATA.seatZones[0];
    bookingZoneChips.querySelectorAll(".zone-chip").forEach((c, idx) => {
      c.classList.toggle("active", DATA.seatZones[idx].id === zone.id);
    });
    bookingZoneImg.src = zone.image;
    bookingZoneCaption.textContent = `${zone.name} · ${zone.desc}`;
    updateBookingTicket();
  }

  function updateBookingTicket() {
    const zone = DATA.seatZones.find((z) => z.id === bookingState.zoneId) || DATA.seatZones[0];
    tktDate.textContent = bookingState.dateLabel || "—";
    tktTime.textContent = bookingState.time || "—";
    tktZone.textContent = bookingState.tableLabel ? `${zone.name} (${bookingState.tableLabel})` : zone.name;
    tktGuests.textContent = `${bookingState.guests} ${bookingState.guests === 1 ? "Guest" : "Guests"}`;
  }

  guestsMinusBtn.addEventListener("click", () => {
    bookingState.guests = Math.max(1, bookingState.guests - 1);
    guestsCountVal.textContent = bookingState.guests;
    updateBookingTicket();
  });

  guestsPlusBtn.addEventListener("click", () => {
    bookingState.guests = Math.min(20, bookingState.guests + 1);
    guestsCountVal.textContent = bookingState.guests;
    updateBookingTicket();
  });

  bookingForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("guestNameInput").value.trim();
    const phone = document.getElementById("guestPhoneInput").value.trim();
    if (name.length < 2) {
      bookingErrorMsg.textContent = "Please enter your name for the reservation pass.";
      return;
    }
    if (phone.replace(/\D/g, "").length < 7) {
      bookingErrorMsg.textContent = "Please enter a valid contact phone number.";
      return;
    }
    bookingErrorMsg.textContent = "";
    bookingStamp.textContent = "REQUESTED";
    bookingStamp.classList.add("is-requested");
    bookingConfirmNote.textContent = `Table requested for ${name} · We will confirm shortly via SMS.`;
  });

  // 3D Venue Seat Picker Modal
  const venue3dModal = document.getElementById("venue3dModal");
  const venue3dClose = document.getElementById("venue3dClose");
  const venue3dStage = document.getElementById("venue3dStage");
  const venue3dFloor = document.getElementById("venue3dFloor");
  const venue3dTables = document.getElementById("venue3dTables");
  const venue3dSelectedLabel = document.getElementById("venue3dSelectedLabel");
  const venue3dConfirmBtn = document.getElementById("venue3dConfirmBtn");

  let picked3dZoneId = DATA.seatZones[0].id;
  let picked3dTable = DATA.seatZones[0].tables[1];

  function render3dTables() {
    venue3dTables.innerHTML = "";
    DATA.seatZones.forEach((zone) => {
      zone.tables.forEach((t) => {
        const pin = document.createElement("button");
        pin.type = "button";
        pin.className = `venue-table-pin${picked3dTable && picked3dTable.id === t.id ? " active" : ""}`;
        pin.style.left = `${t.x}%`;
        pin.style.top = `${t.y}%`;
        pin.textContent = `${t.label} (${t.seats})`;
        pin.addEventListener("click", (e) => {
          e.stopPropagation();
          picked3dZoneId = zone.id;
          picked3dTable = t;
          venue3dSelectedLabel.textContent = `Selected: ${zone.name} · ${t.label} (${t.seats} seats)`;
          render3dTables();
        });
        venue3dTables.appendChild(pin);
      });
    });
  }

  function openVenue3dModal() {
    render3dTables();
    venue3dModal.hidden = false;
  }

  ["navBook3dBtn", "mobileBook3dBtn", "fsExploreVenueBtn", "bookingOpen3dBtn"].forEach((id) => {
    document.getElementById(id)?.addEventListener("click", openVenue3dModal);
  });

  venue3dClose.addEventListener("click", () => { venue3dModal.hidden = true; });
  venue3dModal.addEventListener("click", (e) => { if (e.target === venue3dModal) venue3dModal.hidden = true; });
  venue3dConfirmBtn.addEventListener("click", () => {
    if (picked3dTable) {
      selectSeatZone(picked3dZoneId, picked3dTable.label);
    }
    venue3dModal.hidden = true;
    document.getElementById("booking").scrollIntoView({ behavior: "smooth" });
  });

  // Tilt 3D floor plan by dragging
  let tiltDragging = false, tiltStartX = 0, tiltStartY = 0, rotX = 38, rotZ = -6;
  venue3dStage.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".venue-table-pin")) return;
    tiltDragging = true;
    tiltStartX = e.clientX;
    tiltStartY = e.clientY;
  });
  window.addEventListener("pointermove", (e) => {
    if (!tiltDragging) return;
    const dx = e.clientX - tiltStartX;
    const dy = e.clientY - tiltStartY;
    tiltStartX = e.clientX;
    tiltStartY = e.clientY;
    rotZ = clamp(rotZ + dx * 0.25, -28, 28);
    rotX = clamp(rotX - dy * 0.2, 18, 56);
    venue3dFloor.style.transform = `rotateX(${rotX}deg) rotateZ(${rotZ}deg)`;
  });
  window.addEventListener("pointerup", () => { tiltDragging = false; });

  /* =========================================================
     12. UNIFIED RAF LOOP & INIT
     ========================================================= */
  function measureAll() {
    computeHeroGeometry();
    applyHeroRotation(currentTableDeg, false);
    measureSections();
    measureCocktailReel();
    measureMenuBook();
  }

  let fsVisible = false;
  new IntersectionObserver((entries) => { fsVisible = entries[0].isIntersecting; }).observe(fsFrame);

  function tickFrame() {
    updateCocktailReelFrame();
    updateMenuBookFrame();
    renderJellyRibbon();
    if (fsVisible && fsAutoSweep && !fsDragging) {
      fsSweepPhase += 0.015;
      setFsWipe(42 + Math.sin(fsSweepPhase) * 26);
    }
    requestAnimationFrame(tickFrame);
  }

  window.addEventListener("scroll", () => {
    updateNavOnScroll();
    updateMobileStripsOnScroll();
  }, { passive: true });

  window.addEventListener("resize", measureAll);

  // Initialize everything
  renderHeroRing();
  updateHeroCopy();
  updateOpenStatus();
  renderTableBuilder();
  syncPreorderToBooking();
  buildBookingDates();
  buildBookingZones();
  updateBookingTicket();
  measureAll();
  updateNavOnScroll();
  requestAnimationFrame(tickFrame);
})();
