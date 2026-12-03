const theMenu             = document.getElementById("menu");
const categoriesContainer = document.getElementById("categories");

let allProducts = [];
let allCats     = [];
let activeCatId = 0;
let searchQuery = "";
let viewMode = localStorage.getItem("ec_view") || "grid"; // "grid" | "list"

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
function readCatalogResponse(response) {
  if (!response.ok) throw new Error("No se pudo cargar el cat\u00e1logo");
  return response.json();
}

function loadCategories() {
  Promise.all([
    fetch("data/categorias.json").then(readCatalogResponse),
    fetch("data/productos.json").then(readCatalogResponse)
  ]).then(([cats, products]) => {
    allCats     = cats;
    allProducts = products.filter(product => product.disponible !== false);
    applyDeepLink();
    applyDeepLink();
    buildCategories();
    centerActiveCategory();
    renderAll();
    centerActiveCategory();
    renderBadge();
    renderDemandBanner();
    setInterval(renderBadge, 60000);
  }).catch(error => {
    console.error(error);
    showNotification("No se pudo cargar el cat\u00e1logo.", "error");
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

function updateCategoryButtons() {
  categoriesContainer.querySelectorAll(".category-btn").forEach(button => {
    const selected = Number(button.dataset.id) === activeCatId;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  document.getElementById("show-all-menu").hidden = activeCatId === 0;
}

function selectCategory(categoryId) {
  activeCatId = categoryId;
  updateCategoryButtons();
  const url = new URL(window.location.href);
  if (categoryId > 0) url.searchParams.set("cat", categoryId);
  else url.searchParams.delete("cat");
  history.replaceState(null, "", url);
}

function buildCategories() {
  const counts = {};
  allProducts.forEach(p => { counts[p.categoria_id] = (counts[p.categoria_id] || 0) + 1; });

  allCats.forEach(cat => {
    const btn = document.createElement("button");
    btn.className  = "category-btn";
    btn.dataset.id = cat.id;
    const color  = catColors[cat.nombre.trim()] || "#888";
    const light  = color + "cc";
    btn.innerHTML  = `
      <span class="cat-ball" style="background:radial-gradient(circle at 32% 28%, ${light}, ${color} 65%)"></span>
      <span class="cat-name">${cat.nombre.trim()}</span>
      <span class="cat-count">${counts[cat.id] || 0}</span>`;
    categoriesContainer.appendChild(btn);
  });
  updateCategoryButtons();
  categoriesContainer.addEventListener("click", e => {
    const btn = e.target.closest(".category-btn");
    if (!btn) return;
    selectCategory(Number(btn.dataset.id));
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
  });
}

// ── RENDER ───────────────────────────────────────────────
function renderAll() {
  theMenu.innerHTML = "";
  let pool = activeCatId > 0
    ? allProducts.filter(p => p.categoria_id === activeCatId)
    : [...allProducts];
  if (searchQuery) pool = smartSearch(searchQuery, pool);

  if (!searchQuery && activeCatId !== 7) {
    const featured = pool.filter(product => product.destacado).slice(0, 2);
    const topProducts = activeCatId === 0
      ? getTopIds(5).map(id => pool.find(product => String(product.id) === id))
        .filter(product => product && !featured.includes(product))
      : [];

    if (featured.length || topProducts.length) {
      theMenu.style.display = "block";
      appendSection("Especialidades de la casa", featured, true, "menu-section-featured");
      appendSection("Lo m\u00e1s pedido", topProducts, true);
      const remaining = pool.filter(product => !featured.includes(product) && !topProducts.includes(product));
      appendSection(activeCatId === 0 ? "Carta completa" : "M\u00e1s opciones", remaining, false);
      setLabel(activeCatId === 0 ? "Todo el men\u00fa" : getCatName(activeCatId), pool.length);
      applyViewMode();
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
        <button type="button" class="add-btn" onclick="addToCart('${tam.id}','🍕 ${pizza.nombre} (${size.label})',${tam.precio},'🍕')">Agregar</button>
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

function appendSection(title, products, isTop, sectionClass = "") {
  if (!products.length) return;
  const wrap = document.createElement("div");
  wrap.className = sectionClass ? "menu-section " + sectionClass : "menu-section";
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
function readFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem("ec_favorites") || "[]");
    return new Set(Array.isArray(saved) ? saved.map(String) : []);
  } catch {
    return new Set();
  }
}

const favorites = readFavorites();

function configureCardMedia(card, product) {
  const id = String(product.id);
  const favoriteButton = card.querySelector(".favorite-btn");

  function renderFavorite(button) {
    const selected = favorites.has(id);
    button.setAttribute("aria-pressed", String(selected));
    button.textContent = selected ? "\u2665" : "\u2661";
  }

  favoriteButton.dataset.product = id;
  favoriteButton.setAttribute("aria-label", "Favorito: " + product.nombre);
  favoriteButton.addEventListener("click", () => {
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    try { localStorage.setItem("ec_favorites", JSON.stringify([...favorites])); } catch {}
    document.querySelectorAll(".favorite-btn").forEach(button => {
      if (button.dataset.product === id) renderFavorite(button);
    });
  });
  renderFavorite(favoriteButton);

  if (!/^[a-z0-9][a-z0-9-]*\.(webp|avif)$/.test(product.imagen || "")) return;
  const emoji = card.querySelector(".card-emoji");
  const photo = document.createElement("img");
  photo.className = "product-photo";
  photo.alt = "";
  photo.loading = "lazy";
  photo.decoding = "async";
  photo.addEventListener("load", () => {
    emoji.style.display = "none";
    photo.classList.add("loaded");
  }, { once: true });
  photo.addEventListener("error", () => photo.remove(), { once: true });
  photo.src = "assets/img/productos/" + product.imagen;
  emoji.after(photo);
}

function buildCard(product, highlight = false) {
  const card    = document.createElement("div");
  const catName = getCatName(product.categoria_id);
  const emoji   = getEmoji(catName);

  // Detecta "⭐ Premium" en el nombre y lo separa en un badge limpio
  let nombreLimpio = product.nombre;
  let isPremium = !!product.premium;
  const premiumMatch = nombreLimpio.match(/\s*⭐?\s*premium\s*$/i);
  if (premiumMatch) {
    isPremium = true;
    nombreLimpio = nombreLimpio.replace(/\s*⭐?\s*premium\s*$/i, "").trim();
  }

  card.className = "menu-item"
    + (highlight ? " menu-item-highlight" : "")
    + (isPremium ? " menu-item-premium" : "");

  let badgeHTML = "";
  if (isPremium)
    badgeHTML = `<span class="item-badge badge-premium">⭐ Premium</span>`;
  else if (product.popular)
    badgeHTML = `<span class="item-badge badge-popular">🔥 POPULAR</span>`;
  else if (product.destacado)
    badgeHTML = `<span class="item-badge badge-house">De la casa</span>`;
  else if (product.nuevo)
    badgeHTML = `<span class="item-badge badge-new">🆕 NUEVO</span>`;

  const sizes = product["tama\u00f1os"];
  const hasSizes = Array.isArray(sizes) && sizes.length > 0;
  const price = hasSizes ? Math.min(...sizes.map(size => size.precio)) : product.precio;
  const description = (product.descripcion || "").replace(/,\s*/g, ", ");

  card.innerHTML = `
    <div class="card-top">
      <span class="card-emoji">${emoji}</span>
      <div class="card-meta">
        <span class="card-category"></span>
        ${badgeHTML}
      </div>
      <button type="button" class="favorite-btn"></button>
    </div>
    <h3>${nombreLimpio}</h3>
    <p>${description}</p>
    <div class="menu-item-footer">
      <div class="price">${hasSizes ? '<span class="price-prefix">Desde</span> ' : ''}<span class="dollar">$</span>${price.toLocaleString("es-CO")}</div>
      <button type="button" class="add-btn">${hasSizes ? "Ver tama\u00f1os" : "Agregar"}</button>
    </div>`;
  card.querySelector(".card-category").textContent = catName;
  const addButton = card.querySelector(".add-btn");
  addButton.toggleAttribute("data-sizes", hasSizes);
  addButton.setAttribute("aria-label", (hasSizes ? "Ver tama\u00f1os de " : "Agregar ") + nombreLimpio);
  addButton.addEventListener("click", () => {
    if (hasSizes) {
      searchQuery = "";
      document.getElementById("search-input").value = "";
      document.getElementById("search-clear").style.display = "none";
      selectCategory(product.categoria_id);
      renderAll();
      document.getElementById("section-header").scrollIntoView({ block: "start" });
    } else {
      openNoteModal(String(product.id), nombreLimpio, price, emoji);
    }
  });
  configureCardMedia(card, product);
  return card;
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

// ── SEARCH ───────────────────────────────────────────────
function initSearch() {
  const si = document.getElementById("search-input");
  const sc = document.getElementById("search-clear");
  if (!si) return;
  const reset = document.createElement("button");
  reset.type = "button";
  reset.id = "show-all-menu";
  reset.textContent = "Ver todo el men\u00fa";
  reset.hidden = true;
  reset.addEventListener("click", () => {
    selectCategory(0);
    renderAll();
    categoriesContainer.querySelector(".category-btn")?.focus({ preventScroll: true });
  });
  document.getElementById("section-header").appendChild(reset);
  si.addEventListener("input", e => {
    searchQuery = e.target.value.trim();
    sc.style.display = searchQuery ? "block" : "none";
    if (searchQuery && activeCatId > 0) selectCategory(0);
    renderAll();
  });
  sc.addEventListener("click", () => {
    si.value = ""; searchQuery = ""; sc.style.display = "none";
    renderAll();
  });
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
  const category = Number(params.get("cat"));
  if (allCats.some(item => item.id === category)) activeCatId = category;
}

function centerActiveCategory() {
  const button = categoriesContainer.querySelector(".category-btn.active");
  if (!button) return;

  const track = document.getElementById("categories-wrapper");
  const buttonBox = button.getBoundingClientRect();
  const trackBox = track.getBoundingClientRect();
  track.scrollLeft += buttonBox.left - trackBox.left + (buttonBox.width - trackBox.width) / 2;
}
