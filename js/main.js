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

function getOpenStatus() {
  if (!business) return { isOpen: false, minsLeft: 0, manualClose: true };
  if (localStorage.getItem("ec_manual_close") === "1") {
    return { isOpen: false, minsLeft: 0, manualClose: true };
  }
  if (business.siempreAbierto) return { isOpen: true, minsLeft: 0, manualClose: false };

  const { index, minutes } = getBusinessClock();
  const { apertura, cierre } = SCHEDULE_DAYS[index];
  const isOpen = minutes >= apertura && minutes < cierre;
  const nextOpen = SCHEDULE_DAYS[(index + 1) % 7].apertura;
  const minsLeft = isOpen ? cierre - minutes : minutes < apertura ? apertura - minutes : 1440 - minutes + nextOpen;
  return { isOpen, minsLeft, manualClose: false };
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

// ── TUTORIAL PASO A PASO ─────────────────────────────────
const TUTORIAL_STEPS = [
  {
    icono: "🍽️",
    titulo: "¡Bienvenido a El Cuñao!",
    texto: "Todo el menú en tu celular. Salchipapas, perros, hamburguesas, pizzas y asados — pídelo en segundos por WhatsApp. Te enseñamos cómo en 8 pasos rápidos.",
    tag: "Inicio"
  },
  {
    icono: "✨",
    titulo: "Navega por categorías",
    texto: "Los círculos de colores son las categorías del menú. Toca uno para filtrar: Salchipapas, Perros, Hamburguesas, Pizzas, Asados, Bebidas... Solo el primero (✨) muestra todo.",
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
  dialog.showModal();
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
  initSeason();
  initWelcome();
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
