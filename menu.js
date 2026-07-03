// ── DOM ──────────────────────────────────────────────────
const theMenu             = document.getElementById("menu");
const categoriesContainer = document.getElementById("categories");
const cartButton          = document.getElementById("cart-button");
const cartModal           = document.getElementById("cart-modal");
const cartItemsContainer  = document.getElementById("cart-items");
const closeCartButton     = document.getElementById("close-cart");
const totalDisplay        = document.getElementById("total-display");
const cartCountEl         = document.getElementById("cart-count");

let cart        = loadCartFromStorage();
let allProducts = [];
let allCats     = [];
let activeCatId = 0;
let searchQuery = "";
let viewMode = localStorage.getItem("ec_view") || "grid"; // "grid" | "list"

// ── CART PERSISTENCE ─────────────────────────────────────
function loadCartFromStorage() {
  try { return JSON.parse(localStorage.getItem("ec_cart") || "[]"); }
  catch { return []; }
}
function saveCartToStorage() {
  try { localStorage.setItem("ec_cart", JSON.stringify(cart)); } catch {}
}
function clearCartStorage() {
  try { localStorage.removeItem("ec_cart"); } catch {}
}

// Variable global para evitar errores de sintaxis en el HTML del modal
window.currentPendingMsg = null;

// ── VISITS COUNTER ───────────────────────────────────────
function trackVisit() {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const visits = JSON.parse(localStorage.getItem("ec_visits") || "{}");
    visits[today] = (visits[today] || 0) + 1;
    visits._total = (visits._total || 0) + 1;
    localStorage.setItem("ec_visits", JSON.stringify(visits));
  } catch {}
}

function getVisits() {
  try { return JSON.parse(localStorage.getItem("ec_visits") || "{}"); }
  catch { return {}; }
}

// ── POPULARITY ───────────────────────────────────────────
function getPopularity() {
  try { return JSON.parse(localStorage.getItem("ec_popularity") || "{}"); }
  catch { return {}; }
}

function incrementPopularity(id) {
  const p = getPopularity();
  p[String(id)] = (p[String(id)] || 0) + 1;
  try { localStorage.setItem("ec_popularity", JSON.stringify(p)); } catch {}
}

function getTopIds(n = 5) {
  return Object.entries(getPopularity())
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([id]) => String(id));
}

// ── ORDER HISTORY ────────────────────────────────────────
function saveOrderHistory() {
  try {
    const history = JSON.parse(localStorage.getItem("ec_order_history") || "[]");
    const order = {
      date: new Date().toLocaleString("es-CO"),
      items: cart.map(i => ({ id: i.id, name: i.name, price: i.price, quantity: i.quantity, emoji: i.emoji })),
      total: cart.reduce((s, i) => s + i.price * i.quantity, 0)
    };
    history.unshift(order);
    localStorage.setItem("ec_order_history", JSON.stringify(history.slice(0, 5)));
  } catch {}
}

function getOrderHistory() {
  try { return JSON.parse(localStorage.getItem("ec_order_history") || "[]"); }
  catch { return []; }
}

function getHighDemand() {
  try { return JSON.parse(localStorage.getItem("ec_demand") || "{}"); }
  catch { return {}; }
}

function renderDemandBanner() {
  const existing = document.getElementById("demand-banner");
  const d = getHighDemand();
  if (!d.active) { existing?.remove(); return; }

  if (existing) return; 
  const banner = document.createElement("div");
  banner.id = "demand-banner";
  banner.innerHTML = `⏱ ${d.message || "Alta demanda ahora — pedidos en ~50 min"}`;
  document.querySelector(".hero-banner")?.after(banner);
}
const DEV_ALWAYS_OPEN = false; // Cambia a false para volver al horario normal.
// ── SCHEDULE ─────────────────────────────────────────────
function getOpenStatus() {

  // Modo desarrollo: siempre abierto
  if (DEV_ALWAYS_OPEN) {
    return {
      isOpen: true,
      minsLeft: 0,
      manualClose: false
    };
  }

  if (localStorage.getItem("ec_manual_close") === "1") {
    return { isOpen: false, minsLeft: 0, manualClose: true };
  }

  const now = new Date();
  const day = now.getDay();
  const time = now.getHours() + now.getMinutes() / 60;

  const isWeekend = day === 0 || day === 6;
  const open = isWeekend ? 17 : 18;
  const close = isWeekend ? 24 : 23;

  const isOpen = time >= open && time < close;

  let minsLeft;

  if (isOpen) {
    minsLeft = Math.round((close - time) * 60);
  } else {
    const tomorrow = (day + 1) % 7;
    const tWeekend = tomorrow === 0 || tomorrow === 6;
    const nextOpen = tWeekend ? 17 : 18;

    minsLeft = time < open
      ? Math.round((open - time) * 60)
      : Math.round((24 - time + nextOpen) * 60);
  }

  return { isOpen, minsLeft, manualClose: false };
}

const SCHEDULE_DAYS = [
  { label: "Lunes",     open: "6:00 PM", close: "11:00 PM" },
  { label: "Martes",    open: "6:00 PM", close: "11:00 PM" },
  { label: "Miércoles", open: "6:00 PM", close: "11:00 PM" },
  { label: "Jueves",    open: "6:00 PM", close: "11:00 PM" },
  { label: "Viernes",   open: "6:00 PM", close: "11:00 PM" },
  { label: "Sábado",    open: "5:00 PM", close: "12:00 AM" },
  { label: "Domingo",   open: "5:00 PM", close: "12:00 AM" },
];

function renderBadge() {
  const badge = document.querySelector(".badge-open, .badge-abierto, .badge-cerrado");
  if (!badge) return;
  const { isOpen, minsLeft, manualClose } = getOpenStatus();
  if (manualClose) {
    badge.textContent = `● Cerrado temporalmente`;
    badge.className   = "badge-cerrado";
  } else {
    const h = Math.floor(minsLeft / 60);
    const m = minsLeft % 60;
    const timeStr = h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ""}` : `${m}m`;
    badge.textContent = isOpen
      ? `● Abierto — cierra en ${timeStr}`
      : `● Cerrado — abre en ${timeStr}`;
    badge.className   = isOpen ? "badge-abierto" : "badge-cerrado";
  }
  badge.title = "Ver horarios";
  badge.style.cursor = "pointer";
  if (DEV_ALWAYS_OPEN) {
    badge.textContent = "● Abierto";
    badge.className = "badge-abierto";
    badge.title = "Ver horarios";
    badge.style.cursor = "pointer";
    return;
  }
}

function initSchedulePopup() {
  document.addEventListener("click", e => {
    const badge = e.target.closest(".badge-abierto, .badge-cerrado, .badge-open");
    if (badge) { showScheduleModal(); return; }
    const modal = document.getElementById("schedule-modal");
    if (modal && !modal.querySelector(".schedule-box").contains(e.target)) modal.remove();
  });
}

function showScheduleModal() {
  document.getElementById("schedule-modal")?.remove();
  const today = new Date().getDay();
  const todayIdx = today === 0 ? 6 : today - 1;
  const rows = SCHEDULE_DAYS.map((d, i) => `
    <div class="sch-row${i === todayIdx ? " sch-today" : ""}">
      <span class="sch-day">${d.label}${i === todayIdx ? " <span class='sch-hoy'>hoy</span>" : ""}</span>
      <span class="sch-hours">${d.open} – ${d.close}</span>
    </div>`).join("");
  const div = document.createElement("div");
  div.id = "schedule-modal";
  div.innerHTML = `<div class="schedule-box">
    <div class="schedule-title">🕐 Horario de atención</div>
    ${rows}
    <button class="schedule-close" onclick="document.getElementById('schedule-modal').remove()">Cerrar</button>
  </div>`;
  document.body.appendChild(div);
}

// ── CONFETI MUNDIALISTA ──────────────────────────────────
function lanzarConfeti(emojis = ["🎉", "⚽", "🎊"], count = 16) {
  for (let i = 0; i < count; i++) {
    const el = document.createElement("div");
    el.className = "confetti-piece";
    el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    el.style.left = Math.random() * 100 + "vw";
    el.style.fontSize = (14 + Math.random() * 16) + "px";
    el.style.animationDuration = (1.6 + Math.random() * 1.3) + "s";
    el.style.animationDelay = (Math.random() * 0.25) + "s";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }
}

function checkout() {
  const { isOpen } = getOpenStatus();
  if (!isOpen) { showClosedAlert(); return; }
  if (!cart.length) { showNotification("Tu carrito está vacío", "error"); return; }
  cartModal.classList.remove("show");
  document.getElementById("pedido-modal").style.display = "flex";
}

function showClosedAlert() {
  document.getElementById("closed-alert")?.remove();
  const now = new Date();
  const day = now.getDay();
  const todayIdx = day === 0 ? 6 : day - 1;
  const nextDay = SCHEDULE_DAYS[(todayIdx + 1) % 7];
  const div = document.createElement("div");
  div.id = "closed-alert";
  div.innerHTML = `<div class="closed-alert-box">
    <div class="closed-alert-icon">😴</div>
    <h3>¡Estamos cerrados!</h3>
    <p>En este momento no estamos recibiendo pedidos.</p>
    <p class="closed-next">Volvemos <strong>${nextDay.label}</strong> desde las <strong>${nextDay.open}</strong></p>
    <button onclick="document.getElementById('closed-alert').remove()">Entendido</button>
  </div>`;
  document.body.appendChild(div);
}

// ── SMART SEARCH ─────────────────────────────────────────
const searchAliases = [
  { terms: ["2 personas","dos personas","para dos","pareja","para 2"],
    keywords: ["dos personas","2 personas","doble","familiar","picada dos","para dos"] },
  { terms: ["3 personas","tres personas","para tres","para 3"],
    keywords: ["tres","3 personas","familiar","mediana"] },
  { terms: ["4 personas","cuatro","familia","para 4"],
    keywords: ["familiar","super familiar","cuatro","picada el cuñao","la master"] },
  { terms: ["1 persona","individual","personal","para uno","solo"],
    keywords: ["sencill","personal","porción","clásic"] },
  { terms: ["grande","gigante","super","mega"],
    keywords: ["super","mega","master","familiar","grande"] },
  { terms: ["pequeño","pequeña","mini","chico"],
    keywords: ["mini","sencill","personal","porción"] },
  { terms: ["pollo"],   keywords: ["pollo","pechuga"] },
  { terms: ["cerdo","lomo","puerco"], keywords: ["cerdo","lomo","chicharrón"] },
  { terms: ["mixto","variado","de todo","combinado"],
    keywords: ["mixto","mixta","especial","el cuñao","master"] },
  { terms: ["barato","económico"], keywords: ["sencill","personal","clásic"] },
];

function smartSearch(query, products) {
  if (!query) return products;
  const q = query.toLowerCase().trim();
  for (const alias of searchAliases) {
    if (alias.terms.some(t => q.includes(t) || t.includes(q))) {
      const matched = products.filter(p => {
        const text = `${p.nombre} ${p.descripcion || ""}`.toLowerCase();
        return alias.keywords.some(kw => text.includes(kw));
      });
      if (matched.length) return matched;
    }
  }
  return products.filter(p => {
    const text = `${p.nombre} ${p.descripcion || ""}`.toLowerCase();
    return q.split(/\s+/).every(word => text.includes(word));
  });
}

// ── EMOJIS ───────────────────────────────────────────────
const catEmojis = {
  "Salchipapas":"🍟","Perros Calientes":"🌭","Hamburguesas":"🍔",
  "Desgranados":"🌽","Patacones Rellenos":"🫓",
  "Arepas Picadas y Chuzos":"🫔","Pizzas":"🍕",
  "Picadas":"🥩","Asados":"🔥","Bebidas":"🥤"
};

const getEmoji   = name => catEmojis[name] || "🍽️";

function estimateETA() {
  const demand = getHighDemand();
  const base = 30;
  const extra = demand.active ? 15 : 0;
  const itemExtra = Math.min(cart.reduce((s,i) => s + i.quantity, 0) * 2, 15);
  const mins = base + extra + itemExtra;
  return `~${mins} min`;
}
const getCatName = id   => (allCats.find(c => c.id === id) || {}).nombre || "";

// ── LOAD ─────────────────────────────────────────────────
function loadCategories() {
  Promise.all([
    fetch("categorias.json").then(r => r.json()),
    fetch("productos.json").then(r => r.json())
  ]).then(([cats, products]) => {
    allCats     = cats;
    allProducts = products;
    buildCategories();
    renderAll();
    renderBadge();
    renderDemandBanner();
    setInterval(renderBadge, 60000);
  });
}

// colores de balón por nombre de categoría (índice visual, no ID)
const catColors = {
  "Salchipapas": "#e0b400",
  "Perros Calientes": "#2f6fd6",
  "Hamburguesas": "#c23a3a",
  "Desgranados": "#3a9b5c",
  "Patacones Rellenos": "#c97a2b",
  "Arepas Picadas y Chuzos": "#8a5fc2",
  "Pizzas": "#d96a3c",
  "Picadas": "#b08a3e",
  "Asados": "#555",
  "Bebidas": "#2f8f8f"
};

function buildCategories() {
  const counts = {};
  allProducts.forEach(p => { counts[p.categoria_id] = (counts[p.categoria_id] || 0) + 1; });

  // botón "Todos"
  const all = document.createElement("button");
  all.className = "category-btn active";
  all.dataset.id = "0";
  all.innerHTML = `
    <span class="cat-ball" style="background:radial-gradient(circle at 32% 28%, #fff9c4, #d4af37 65%)">✨</span>
    <span class="cat-name">Todo</span>
    <span class="cat-count">${allProducts.length}</span>`;
  categoriesContainer.appendChild(all);

  allCats.forEach(cat => {
    const btn = document.createElement("button");
    btn.className  = "category-btn";
    btn.dataset.id = cat.id;
    const color  = catColors[cat.nombre.trim()] || "#888";
    const light  = color + "cc";
    btn.innerHTML  = `
      <span class="cat-ball" style="background:radial-gradient(circle at 32% 28%, ${light}, ${color} 65%)">⚽</span>
      <span class="cat-name">${cat.nombre.trim()}</span>
      <span class="cat-count">${counts[cat.id] || 0}</span>`;
    categoriesContainer.appendChild(btn);
  });
  categoriesContainer.addEventListener("click", e => {
    const btn = e.target.closest(".category-btn");
    if (!btn) return;
    document.querySelectorAll(".category-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    activeCatId = parseInt(btn.dataset.id);
    const si = document.getElementById("search-input");
    const sc = document.getElementById("search-clear");
    if (si) { si.value = ""; searchQuery = ""; }
    if (sc) sc.style.display = "none";
    renderAll();
    setTimeout(() => {
      const main = document.querySelector("main");
      if (!main) return;
      const stickyHeight = (document.querySelector("header")?.offsetHeight || 0)
                         + (document.getElementById("search-cat-wrapper")?.offsetHeight || 0);
      const top = main.getBoundingClientRect().top + window.scrollY - stickyHeight - 8;
      window.scrollTo({ top, behavior: "smooth" });
    }, 80);
    const url = new URL(window.location);
    if (activeCatId > 0) url.searchParams.set("cat", activeCatId);
    else url.searchParams.delete("cat");
    history.replaceState(null, "", url);
  });
}

// ── RENDER ───────────────────────────────────────────────
function renderAll() {
  theMenu.innerHTML = "";
  let pool = activeCatId > 0
    ? allProducts.filter(p => p.categoria_id === activeCatId)
    : [...allProducts];
  if (searchQuery) pool = smartSearch(searchQuery, pool);

  if (!searchQuery && activeCatId === 0) {
    const topIds = getTopIds(5);
    if (topIds.length) {
      const topProducts = topIds.map(id => allProducts.find(p => String(p.id) === id)).filter(Boolean);
      theMenu.style.display = "block";
      appendSection("🔥 Lo más pedido", topProducts, true);
      appendSection("Todo el menú", pool, false);
      setLabel("Todo el menú", pool.length);
      return;
    }
  }

  if (!searchQuery && activeCatId === 7) {
    theMenu.style.display = "block";
    renderPizzas(pool);
    setLabel("🍕 Pizzas", pool.length);
    applyViewMode();
    return;
  }

  theMenu.style.display = "";
  applyViewMode();
  const label = searchQuery
    ? `Resultados para "${searchQuery}"`
    : activeCatId > 0
      ? `${getEmoji(getCatName(activeCatId))} ${getCatName(activeCatId)}`
      : "Todo el menú";
  setLabel(label, pool.length);

  if (!pool.length) {
    theMenu.innerHTML = `<div class="empty-state"><div class="empty-icon">🔍</div><p>Sin resultados</p><small>Intenta con otro término</small></div>`;
    return;
  }
  pool.forEach(p => theMenu.appendChild(buildCard(p)));
}

// ── PIZZAS ───────────────────────────────────────────────
const PIZZA_SIZES_ORDER = [
  { label: "Porción",        porciones: "1 porción"    },
  { label: "Personal",       porciones: "4 porciones"  },
  { label: "Mediana",        porciones: "6 porciones"  },
  { label: "Familiar",       porciones: "8 porciones"  },
  { label: "Super Familiar", porciones: "12 porciones" },
];

function renderPizzas(pool) {
  theMenu.innerHTML = "";
  const flavors = pool.filter(p => p.sabor && p.tamaños);
  const others  = pool.filter(p => !p.sabor || !p.tamaños);
  PIZZA_SIZES_ORDER.forEach(size => {
    const sabores = flavors.map(pizza => {
      const tam = pizza.tamaños.find(t => t.label === size.label);
      return tam ? { pizza, tam } : null;
    }).filter(Boolean);
    if (!sabores.length) return;
    theMenu.appendChild(buildSizeAccordion(size, sabores));
  });
  others.forEach(p => theMenu.appendChild(buildCard(p)));
}

function buildSizeAccordion(size, sabores) {
  const minPrice = Math.min(...sabores.map(s => s.tam.precio));
  const wrap = document.createElement("div");
  wrap.className = "pizza-card";
  const saboresHTML = sabores.map(({ pizza, tam }) => `
    <div class="pizza-size-row">
      <div class="pizza-size-info">
        <span class="pizza-size-label">${pizza.nombre}</span>
        <span class="pizza-size-porciones">${pizza.descripcion || ""}</span>
      </div>
      <div class="pizza-size-actions">
        <span class="pizza-size-price">$${parseInt(tam.precio).toLocaleString("es-CO")}</span>
        <button class="add-btn add-btn-sm" onclick="addToCart('${tam.id}','🍕 ${pizza.nombre} (${size.label})',${tam.precio},'🍕')">+</button>
      </div>
    </div>`).join("");
  wrap.innerHTML = `
    <div class="pizza-header" onclick="togglePizza(this)">
      <div class="pizza-header-left">
        <span class="pizza-emoji">🍕</span>
        <div>
          <div class="pizza-name">${size.label}</div>
          <div class="pizza-desc">${size.porciones} · ${sabores.length} sabores</div>
        </div>
      </div>
      <div class="pizza-header-right">
        <span class="pizza-from">desde $${parseInt(minPrice).toLocaleString("es-CO")}</span>
        <span class="pizza-chevron">▾</span>
      </div>
    </div>
    <div class="pizza-sizes" style="display:none">${saboresHTML}</div>`;
  return wrap;
}

function togglePizza(header) {
  const sizes   = header.nextElementSibling;
  const chevron = header.querySelector(".pizza-chevron");
  const isOpen  = sizes.style.display !== "none";
  sizes.style.display     = isOpen ? "none" : "block";
  chevron.style.transform = isOpen ? "rotate(0deg)" : "rotate(180deg)";
}

function appendSection(title, products, isTop) {
  if (!products.length) return;
  const wrap = document.createElement("div");
  wrap.className = "menu-section";
  wrap.innerHTML = `<div class="menu-section-title${isTop ? " top" : ""}">
    ${title} <span class="section-sub">${products.length} producto${products.length !== 1 ? "s" : ""}</span>
  </div>`;
  const grid = document.createElement("div");
  grid.className = "menu-grid";
  products.forEach(p => grid.appendChild(buildCard(p, isTop)));
  wrap.appendChild(grid);
  theMenu.appendChild(wrap);
}

function setLabel(label, count) {
  const sl = document.getElementById("section-label");
  const sc = document.getElementById("section-count");
  if (sl) sl.textContent = label;
  if (sc) sc.textContent = count ? `${count} producto${count !== 1 ? "s" : ""}` : "";
}

// ── BUILD CARD ─────────────────────────────────────────
function buildCard(product, highlight = false) {
  const card    = document.createElement("div");
  const catName = getCatName(product.categoria_id);
  const emoji   = getEmoji(catName);
  const safeId   = String(product.id).replace(/'/g, "");

  // Detecta "⭐ Premium" en el nombre y lo separa en un badge limpio
  let nombreLimpio = product.nombre;
  let isPremium = !!product.premium;
  const premiumMatch = nombreLimpio.match(/\s*⭐?\s*premium\s*$/i);
  if (premiumMatch) {
    isPremium = true;
    nombreLimpio = nombreLimpio.replace(/\s*⭐?\s*premium\s*$/i, "").trim();
  }
  const safeName = nombreLimpio.replace(/'/g, "\'");

  card.className = "menu-item"
    + (highlight ? " menu-item-highlight" : "")
    + (isPremium ? " menu-item-premium" : "");

  let badgeHTML = "";
  if (isPremium)
    badgeHTML = `<span class="item-badge badge-premium">⭐ Premium</span>`;
  else if (product.popular)
    badgeHTML = `<span class="item-badge badge-popular">🔥 POPULAR</span>`;
  else if (product.nuevo)
    badgeHTML = `<span class="item-badge badge-new">🆕 NUEVO</span>`;

  card.innerHTML = `
    <div class="card-top">
      <span class="card-emoji">${emoji}</span>
      ${badgeHTML}
    </div>
    <h5>${nombreLimpio}</h5>
    <p>${product.descripcion || ""}</p>
    <div class="menu-item-footer">
      <div class="price"><span class="dollar">$ </span>${parseInt(product.precio).toLocaleString("es-CO")}</div>
      <button class="add-btn" onclick="openNoteModal('${safeId}','${safeName}',${product.precio},'${emoji}')">+</button>
    </div>`;
  return card;
}
// ── PRODUCT NOTE MODAL ───────────────────────────────────
window._noteBtn = null;

function openNoteModal(id, name, price, emoji) {
  window._noteBtn = event?.currentTarget || null;
  document.getElementById("note-modal")?.remove();
  const div = document.createElement("div");
  div.id = "note-modal";
  div.innerHTML = `
    <div class="note-modal-box">
      <div class="conf-handle"></div>
      <div class="note-modal-header">
        <span style="font-size:32px">${emoji}</span>
        <div style="flex:1">
          <div class="note-modal-name">${name}</div>
          <div class="note-modal-price">$${parseInt(price).toLocaleString("es-CO")}</div>
        </div>
        <button class="close-modal-btn" onclick="document.getElementById('note-modal').remove()">✕</button>
      </div>
      <label class="note-label">¿Alguna personalización?</label>
      <textarea id="note-input" placeholder="Ej: sin cebolla, término medio, sin salsa..." rows="3"></textarea>
      <div class="note-modal-actions">
        <button class="btn-enviar" id="note-add-btn" onclick="addToCartWithNote('${id}','${name}',${price},'${emoji}')">Agregar al carrito</button>
        <button class="btn-cancelar" onclick="document.getElementById('note-modal').remove()">Cancelar</button>
      </div>
    </div>`;
  document.body.appendChild(div);
  setTimeout(() => div.querySelector("textarea")?.focus(), 50);
}

function addToCartWithNote(id, name, price, emoji) {
  const note = document.getElementById("note-input")?.value.trim();
  const btn  = document.getElementById("note-add-btn");
  document.getElementById("note-modal")?.remove();
  const displayName = note ? `${name} (${note})` : name;
  addToCart(id, displayName, price, emoji, btn);
}

// ── SHARE ─────────────────────────────────────────────────
function shareProduct(e, id, name) {
  e.stopPropagation();
  const catId = allProducts.find(p => String(p.id) === String(id))?.categoria_id;
  const url = new URL(window.location.href.split("?")[0]);
  if (catId) url.searchParams.set("cat", catId);
  const shareUrl = url.toString();
  if (navigator.share) {
    navigator.share({ title: `El Cuñao — ${name}`, url: shareUrl });
  } else {
    navigator.clipboard.writeText(shareUrl).then(() => {
      showNotification("¡Link copiado! 🔗", "success");
    });
  }
}

function shareCategory() {
  const url = new URL(window.location.href);
  if (navigator.share) {
    const catName = activeCatId > 0 ? getCatName(activeCatId) : "Menú";
    navigator.share({ title: `El Cuñao — ${catName}`, url: url.toString() });
  } else {
    navigator.clipboard.writeText(url.toString()).then(() => {
      showNotification("¡Link copiado! 🔗", "success");
    });
  }
}

// ── VIEW MODE ────────────────────────────────────────────
function applyViewMode() {
  document.querySelectorAll("#menu, .menu-grid").forEach(el => {
    el.classList.toggle("view-list", viewMode === "list");
  });
  const icon = document.getElementById("fab-view-icon");
  const lbl  = document.getElementById("fab-view-lbl");
  if (icon) icon.textContent = viewMode === "grid" ? "☰" : "⊞";
  if (lbl)  lbl.textContent  = viewMode === "grid" ? "Lista" : "Cuadrícula";
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
}

// ── FLOATING ACTION MENU (draggable + collapsible) ────────
function initFloatingMenu() {
  const savedTheme = localStorage.getItem("ec_theme") || "dark";
  applyTheme(savedTheme);
  viewMode = localStorage.getItem("ec_view") || "grid";
  applyViewMode();

  const isDark = () =>
    (document.documentElement.getAttribute("data-theme") || "dark") === "dark";

  const wrap = document.createElement("div");
  wrap.id = "fab-menu";
  wrap.innerHTML = `
    <button id="fab-menu-toggle" aria-label="Opciones">⚙️</button>
    <div id="fab-menu-panel">
      <button id="fab-theme-btn" class="fab-option-btn">
        <span id="fab-theme-icon">${savedTheme === "dark" ? "☀️" : "🌙"}</span>
        <span id="fab-theme-lbl">${savedTheme === "dark" ? "Modo claro" : "Modo oscuro"}</span>
      </button>
      <div class="fab-divider"></div>
      <button id="fab-view-btn" class="fab-option-btn">
        <span id="fab-view-icon">${viewMode === "grid" ? "☰" : "⊞"}</span>
        <span id="fab-view-lbl">${viewMode === "grid" ? "Lista" : "Cuadrícula"}</span>
      </button>
      <div class="fab-divider"></div>
      <button id="fab-tutorial-btn" class="fab-option-btn">
        <span>❓</span>
        <span>Cómo pedir</span>
      </button>
    </div>`;
  // Se inserta dentro del header (siempre visible y sticky) en vez de
  // flotar encima del contenido, para que nunca tape productos al hacer scroll.
  const headerInner = document.querySelector(".header-inner");
  (headerInner || document.body).appendChild(wrap);

  const toggle = wrap.querySelector("#fab-menu-toggle");
  const panel  = wrap.querySelector("#fab-menu-panel");
  let panelOpen = false;

  function openPanel()  { panelOpen = true;  panel.classList.add("fab-open");  toggle.classList.add("fab-toggle-open"); }
  function closePanel() { panelOpen = false; panel.classList.remove("fab-open"); toggle.classList.remove("fab-toggle-open"); }

  document.addEventListener("click", e => {
    if (panelOpen && !wrap.contains(e.target)) closePanel();
  });

  toggle.addEventListener("click", e => {
    panelOpen ? closePanel() : openPanel();
    e.stopPropagation();
  });

  wrap.querySelector("#fab-theme-btn").addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    applyTheme(next); localStorage.setItem("ec_theme", next);
    wrap.querySelector("#fab-theme-icon").textContent = next === "dark" ? "☀️" : "🌙";
    wrap.querySelector("#fab-theme-lbl").textContent  = next === "dark" ? "Modo claro" : "Modo oscuro";
  });

  wrap.querySelector("#fab-view-btn").addEventListener("click", () => {
    viewMode = viewMode === "grid" ? "list" : "grid";
    localStorage.setItem("ec_view", viewMode);
    applyViewMode();
  });

  wrap.querySelector("#fab-tutorial-btn").addEventListener("click", () => {
    closePanel();
    openTutorial();
  });
}

function initThemeToggle() { initFloatingMenu(); }
function initViewToggle()  {}



// ── UPSELL SUGGESTIONS ───────────────────────────────────
const upsellRules = [
  { fromCats: [1,2,3,4,5,6,8,9], suggestCat: 10, msg: "¿Le agregas algo de tomar? 🥤" },
  { fromCats: [10],               suggestCat:  1, msg: "¿Y unas salchipapas para acompañar? 🍟" },
  { fromCats: [7],                suggestCat: 10, msg: "¿Una bebida para la pizza? 🥤" },
];

let lastUpsellTime = 0;
function maybeShowUpsell(addedId) {
  const now = Date.now();
  if (now - lastUpsellTime < 12000) return; // max once every 12s
  const prod = allProducts.find(p => String(p.id) === String(addedId));
  if (!prod) return;
  const rule = upsellRules.find(r => r.fromCats.includes(prod.categoria_id));
  if (!rule) return;
  const already = cart.some(i => {
    const cp = allProducts.find(p => String(p.id) === String(i.id));
    return cp && cp.categoria_id === rule.suggestCat;
  });
  if (already) return;
  const suggestions = allProducts
    .filter(p => p.categoria_id === rule.suggestCat)
    .slice(0, 3);
  if (!suggestions.length) return;
  lastUpsellTime = now;
  showUpsellModal(rule.msg, suggestions);
}

function showUpsellModal(msg, products) {
  document.getElementById("upsell-modal")?.remove();
  const items = products.map(p => {
    const emoji = getEmoji(getCatName(p.categoria_id));
    const safeId = String(p.id).replace(/'/g,"");
    const safeName = p.nombre.replace(/'/g,"\'");
    return `
      <div class="upsell-item" onclick="addUpsellItem('${safeId}','${safeName}',${p.precio},'${emoji}')">
        <span class="upsell-emoji">${emoji}</span>
        <div class="upsell-info">
          <div class="upsell-name">${p.nombre}</div>
          <div class="upsell-price">$${parseInt(p.precio).toLocaleString("es-CO")}</div>
        </div>
        <button class="upsell-add-btn">+</button>
      </div>`;
  }).join("");
  const div = document.createElement("div");
  div.id = "upsell-modal";
  div.innerHTML = `
    <div class="upsell-box">
      <button class="upsell-close" onclick="document.getElementById('upsell-modal').remove()">✕</button>
      <div class="upsell-msg">${msg}</div>
      ${items}
      <button class="btn-cancelar" style="margin-top:4px" onclick="document.getElementById('upsell-modal').remove()">No, gracias</button>
    </div>`;
  document.body.appendChild(div);
  setTimeout(() => document.getElementById("upsell-modal")?.remove(), 8000);
}

function addUpsellItem(id, name, price, emoji) {
  document.getElementById("upsell-modal")?.remove();
  addToCart(id, name, price, emoji);
}

// ── CART ─────────────────────────────────────────────────
function flyToCart(sourceBtn, emoji) {
  const fab = document.getElementById("cart-button");
  if (!fab || !sourceBtn) return;
  const srcRect = sourceBtn.getBoundingClientRect();
  const fabRect = fab.getBoundingClientRect();
  const dot = document.createElement("div");
  dot.className = "fly-dot";
  dot.textContent = emoji;
  dot.style.cssText = `
    position:fixed;
    left:${srcRect.left + srcRect.width/2}px;
    top:${srcRect.top + srcRect.height/2}px;
    z-index:9999;pointer-events:none;
    font-size:22px;
    transition:left .55s cubic-bezier(.4,0,.2,1),top .55s cubic-bezier(.4,0,.2,1),opacity .55s,transform .55s;
    transform:scale(1);opacity:1;
  `;
  document.body.appendChild(dot);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    dot.style.left = (fabRect.left + fabRect.width/2) + "px";
    dot.style.top  = (fabRect.top  + fabRect.height/2) + "px";
    dot.style.transform = "scale(0.2)";
    dot.style.opacity   = "0";
  }));
  setTimeout(() => dot.remove(), 600);
}

function addToCart(id, name, price, emoji, sourceBtn = null) {
  id = String(id);
  incrementPopularity(id);
  const existing = cart.find(i => i.id === id && i.name === name);
  if (existing) existing.quantity++;
  else cart.push({ id, name, price, emoji: emoji || "🍽️", quantity: 1 });
  updateCart();
  if (sourceBtn) flyToCart(sourceBtn, emoji);
  showNotification(`${name.split("(")[0].trim()} añadido`, "success", "Revisa tu carrito cuando quieras 🛒");
  cartButton.classList.remove("cart-bounce");
  void cartButton.offsetWidth;
  cartButton.classList.add("cart-bounce");
  maybeShowUpsell(id);
  if (!searchQuery && activeCatId === 0) renderAll();
}

function updateCart() {
  cartItemsContainer.innerHTML = "";
  let total = 0;
  if (!cart.length) {
    cartItemsContainer.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">🛒</span>
        <p>Tu carrito está vacío</p>
        <small>Añade productos del menú</small>
      </div>`;
  } else {
    cart.forEach(item => {
      const t = item.price * item.quantity;
      total += t;
      const el = document.createElement("div");
      el.className = "cart-item";
      const safeItemId = item.id.replace(/'/g,"");
      const safeItemName = item.name.replace(/'/g,"\'");
      el.innerHTML = `
        <div class="cart-item-inner">
          <div class="cart-item-emoji">${item.emoji}</div>
          <div class="cart-item-details">
            <div class="name">${item.name}</div>
            <div class="unit-price">$${parseInt(item.price).toLocaleString("es-CO")} c/u</div>
          </div>
          <div class="cart-item-right">
            <button class="remove-btn" onclick="removeFromCart('${safeItemId}','${safeItemName}')">🗑</button>
            <div class="cart-controls">
              <button onclick="changeQty('${safeItemId}','${safeItemName}',-1)">−</button>
              <span>${item.quantity}</span>
              <button onclick="changeQty('${safeItemId}','${safeItemName}',1)">+</button>
            </div>
            <div class="cart-item-subtotal">$${parseInt(t).toLocaleString("es-CO")}</div>
          </div>
        </div>
        <div class="swipe-delete-bg">🗑 Eliminar</div>`;
      initSwipeDelete(el, item.id, item.name);
      cartItemsContainer.appendChild(el);
    });
    // Swipe hint (mobile)
    const hint = document.createElement("div");
    hint.className = "swipe-hint";
    hint.textContent = "← Desliza para eliminar";
    cartItemsContainer.appendChild(hint);
  }
  totalDisplay.textContent = "$" + total.toLocaleString("es-CO");
  const count = cart.reduce((s, i) => s + i.quantity, 0);
  if (cartCountEl) cartCountEl.textContent = count;
  // Update FAB
  const cartLabel = document.getElementById("cart-label");
  const cartTotalFab = document.getElementById("cart-total-fab");
  const cartSubtitle = document.getElementById("cart-subtitle");
  const eta = estimateETA();
  if (cartLabel) cartLabel.textContent = count > 0 ? `Pedir · ${eta}` : "Ver carrito";
  if (cartTotalFab) cartTotalFab.textContent = count > 0 ? "  $" + total.toLocaleString("es-CO") : "";
  if (cartSubtitle) cartSubtitle.textContent = count + (count === 1 ? " producto" : " productos");
  // Show/hide FAB
  if (cartButton) cartButton.classList.toggle("hidden", count === 0);
  // Persist
  saveCartToStorage();
}

function initSwipeDelete(el, id, name) {
  let startX = 0, curX = 0, swiping = false;
  const inner = el.querySelector(".cart-item-inner");
  const bg    = el.querySelector(".swipe-delete-bg");
  if (!inner) return;
  const onStart = e => {
    startX = (e.touches ? e.touches[0].clientX : e.clientX);
    swiping = true; curX = 0;
    inner.style.transition = "none";
  };
  const onMove = e => {
    if (!swiping) return;
    curX = (e.touches ? e.touches[0].clientX : e.clientX) - startX;
    if (curX > 0) curX = 0;
    const pct = Math.min(Math.abs(curX) / 80, 1);
    inner.style.transform = `translateX(${curX}px)`;
    if (bg) bg.style.opacity = pct;
  };
  const onEnd = () => {
    if (!swiping) return; swiping = false;
    inner.style.transition = "transform .25s ease";
    if (curX < -70) {
      inner.style.transform = "translateX(-100%)";
      el.style.transition = "opacity .2s,max-height .3s";
      el.style.opacity = "0"; el.style.maxHeight = "0";
      el.style.overflow = "hidden"; el.style.padding = "0";
      setTimeout(() => removeFromCart(id, name, true), 280);
      showNotification("Producto eliminado");
    } else {
      inner.style.transform = "translateX(0)";
      if (bg) bg.style.opacity = "0";
    }
    curX = 0;
  };
  inner.addEventListener("touchstart", onStart, { passive: true });
  inner.addEventListener("touchmove",  onMove,  { passive: true });
  inner.addEventListener("touchend",   onEnd);
  inner.addEventListener("mousedown",  onStart);
  window.addEventListener("mousemove", onMove);
  window.addEventListener("mouseup",   onEnd);
}

function changeQty(id, name, delta) {
  const item = cart.find(i => i.id === String(id) && i.name === name);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) removeFromCart(id, name, true);
  else updateCart();
}

function removeFromCart(id, name, silent = false) {
  cart = cart.filter(i => !(i.id === String(id) && i.name === name));
  updateCart();
  if (!silent) showNotification("Producto eliminado");
}

function enviarPedido() {
  const nombre     = document.getElementById("cliente-nombre").value.trim();
  const celular    = document.getElementById("cliente-celular").value.trim();
  const direccion  = document.getElementById("cliente-direccion").value.trim();
  const notas      = document.getElementById("cliente-notas").value.trim();
  const entrega    = document.getElementById("entrega").value;
  const metodoPago = document.getElementById("metodo-pago").value;
  if (!nombre) { showNotification("Por favor ingresa tu nombre", "error"); return; }
  if (!celular) { showNotification("Por favor ingresa tu celular", "error"); return; }
  if (entrega === "Domicilio" && !direccion) { showNotification("Por favor ingresa tu dirección", "error"); return; }

  let total = 0;
  let msg = `🍽️ *PEDIDO — EL CUÑAO*\n`;
  msg += `━━━━━━━━━━━━━━━━━━━━\n\n`;
  const grouped = {};
  cart.forEach(item => {
    const prod = allProducts.find(p => String(p.id) === String(item.id));
    const cat  = prod ? getCatName(prod.categoria_id) : "Otros";
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(item);
  });
  let itemNum = 1;
  Object.entries(grouped).forEach(([cat, items]) => {
    msg += `📌 *${cat}*\n`;
    items.forEach(item => {
      const t = item.price * item.quantity;
      total += t;
      msg += `  ${itemNum}. ${item.name}\n     x${item.quantity} · $${parseInt(t).toLocaleString("es-CO")}\n`;
      itemNum++;
    });
    msg += `\n`;
  });
  msg += `━━━━━━━━━━━━━━━━━━━━\n`;
  msg += `💰 *TOTAL: $${parseInt(total).toLocaleString("es-CO")}*\n`;
  if (entrega === "Domicilio") msg += `🛵 _(domicilio se cobra aparte)_\n`;
  msg += `━━━━━━━━━━━━━━━━━━━━\n\n`;
  msg += `🧍 *Nombre:* ${nombre}\n`;
  msg += `📱 *Celular:* ${celular}\n`;
  if (entrega === "Domicilio") msg += `📍 *Dirección:* ${direccion}\n`;
  if (notas) msg += `📝 *Notas:* ${notas}\n`;
  msg += `📦 *Entrega:* ${entrega}\n`;
  msg += `💳 *Pago:* ${metodoPago}\n\n`;
  msg += `📎 _Adjunta el comprobante de pago._`;

  showOrderConfirmation(total, nombre, entrega, msg);
}

// ── CORRECCIÓN AQUÍ ─────────────────────────────────────
function showOrderConfirmation(total, nombre, entrega, msg) {
  window.currentPendingMsg = msg;
  window.currentOrderTotal = total;

  document.getElementById("order-confirm")?.remove();
  const itemsList = cart.map(i =>
    `<div class="conf-item">
      <div class="conf-item-left">
        <span class="conf-item-emoji">${i.emoji}</span>
        <div>
          <div class="conf-item-name">${i.name}</div>
          <div class="conf-item-qty">x${i.quantity}</div>
        </div>
      </div>
      <span class="conf-item-price">$${parseInt(i.price * i.quantity).toLocaleString("es-CO")}</span>
    </div>`
  ).join("");

  const entregaIcon = entrega === "Domicilio" ? "🛵" : entrega === "Recoger en el local" ? "🏠" : "🍽️";

  const div = document.createElement("div");
  div.id = "order-confirm";
  div.innerHTML = `
    <div class="conf-box">
      <div class="conf-handle"></div>
      <div class="conf-header">
        <span>Confirma tu pedido</span>
        <button onclick="document.getElementById('order-confirm').remove()">✕</button>
      </div>

      <div class="conf-meta-row">
        <div class="conf-meta-chip">${entregaIcon} ${entrega}</div>
        <div class="conf-meta-chip">🧍 ${nombre}</div>
      </div>

      <div class="conf-items">${itemsList}</div>

      <div class="conf-divider"></div>

      <div class="conf-subtotal-row">
        <span>Subtotal</span>
        <span>$${parseInt(total).toLocaleString("es-CO")}</span>
      </div>

      <div class="conf-propina">
        <div class="conf-propina-label">¿Dejar propina? <span class="conf-propina-opt">(opcional)</span></div>
        <div class="conf-propina-btns">
          <button class="propina-btn" data-val="0" onclick="selectPropina(this, 0)">Sin propina</button>
          <button class="propina-btn" data-val="2000" onclick="selectPropina(this, 2000)">$2.000</button>
          <button class="propina-btn" data-val="3000" onclick="selectPropina(this, 3000)">$3.000</button>
          <button class="propina-btn" data-val="5000" onclick="selectPropina(this, 5000)">$5.000</button>
        </div>
      </div>

      <div class="conf-total-row">
        <span>TOTAL</span>
        <span id="conf-total-val" class="conf-total-amount">$${parseInt(total).toLocaleString("es-CO")}</span>
      </div>

      ${entrega === "Domicilio" ? `<div class="conf-delivery-note">🛵 Domicilio se cobra aparte según tu ubicación</div>` : ""}

      <div class="conf-actions">
        <button class="btn-enviar" onclick="confirmAndSend()">💬 Enviar por WhatsApp</button>
        <button class="btn-cancelar" onclick="document.getElementById('order-confirm').remove()">Volver y editar</button>
      </div>
    </div>`;
  document.body.appendChild(div);
}

function selectPropina(btn, val) {
  document.querySelectorAll(".propina-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  window.currentPropina = val;
  const base = window.currentOrderTotal || 0;
  const total = base + val;
  const el = document.getElementById("conf-total-val");
  if (el) el.textContent = "$" + parseInt(total).toLocaleString("es-CO");
}

function confirmAndSend() {
  let msg = window.currentPendingMsg;
  if (!msg) return;

  // Add propina if selected
  const propina = window.currentPropina || 0;
  if (propina > 0) {
    msg = msg.replace("📎 _Adjunta el comprobante de pago._",
      `💝 *Propina:* $${parseInt(propina).toLocaleString("es-CO")}\n📎 _Adjunta el comprobante de pago._`);
  }

  saveOrderHistory();
  document.getElementById("order-confirm")?.remove();
  document.getElementById("pedido-modal").style.display = "none";
  lanzarConfeti(["🎉", "⚽", "🎊", "🏆"], 22);
  cart = [];
  updateCart();
  clearCartStorage();
  
  window.currentPendingMsg = null;
  window.currentPropina = 0;
  window.currentOrderTotal = 0;
  
  setTimeout(() => {
    window.location.href = `https://wa.me/573204206795?text=${encodeURIComponent(msg)}`;
  }, 700);
}

// ── SEARCH ───────────────────────────────────────────────
function initSearch() {
  const si = document.getElementById("search-input");
  const sc = document.getElementById("search-clear");
  if (!si) return;
  si.addEventListener("input", e => {
    searchQuery = e.target.value.trim();
    sc.style.display = searchQuery ? "block" : "none";
    if (searchQuery) {
      document.querySelectorAll(".category-btn").forEach(b => b.classList.remove("active"));
      const allBtn = categoriesContainer.querySelector('[data-id="0"]');
      if (allBtn) allBtn.classList.add("active");
      activeCatId = 0;
    }
    renderAll();
  });
  sc.addEventListener("click", () => {
    si.value = ""; searchQuery = ""; sc.style.display = "none";
    renderAll();
  });
}

// ── DELIVERY NOTICE ──────────────────────────────────────
function toggleDeliveryNotice() {
  const entrega = document.getElementById("entrega");
  const aviso   = document.getElementById("aviso-domicilio");
  const dirGrp  = document.getElementById("direccion-grupo");
  if (!entrega) return;
  const isDom = entrega.value === "Domicilio";
  if (aviso) aviso.classList.toggle("visible", isDom);
  if (dirGrp) dirGrp.style.display = isDom ? "flex" : "none";
}

// ── NOTIFICATIONS ─────────────────────────────────────────
// ── TUTORIAL PASO A PASO ─────────────────────────────────
const TUTORIAL_STEPS = [
  {
    icono: "⚽",
    titulo: "¡Bienvenido a El Cuñao!",
    texto: "Todo el menú en tu celular. Salchipapas, perros, hamburguesas, pizzas y asados — pídelo en segundos por WhatsApp. Te enseñamos cómo en 8 pasos rápidos.",
    tag: "Inicio"
  },
  {
    icono: "⚽",
    titulo: "Navega por categorías",
    texto: "Los balones de colores son las categorías del menú. Toca uno para filtrar: Salchipapas, Perros, Hamburguesas, Pizzas, Asados, Bebidas... Solo el primero (✨) muestra todo.",
    tag: "Explorar"
  },
  {
    icono: "🔍",
    titulo: "Busca lo que quieras",
    texto: "¿Sabes qué quieres? Escríbelo en la barra de búsqueda y aparecen solo los productos que coincidan. Funciona por nombre o descripción.",
    tag: "Buscar"
  },
  {
    icono: "➕",
    titulo: "Agrega al carrito",
    texto: "Toca el botón dorado \"+\" de cualquier producto. Antes de confirmarlo puedes escribir una nota especial — sin cebolla, más picante, todo bien tostado — lo que necesites.",
    tag: "Carrito"
  },
  {
    icono: "🛒",
    titulo: "Tu pedido siempre visible",
    texto: "El botón dorado flotante en la parte de abajo muestra cuántos productos llevas y el total en tiempo real. Tócalo para abrir el carrito, ajustar cantidades o eliminar algo deslizando hacia la izquierda.",
    tag: "Carrito"
  },
  {
    icono: "🛵",
    titulo: "Elige cómo recibirlo",
    texto: "Tienes tres opciones: Domicilio (el costo varía según tu dirección y te lo confirma el repartidor), Recoger en el local o Comer aquí. Toca \"Pedir por WhatsApp\" para elegir.",
    tag: "Entrega"
  },
  {
    icono: "💬",
    titulo: "Envía el pedido por WhatsApp",
    texto: "Completa tu nombre, celular, dirección (si es domicilio) y método de pago — transferencia o efectivo. Al confirmar, WhatsApp se abre con todo el pedido listo, solo dale enviar.",
    tag: "WhatsApp"
  },
  {
    icono: "⚙️",
    titulo: "Personaliza a tu gusto",
    texto: "El botón ⚙️ en el encabezado abre opciones: cambia entre modo oscuro y claro, o entre vista de cuadrícula y lista. Puedes ver este tutorial otra vez desde ahí cuando quieras.",
    tag: "Ajustes"
  }
];

function buildTutorialModal() {
  const modal = document.createElement("div");
  modal.id = "tutorial-modal";
  modal.innerHTML = `
    <div class="tutorial-box">
      <div class="tutorial-progress-bar"><div class="tutorial-progress-fill" id="tutorial-fill"></div></div>
      <button class="tutorial-skip" id="tutorial-skip" aria-label="Cerrar">✕</button>
      <div class="tutorial-step-tag" id="tutorial-tag"></div>
      <div class="tutorial-icon" id="tutorial-icon"></div>
      <h3 class="tutorial-title" id="tutorial-title"></h3>
      <p class="tutorial-text" id="tutorial-text"></p>
      <div class="tutorial-dots" id="tutorial-dots"></div>
      <div class="tutorial-actions">
        <button class="tutorial-btn tutorial-btn-ghost" id="tutorial-prev">← Atrás</button>
        <button class="tutorial-btn tutorial-btn-gold" id="tutorial-next">Siguiente →</button>
      </div>
    </div>`;
  document.body.appendChild(modal);

  let step = 0;
  const dotsEl  = modal.querySelector("#tutorial-dots");
  const iconEl  = modal.querySelector("#tutorial-icon");
  const titleEl = modal.querySelector("#tutorial-title");
  const textEl  = modal.querySelector("#tutorial-text");
  const tagEl   = modal.querySelector("#tutorial-tag");
  const fillEl  = modal.querySelector("#tutorial-fill");
  const prevBtn = modal.querySelector("#tutorial-prev");
  const nextBtn = modal.querySelector("#tutorial-next");

  TUTORIAL_STEPS.forEach((_, i) => {
    const dot = document.createElement("span");
    dot.className = "tutorial-dot";
    dotsEl.appendChild(dot);
  });

  function render() {
    const s = TUTORIAL_STEPS[step];
    const pct = ((step + 1) / TUTORIAL_STEPS.length * 100).toFixed(0);
    // animación de salida/entrada
    [iconEl, titleEl, textEl].forEach(el => { el.style.opacity = "0"; el.style.transform = "translateY(8px)"; });
    setTimeout(() => {
      iconEl.textContent  = s.icono;
      titleEl.textContent = s.titulo;
      textEl.textContent  = s.texto;
      tagEl.textContent   = s.tag;
      fillEl.style.width  = pct + "%";
      [iconEl, titleEl, textEl].forEach(el => { el.style.opacity = "1"; el.style.transform = "translateY(0)"; });
    }, 120);
    [...dotsEl.children].forEach((d, i) => d.classList.toggle("active", i === step));
    prevBtn.style.visibility = step === 0 ? "hidden" : "visible";

    const isLast = step === TUTORIAL_STEPS.length - 1;
    nextBtn.textContent = isLast ? "¡Listo! 🎉" : "Siguiente →";

    // En el último paso muestra los botones de preferencia
    let endBtns = modal.querySelector(".tutorial-end-btns");
    if (isLast && !endBtns) {
      endBtns = document.createElement("div");
      endBtns.className = "tutorial-end-btns";
      endBtns.innerHTML = `
        <button class="tutorial-end-btn tutorial-end-show" id="tutorial-show-again">
          🔁 Mostrar la próxima vez
        </button>
        <button class="tutorial-end-btn tutorial-end-hide" id="tutorial-no-show">
          ✓ No volver a mostrar
        </button>`;
      modal.querySelector(".tutorial-actions").insertAdjacentElement("beforebegin", endBtns);

      modal.querySelector("#tutorial-show-again").addEventListener("click", () => {
        localStorage.removeItem("ec_tutorial_seen"); // se borra → aparecerá la próxima vez
        close();
        showNotification("¡Listo! El tutorial aparecerá la próxima vez 🔁", "success");
      });
      modal.querySelector("#tutorial-no-show").addEventListener("click", () => {
        localStorage.setItem("ec_tutorial_seen", "1"); // se guarda → no vuelve a aparecer
        close();
        showNotification("Tutorial desactivado. Puedes verlo desde ⚙️", "success");
      });
    } else if (!isLast && endBtns) {
      endBtns.remove();
    }
  }

  function close() {
    modal.classList.remove("show");
    setTimeout(() => modal.remove(), 250);
  }

  nextBtn.addEventListener("click", () => {
    if (step === TUTORIAL_STEPS.length - 1) { close(); return; }
    step++; render();
  });
  prevBtn.addEventListener("click", () => {
    if (step === 0) return;
    step--; render();
  });
  modal.querySelector("#tutorial-skip").addEventListener("click", close);
  modal.addEventListener("click", e => { if (e.target === modal) close(); });

  render();
  requestAnimationFrame(() => modal.classList.add("show"));
}

function openTutorial() {
  if (document.getElementById("tutorial-modal")) return;
  buildTutorialModal();
}

function initTutorial() {
  if (!localStorage.getItem("ec_tutorial_seen")) {
    localStorage.setItem("ec_tutorial_seen", "1");
    setTimeout(openTutorial, 900); // deja que cargue el menú primero
  }
}

// ── SORTEO MUNDIAL — YA FINALIZÓ ─────────────────────────
// Para reactivar en una próxima edición, cambia SORTEO_ACTIVO a true
// y edita SORTEO_CONFIG con los nuevos premios.
const SORTEO_ACTIVO = false;

const SORTEO_CONFIG = {
  titulo: "Sorteo Mundial",
  subtitulo: "¡Gracias a todos los que participaron!",
  ganador: null, // puedes poner el nombre aquí si quieres mostrarlo: "Juan Pérez"
  premios: [
    { rival: "Partido 1",  premio: "Rompecabezas",          emoji: "🧩", estado: "entregado" },
    { rival: "Partido 2",  premio: "Gorra oficial",         emoji: "🧢", estado: "entregado" },
    { rival: "Vs. Portugal", premio: "Balón oficial del Mundial", emoji: "⚽", estado: "entregado" }
  ],
  reglas: [
    { minimo: 30000,  oportunidades: 1 },
    { minimo: 50000,  oportunidades: 2 },
    { minimo: 100000, oportunidades: 3 }
  ]
};

function scrollToSorteo() {
  document.getElementById("sorteo-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderSorteo() {
  const banner  = document.getElementById("sorteo-banner");
  const section = document.getElementById("sorteo-section");
  if (!banner || !section) return;

  if (!SORTEO_ACTIVO) {
    // ── Sorteo terminado: banner "Ya finalizó" + sección conmemorativa ──
    banner.style.display = "";
    section.style.display = "";

    banner.innerHTML = `
      <span class="sorteo-banner-emoji">🏆</span>
      <span class="sorteo-banner-text">
        <strong>Sorteo Mundial finalizado</strong> — ¡Gracias a todos los participantes!
      </span>
      <span class="sorteo-banner-cta">Ver resultados →</span>
    `;
    banner.style.background = "linear-gradient(90deg, rgba(100,100,100,0.10), rgba(100,100,100,0.04))";
    banner.style.borderBottom = "1px solid rgba(255,255,255,0.08)";

    const timelineHTML = SORTEO_CONFIG.premios.map(p => `
      <div class="sorteo-step sorteo-step-entregado">
        <div class="sorteo-step-emoji">${p.emoji}</div>
        <div class="sorteo-step-info">
          <span class="sorteo-step-rival">${p.rival}</span>
          <span class="sorteo-step-premio">${p.premio}</span>
        </div>
        <span class="sorteo-step-tag">✓ Entregado</span>
      </div>
    `).join("");

    section.innerHTML = `
      <div class="sorteo-card sorteo-card-ended">
        <div class="sorteo-card-header">
          <span class="sorteo-card-tag sorteo-tag-ended">✅ Edición cerrada</span>
          <h2 class="sorteo-card-title">${SORTEO_CONFIG.titulo}</h2>
          <p class="sorteo-card-sub">${SORTEO_CONFIG.subtitulo}</p>
          ${SORTEO_CONFIG.ganador ? `<p class="sorteo-ganador-chip">🏆 Ganador: <strong>${SORTEO_CONFIG.ganador}</strong></p>` : ""}
        </div>
        <div class="sorteo-timeline">${timelineHTML}</div>
        <p class="sorteo-ended-note">
          Estén atentos a los próximos eventos y promociones en El Cuñao 🇨🇴
        </p>
      </div>
    `;
    return;
  }

  // ── Sorteo activo ── (código para cuando se reactive)
  section.innerHTML = `<div class="sorteo-card"><p style="color:var(--muted);text-align:center;padding:20px">Próximamente...</p></div>`;
}

function showNotification(msg, type = "success", sub = "") {
  document.querySelectorAll(".notification").forEach(n => n.remove());
  const n = document.createElement("div");
  n.className = `notification ${type}`;
  n.innerHTML = `
    <span class="notification-icon"></span>
    <div class="notification-text">
      <span class="notification-title">${msg}</span>
      ${sub ? `<span class="notification-sub">${sub}</span>` : ""}
    </div>`;
  document.body.appendChild(n);
  setTimeout(() => { n.classList.add("fade-out"); setTimeout(() => n.remove(), 350); }, 2800);
}

// ── DRAG SCROLL ──────────────────────────────────────────
function initDragScroll() {
  const wrapper = document.getElementById("categories-wrapper");
  if (!wrapper) return;
  let isDown = false, startX, scrollLeft;
  wrapper.addEventListener("mousedown", e => { isDown = true; startX = e.pageX - wrapper.offsetLeft; scrollLeft = wrapper.scrollLeft; });
  wrapper.addEventListener("mouseleave", () => { isDown = false; });
  wrapper.addEventListener("mouseup",    () => { isDown = false; });
  wrapper.addEventListener("mousemove",  e => {
    if (!isDown) return;
    e.preventDefault();
    wrapper.scrollLeft = scrollLeft - (e.pageX - wrapper.offsetLeft - startX);
  });
}

// ── DEEP LINK ────────────────────────────────────────────
function applyDeepLink() {
  const params = new URLSearchParams(window.location.search);
  const catId  = parseInt(params.get("cat") || "0");
  if (catId > 0) {
    activeCatId = catId;
    setTimeout(() => {
      const btn = categoriesContainer.querySelector(`[data-id="${catId}"]`);
      if (btn) {
        document.querySelectorAll(".category-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        btn.scrollIntoView({ behavior: "smooth", inline: "center" });
      }
      renderAll();
    }, 100);
  }
}

// ── ADMIN PANEL ──────────────────────────────────────────
function checkAdmin() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("admin") !== "1") return;
  renderAdminPanel();
}

function renderAdminPanel() {
  const visits    = getVisits();
  const pop       = getPopularity();
  const demand    = getHighDemand();
  const today     = new Date().toISOString().slice(0, 10);
  const todayV    = visits[today] || 0;
  const totalV    = visits._total || 0;
  const manualClose = localStorage.getItem("ec_manual_close") === "1";

  const topProds = Object.entries(pop)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([id, count]) => {
      const p = allProducts.find(pr => String(pr.id) === id);
      return p ? `<div class="adm-row"><span>${p.nombre}</span><span class="adm-val">${count} veces</span></div>` : "";
    }).join("");

  const history = getOrderHistory();
  const historyHTML = history.length
    ? history.map((o, i) => `
        <div class="adm-order">
          <div class="adm-order-header">
            <span>#${i + 1} — ${o.date}</span>
            <span class="adm-val">$${parseInt(o.total).toLocaleString("es-CO")}</span>
          </div>
          <div class="adm-order-items">${o.items.map(it => `${it.emoji} ${it.name} x${it.quantity}`).join(" · ")}</div>
          <button class="adm-btn adm-btn-sm" onclick="repeatOrder(${i})">Repetir este pedido</button>
        </div>`).join("")
    : `<div class="adm-empty">Sin pedidos recientes</div>`;

  const panel = document.createElement("div");
  panel.id = "admin-panel";
  panel.innerHTML = `
    <div class="adm-box">
      <div class="adm-header">
        <span>⚙️ Panel Admin</span>
        <button onclick="document.getElementById('admin-panel').remove()">✕</button>
      </div>

      <div class="adm-section">
        <div class="adm-title">📊 Visitas</div>
        <div class="adm-row"><span>Hoy</span><span class="adm-val">${todayV}</span></div>
        <div class="adm-row"><span>Total histórico</span><span class="adm-val">${totalV}</span></div>
      </div>

      <div class="adm-section">
        <div class="adm-title">🔴 Cierre manual</div>
        <div class="adm-row">
          <span>Cerrar local ahora</span>
          <label class="adm-toggle">
            <input type="checkbox" ${manualClose ? "checked" : ""} onchange="toggleManualClose(this.checked)">
            <span class="adm-slider"></span>
          </label>
        </div>
      </div>

      <div class="adm-section">
        <div class="adm-title">🔥 Más pedidos</div>
        ${topProds || "<div class='adm-empty'>Aún sin datos</div>"}
      </div>

      <div class="adm-section">
        <div class="adm-title">🕐 Últimos pedidos</div>
        ${historyHTML}
      </div>

      <div class="adm-section">
        <div class="adm-title">⏱ Mensaje de alta demanda</div>
        <div class="adm-row">
          <span>Activo</span>
          <label class="adm-toggle">
            <input type="checkbox" id="demand-toggle" ${demand.active ? "checked" : ""} onchange="toggleDemand(this.checked)">
            <span class="adm-slider"></span>
          </label>
        </div>
        <input type="text" id="demand-msg" class="adm-input"
          value="${demand.message || "Alta demanda ahora — pedidos en ~50 min"}"
          placeholder="Mensaje de espera...">
        <button class="adm-btn" onclick="saveDemandMsg()">Guardar mensaje</button>
      </div>

      <div class="adm-section">
        <button class="adm-btn adm-btn-danger" onclick="resetStats()">🗑 Resetear estadísticas</button>
      </div>
    </div>`;
  document.body.appendChild(panel);
}

function toggleManualClose(active) {
  localStorage.setItem("ec_manual_close", active ? "1" : "0");
  renderBadge();
  showNotification(active ? "Local cerrado manualmente" : "Local abierto", active ? "error" : "success");
}

function repeatOrder(index) {
  const history = getOrderHistory();
  const order   = history[index];
  if (!order) return;
  order.items.forEach(item => {
    const existing = cart.find(i => i.id === String(item.id) && i.name === item.name);
    if (existing) existing.quantity += item.quantity;
    else cart.push({ ...item, id: String(item.id) });
  });
  updateCart();
  document.getElementById("admin-panel")?.remove();
  cartModal.classList.add("show");
  showNotification("Pedido cargado al carrito ✓", "success");
}

function toggleDemand(active) {
  const d = getHighDemand();
  d.active = active;
  try { localStorage.setItem("ec_demand", JSON.stringify(d)); } catch {}
  renderDemandBanner();
}

function saveDemandMsg() {
  const msg = document.getElementById("demand-msg")?.value.trim();
  const d = getHighDemand();
  d.message = msg;
  try { localStorage.setItem("ec_demand", JSON.stringify(d)); } catch {}
  renderDemandBanner();
  showNotification("Mensaje guardado ✓", "success");
}

function resetStats() {
  if (!confirm("¿Resetear todas las estadísticas?")) return;
  localStorage.removeItem("ec_visits");
  localStorage.removeItem("ec_popularity");
  document.getElementById("admin-panel")?.remove();
  renderAdminPanel();
  showNotification("Estadísticas reseteadas", "success");
}

// ── EXTRA STYLES ─────────────────────────────────────────
function injectStyles() {
  const s = document.createElement("style");
  s.textContent = `
    .badge-open { transition: background 0.3s, color 0.3s, border-color 0.3s; }

    [data-theme="light"] {
      --bg: #f5f0e8; --bg2: #fffdf8; --bg3: #f0e8d8; --bg4: #e8dcc8;
      --text: #2a1f10; --muted: #7a6040; --faint: #c0a880; --cream: #1a1008;
      --border: rgba(160,110,40,0.2); --border-strong: rgba(160,110,40,0.4);
    }
    [data-theme="light"] .menu-item { background: #fff; }
    [data-theme="light"] #cart      { background: #fff; }
    [data-theme="light"] .pedido-modal-content { background: #fff; }
    [data-theme="light"] header     { background: rgba(245,240,232,0.95); }
    [data-theme="light"] #search-cat-wrapper { background: #fffdf8; }

    #theme-toggle {
      position: fixed; bottom: 90px; left: 20px;
      background: var(--bg2); border: 1px solid var(--border);
      border-radius: 100px; padding: 10px 14px;
      cursor: pointer; display: flex; align-items: center; gap: 8px;
      z-index: 97; box-shadow: 0 4px 16px rgba(0,0,0,0.3);
    }
    .theme-icon  { font-size: 16px; }
    .theme-label { font-size: 12px; font-weight: 500; color: var(--muted); }
    @media (max-width: 400px) { .theme-label { display: none; } }

    .item-top-row { display: flex; align-items: center; gap: 6px; }
    .share-btn { margin-left: auto; background: transparent; border: none; cursor: pointer; opacity: 0.4; }
    .item-badge { font-size: 10px; font-weight: 600; padding: 2px 7px; border-radius: 100px; }
    .badge-new { background: rgba(76,175,120,0.15); color: #4caf78; }
    .badge-featured { background: rgba(212,169,66,0.15); color: var(--gold); }

    #note-modal, #order-confirm {
      position: fixed; inset: 0; background: rgba(0,0,0,0.7);
      display: flex; align-items: center; justify-content: center;
      z-index: 650; padding: 16px;
    }
    .note-modal-box, .conf-box {
      background: var(--bg2); border: 1px solid var(--border);
      border-radius: var(--radius-lg); padding: 22px;
      width: 100%; max-width: 420px; display: flex; flex-direction: column; gap: 12px;
    }
    .conf-item { display: flex; justify-content: space-between; border-bottom: 1px solid var(--faint); padding: 6px 0; font-size: 13px; }
    .conf-total { display: flex; justify-content: space-between; font-size: 18px; color: var(--gold); font-weight: 700; }
    .adm-order { background: var(--bg3); padding: 10px; margin-bottom: 8px; border-radius: 4px; }
    
    @keyframes cartBounce {
      0%, 100% { transform: translateX(-50%) scale(1); }
      50% { transform: translateX(-50%) scale(1.1); }
    }
    .cart-bounce { animation: cartBounce 0.4s ease; }
    .badge-abierto { color: #4caf78; background: rgba(76,175,120,0.1); padding: 4px 8px; border-radius: 10px; }
    .badge-cerrado { color: #e07070; background: rgba(176,64,64,0.1); padding: 4px 8px; border-radius: 10px; }
  `;
  document.head.appendChild(s);
}

function clearCart() {
  if (!confirm("¿Vaciar el carrito?")) return;
  cart = [];
  updateCart();
  clearCartStorage();
  showNotification("Carrito vaciado", "success");
}

// ── INIT ─────────────────────────────────────────────────
cartButton.addEventListener("click", () => cartModal.classList.toggle("show"));
closeCartButton.addEventListener("click", () => cartModal.classList.remove("show"));
cartModal.addEventListener("click", e => { if (e.target === cartModal) cartModal.classList.remove("show"); });

window.addEventListener("DOMContentLoaded", () => {
  trackVisit();
  injectStyles();
  renderSorteo();
  initThemeToggle();
  initViewToggle();
  initTutorial();
  loadCategories();
  const restoredCount = cart.reduce((s, i) => s + i.quantity, 0);
  updateCart();
  if (restoredCount > 0) {
    setTimeout(() => {
      showNotification(
        `Tienes ${restoredCount} producto${restoredCount !== 1 ? "s" : ""} en tu carrito`,
        "success",
        "Tu pedido anterior fue guardado 🛒"
      );
    }, 800);
  }
  initSearch();
  initDragScroll();
  initSchedulePopup();
  applyDeepLink();
  checkAdmin();
  const entregaEl = document.getElementById("entrega");
  if (entregaEl) {
    entregaEl.addEventListener("change", toggleDeliveryNotice);
    toggleDeliveryNotice();
  }
});