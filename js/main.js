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
let business;
let SCHEDULE_DAYS = [];

async function loadBusiness() {
  const response = await fetch("config/comercio.json");
  if (!response.ok) throw new Error("Configuracion comercial no disponible");
  business = await response.json();
  SCHEDULE_DAYS = business.horarios;
  const payment = document.getElementById("metodo-pago");
  payment.replaceChildren(...business.pagos.map(({ valor, etiqueta }) => new Option(etiqueta, valor)));
  document.getElementById("checkout-button").disabled = false;
  renderBadge();
}

function getBusinessClock(date = new Date()) {
  const format = new Intl.DateTimeFormat("en", {
    timeZone: business.zonaHoraria, weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23"
  });
  const parts = Object.fromEntries(format.formatToParts(date).map(({ type, value }) => [type, value]));
  return {
    index: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(parts.weekday),
    minutes: Number(parts.hour) * 60 + Number(parts.minute)
  };
}

function getOpenStatus(date = new Date()) {
  if (!business) return { isOpen: false, minsLeft: 0, manualClose: true };
  if (localStorage.getItem("ec_manual_close") === "1") {
    return { isOpen: false, minsLeft: 0, manualClose: true };
  }
  if (business.siempreAbierto) return { isOpen: true, minsLeft: 0, manualClose: false };

  const { index, minutes } = getBusinessClock(date);
  const { apertura, cierre } = SCHEDULE_DAYS[index];
  const isOpen = minutes >= apertura && minutes < cierre;
  const nextOpen = SCHEDULE_DAYS[(index + 1) % 7].apertura;
  const minsLeft = isOpen ? cierre - minutes : minutes < apertura ? apertura - minutes : 1440 - minutes + nextOpen;
  const nextDay = minutes < apertura ? index : (index + 1) % 7;
  return { isOpen, minsLeft, manualClose: false, nextOpening: isOpen ? null : SCHEDULE_DAYS[nextDay] };
}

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
  if (business?.siempreAbierto && !manualClose) {
    badge.textContent = "● Abierto";
    badge.className = "badge-abierto";
    badge.title = "Ver horarios";
    badge.style.cursor = "pointer";
    return;
  }
}

function initSchedulePopup() {
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && business) renderBadge();
  });
  document.addEventListener("click", e => {
    const badge = e.target.closest(".badge-abierto, .badge-cerrado, .badge-open");
    if (badge) { showScheduleModal(); return; }
    const modal = document.getElementById("schedule-modal");
    if (modal && !modal.querySelector(".schedule-box").contains(e.target)) modal.remove();
  });
}

function showScheduleModal() {
  document.getElementById("schedule-modal")?.remove();
  if (!business) return;
  const { index: todayIdx } = getBusinessClock();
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

// ── Guía de la carta ──
function tutorialSteps() {
  const christmas = document.documentElement.dataset.season === "navidad";
  return [
    { title: "Consulta el horario", target: ".badge-open, .badge-abierto, .badge-cerrado",
      text: "Toca Abierto o Cerrado junto al nombre del local para ver los horarios de toda la semana." },
    { title: "Explora las categorías", target: "#categories-wrapper",
      text: "Desliza la fila y toca una categoría para filtrar la carta. Usa el botón para quitar el filtro y volver a ver todo." },
    { title: "Encuentra tu antojo", target: "#search-input",
      text: "Escribe un plato o un ingrediente. La búsqueda respeta la categoría activa. Toca la × del buscador para borrar el texto." },
    { title: "Guarda tus favoritos", target: ".favorite-btn", example: "favorite",
      text: "Toca el corazón de un plato para marcarlo en este navegador. Vuelve a tocarlo para quitar la marca." },
    { title: "Elige tamaño y sabor", target: ".pizza-header, .add-btn[data-sizes]", example: "pizza",
      text: "En Pizzas, abre un tamaño para comparar sabores y precios. Toca Agregar junto al sabor que quieras." },
    { title: "Pídelo a tu gusto", target: ".menu-item .add-btn:not([data-sizes])", example: "note",
      text: "Toca Agregar. Si aparece la casilla de personalización, escribe tu indicación y confirma con Agregar al carrito." },
    { title: "Revisa el carrito", target: "#cart-button:not(.hidden)", example: "cart",
      text: "El carrito aparece abajo al agregar un producto. Ajusta las cantidades con − y +. Para quitar un plato, usa la papelera o deslízalo a la izquierda." },
    { title: "Elige cómo recibirlo", example: "delivery",
      text: "En el carrito, toca Pedir por WhatsApp. Elige domicilio, recoger o comer en el local. El domicilio se cobra aparte según la dirección." },
    { title: "Completa los datos", example: "payment",
      text: "Escribe tu nombre y celular. Para domicilio, agrega tu dirección. Elige cómo pagar y adjunta el comprobante en WhatsApp si haces una transferencia." },
    { title: "Revisa antes de enviar", example: "review",
      text: "Revisa el total y la propina opcional. Puedes volver a editar. Al abrir WhatsApp, toca Enviar en el chat para que el local reciba tu pedido." },
    { title: "Ajusta la carta", target: "#fab-menu-toggle",
      text: "En Configuración puedes cambiar entre modo claro y oscuro, elegir lista o cuadrícula y volver a esta guía desde Cómo pedir." },
    christmas ? { title: "Música y nieve", target: ".christmas-audio:not([hidden]), #fab-menu-toggle",
      text: "Usa la nota musical del encabezado para pausar o reproducir la canción. En Configuración puedes ocultar la nieve." }
      : { title: "Retoma tu pedido", target: "#cart-button:not(.hidden)", example: "cart",
        text: "Si sales antes de enviar, la carta guarda el carrito en este navegador. Al volver, revisa las cantidades antes de continuar." }
  ];
}

// Las prácticas usan controles propios y nunca llaman a las acciones del pedido.
function tutorialExample(box, type) {
  box.replaceChildren();
  if (!type) return;
  const label = document.createElement("small");
  label.textContent = "Prueba aquí · Sin cambiar tu pedido";
  box.append(label);
  const row = document.createElement("div");
  box.append(row);
  if (type === "pizza") {
    const pizzas = allProducts.filter(p => p.sabor && p.tamaños?.length);
    const sizes = document.createElement("select");
    const flavors = document.createElement("select");
    sizes.setAttribute("aria-label", "Tamaño de ejemplo");
    flavors.setAttribute("aria-label", "Sabor de ejemplo");
    for (const name of new Set(pizzas.flatMap(p => p.tamaños.map(t => t.label)))) sizes.add(new Option(name));
    sizes.onchange = () => {
      flavors.replaceChildren();
      for (const p of pizzas) {
        if (p.tamaños.some(t => t.label === sizes.value)) flavors.add(new Option(p.nombre));
      }
    };
    sizes.onchange();
    if (sizes.length) row.append(sizes, flavors);
    else box.replaceChildren();
  } else if (type === "cart") {
    row.innerHTML = '<button aria-label="Quitar una unidad">−</button><output aria-live="polite"></output><button aria-label="Sumar una unidad">+</button>';
    let quantity = 1;
    const [less, more] = row.querySelectorAll("button");
    function update() {
      row.querySelector("output").textContent = quantity + (quantity === 1 ? " unidad" : " unidades");
      less.disabled = quantity === 0;
    }
    less.onclick = () => { quantity--; update(); };
    more.onclick = () => { quantity++; update(); };
    update();
  } else if (type === "delivery" || type === "payment") {
    const source = document.getElementById(type === "delivery" ? "entrega" : "metodo-pago");
    const select = document.createElement("select");
    select.setAttribute("aria-label", type === "delivery" ? "Entrega de ejemplo" : "Pago de ejemplo");
    for (const option of source.options) select.add(new Option(option.text, option.value));
    if (select.length) row.append(select);
    else box.replaceChildren();
  } else if (type === "note") {
    row.innerHTML = '<select aria-label="Nota de ejemplo"><option>Sin cebolla</option><option>Sin salsa</option><option>Bien tostado</option></select><button>Agregar</button>';
    const note = row.querySelector("select");
    row.querySelector("button").onclick = () => { label.textContent = "Ejemplo agregado · " + note.value; };
    note.onchange = () => { label.textContent = "Prueba aquí · Sin cambiar tu pedido"; };
  } else if (type === "review") {
    row.innerHTML = '<select aria-label="Propina de ejemplo"><option value="0">Sin propina</option><option value="2000">Propina de $2.000</option><option value="3000">Propina de $3.000</option><option value="5000">Propina de $5.000</option></select><output aria-live="polite"></output>';
    const tip = row.querySelector("select");
    tip.onchange = () => {
      row.querySelector("output").textContent = "Total $" + (12000 + Number(tip.value)).toLocaleString("es-CO");
    };
    tip.onchange();
  } else if (type === "favorite") {
    const button = document.createElement("button");
    button.textContent = "♡ Marcar favorito";
    button.setAttribute("aria-pressed", "false");
    button.onclick = () => {
      const selected = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(selected));
      button.textContent = selected ? "♥ Quitar favorito" : "♡ Marcar favorito";
    };
    row.append(button);
  }
}

function openTutorial() {
  if (document.getElementById("tutorial-modal")) return;
  const dialog = document.createElement("dialog");
  dialog.id = "tutorial-modal";
  dialog.setAttribute("aria-labelledby", "guide-title");
  dialog.innerHTML = `
    <div class="guide-focus" hidden aria-hidden="true"></div>
    <section class="guide-card">
      <button class="guide-close" aria-label="Cerrar guía">×</button>
      <div aria-live="polite" aria-atomic="true">
        <div class="guide-kicker">El Cuñao · Cómo pedir</div>
        <progress hidden></progress>
        <h2 id="guide-title" tabindex="-1">¿Es tu primera vez?</h2>
        <p class="guide-copy">Aprende a pedir paso a paso o entra directamente a la carta.</p>
      </div>
      <div class="guide-home">
        <button class="guide-primary" data-mode="quick">Guía rápida <span>4 pasos →</span></button>
        <button data-mode="all">Todas las funciones <span>12 pasos →</span></button>
        <button class="guide-exit">Ya sé pedir, ver la carta</button>
      </div>
      <div class="guide-example"></div>
      <div class="guide-nav" hidden>
        <button class="guide-prev">← Atrás</button>
        <button class="guide-primary guide-next">Siguiente →</button>
      </div>
      <label class="guide-choice"><input type="checkbox"> No volver a mostrar al entrar</label>
    </section>`;
  const find = selector => dialog.querySelector(selector);
  const card = find(".guide-card");
  const focus = find(".guide-focus");
  const title = find("h2");
  const bar = find("progress");
  const choice = find("input");
  choice.checked = localStorage.getItem("ec_tutorial_seen") === "1";
  const initialY = window.scrollY;
  const previous = document.activeElement.closest("#fab-menu-panel")
    ? document.getElementById("fab-menu-toggle") : document.activeElement;
  const all = tutorialSteps();
  let steps = all;
  let index = -1;
  let target;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  function place() {
    const w = dialog.clientWidth;
    const h = dialog.clientHeight;
    const gap = 18;
    const height = card.offsetHeight;
    const width = card.offsetWidth;
    let top = (h - height) / 2;
    let left = (w - width) / 2;
    focus.hidden = true;
    if (target?.isConnected && target.offsetWidth) {
      const rect = target.getBoundingClientRect();
      const above = rect.top - height - gap;
      const below = rect.bottom + gap;
      if (rect.top >= 0 && rect.bottom <= h && (above >= 10 || below + height <= h - 10)) {
        top = below + height <= h - 10 ? below : above;
        left = Math.max(12, Math.min(w - width - 12, rect.left + (rect.width - width) / 2));
        const x = Math.max(4, rect.left - 5);
        Object.assign(focus.style, {
          top: Math.max(3, rect.top - 5) + "px", left: x + "px",
          width: Math.min(w - x - 4, rect.right + 5 - x) + "px", height: rect.height + 10 + "px"
        });
        focus.hidden = false;
      }
    }
    card.style.top = top + "px";
    card.style.left = left + "px";
  }

  function render() {
    const step = steps[index];
    find(".guide-home").hidden = !!step;
    find(".guide-nav").hidden = bar.hidden = !step;
    find(".guide-kicker").textContent = step
      ? (steps === all ? "Guía completa" : "Guía rápida") + " · Paso " + (index + 1) + " de " + steps.length
      : "El Cuñao · Cómo pedir";
    title.textContent = step?.title || "¿Es tu primera vez?";
    find(".guide-copy").textContent = step?.text || "Aprende a pedir paso a paso o entra directamente a la carta.";
    find(".guide-next").textContent = index === steps.length - 1 ? "Ver la carta" : "Siguiente →";
    bar.max = steps.length;
    bar.value = index + 1;
    bar.setAttribute("aria-label", "Progreso de la guía");
    target = step?.target && document.querySelector(step.target);
    if (target && !target.offsetWidth) target = null;
    tutorialExample(find(".guide-example"), step?.example);
    if (target && !target.closest("header") && target.id !== "cart-button") {
      const header = document.querySelector("header").offsetHeight;
      const rect = target.getBoundingClientRect();
      const sticky = target.closest("#menu") ? document.getElementById("search-cat-wrapper").offsetHeight : 0;
      window.scrollBy({ top: rect.top - header - sticky - 24, behavior: "instant" });
    }
    card.scrollTop = 0;
    place();
    title.focus({ preventScroll: true });
    if (!reduced.matches) title.animate?.([{ opacity: .4, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }], { duration: 180 });
  }

  function advance(delta) {
    if (index < 0) return;
    index += delta;
    if (index === steps.length) dialog.close();
    else render();
  }
  for (const button of dialog.querySelectorAll("[data-mode]")) {
    button.onclick = () => {
      steps = button.dataset.mode === "all" ? all : [all[2], all[5], all[6], all[9]];
      index = 0;
      render();
    };
  }
  find(".guide-close").onclick = find(".guide-exit").onclick = () => dialog.close();
  find(".guide-next").onclick = () => advance(1);
  find(".guide-prev").onclick = () => advance(-1);
  dialog.onkeydown = event => {
    if (event.target.matches("select, input")) return;
    if (event.key === "ArrowRight") advance(1);
    if (event.key === "ArrowLeft") advance(-1);
  };
  let touch;
  card.addEventListener("touchstart", e => { touch = e.touches[0]; }, { passive: true });
  card.addEventListener("touchend", e => {
    if (!touch || e.target.closest("select, input")) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) advance(dx < 0 ? 1 : -1);
    touch = null;
  });
  const resize = new ResizeObserver(place);
  dialog.addEventListener("close", () => {
    resize.disconnect();
    window.removeEventListener("scroll", place);
    if (choice.checked) localStorage.setItem("ec_tutorial_seen", "1");
    else localStorage.removeItem("ec_tutorial_seen");
    dialog.remove();
    window.scrollTo({ top: initialY, behavior: "instant" });
    previous?.focus({ preventScroll: true });
  }, { once: true });
  document.body.append(dialog);
  dialog.showModal();
  resize.observe(dialog);
  resize.observe(card);
  window.addEventListener("scroll", place);
  render();
}

function initTutorial() {
  if (!localStorage.getItem("ec_tutorial_seen") && !document.getElementById("admin-panel")) openTutorial();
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

function initWelcome() {
  const dialog = document.createElement("dialog");
  dialog.className = "welcome-screen";
  dialog.setAttribute("aria-labelledby", "welcome-title");
  dialog.innerHTML = `
    <div class="welcome-panel">
      <span class="welcome-kicker">Bienvenido a la carta</span>
      <strong id="welcome-title">El Cu\u00f1ao</strong>
      <button type="button" autofocus>Entrar al men\u00fa <span aria-hidden="true">&rarr;</span></button>
    </div>`;
  document.body.appendChild(dialog);

  const enter = () => {
    if (!dialog.open || dialog.classList.contains("welcome-leaving")) return;
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const transition = { duration: reducedMotion ? 0 : 210, reducedMotion };
    dialog.dispatchEvent(new CustomEvent("welcome-enter", { detail: transition }));
    if (transition.handled) return;
    dialog.classList.add("welcome-leaving");
    if (transition.duration) setTimeout(() => dialog.close(), transition.duration);
    else dialog.close();
  };
  dialog.querySelector("button").addEventListener("click", enter);
  dialog.addEventListener("close", () => {
    dialog.remove();
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    document.querySelector(".hero-cta")?.focus({ preventScroll: true });
    initTutorial();
  }, { once: true });
  return dialog;
}

window.addEventListener("DOMContentLoaded", () => {
  document.getElementById("checkout-button").disabled = true;
  loadBusiness().catch(error => {
    console.error(error);
    showNotification("No se pudo cargar la configuraci\u00f3n de pedidos.", "error");
  });
  trackVisit();
  initFloatingMenu();
  document.querySelector(".hero-cta").textContent = "Explorar la carta";
  document.querySelector(".hero-edition-tag").textContent = "Carta de la casa";
  const welcome = initWelcome();
  initSeason().finally(() => {
    document.documentElement.classList.add("welcome-ready");
    welcome.showModal();
  });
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
  checkAdmin();
  const entregaEl = document.getElementById("entrega");
  if (entregaEl) {
    entregaEl.addEventListener("change", toggleDeliveryNotice);
    toggleDeliveryNotice();
  }
});
