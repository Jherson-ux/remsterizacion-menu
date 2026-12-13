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
    <button type="button" id="fab-menu-toggle" aria-label="Configuraci\u00f3n" aria-controls="fab-menu-panel" aria-expanded="false">
      <span class="fab-toggle-icon" aria-hidden="true">&#9881;&#65038;</span>
      <span class="fab-toggle-label">Configuraci\u00f3n</span>
    </button>
    <div id="fab-menu-panel" inert>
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

  function setPanelOpen(open) {
    panelOpen = open;
    panel.inert = !open;
    panel.classList.toggle("fab-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }

  wrap.addEventListener("keydown", event => {
    if (event.key === "Escape" && panelOpen) {
      setPanelOpen(false);
      toggle.focus({ preventScroll: true });
    }
  });

  document.addEventListener("click", e => {
    if (panelOpen && !wrap.contains(e.target)) setPanelOpen(false);
  });

  toggle.addEventListener("click", e => {
    setPanelOpen(!panelOpen);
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
    setPanelOpen(false);
    openTutorial();
  });
}

// ── CONFETI DE CELEBRACIÓN ────────────────────────────────
function lanzarConfeti(emojis = ["🎉", "✨", "🎊"], count = 16) {
  const palette = seasonConfetti || emojis;
  for (let i = 0; i < count; i++) {
    const el = document.createElement("div");
    el.className = "confetti-piece";
    el.textContent = palette[Math.floor(Math.random() * palette.length)];
    el.style.left = Math.random() * 100 + "vw";
    el.style.fontSize = (14 + Math.random() * 16) + "px";
    el.style.animationDuration = (1.6 + Math.random() * 1.3) + "s";
    el.style.animationDelay = (Math.random() * 0.25) + "s";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }
}

let seasonConfetti;

const colombianDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Bogota",
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
});

function resolveSeasonDate(rule, year) {
  if (typeof rule === "string") return rule;
  const { mes, diaSemana, ocurrencia } = rule;
  const firstWeekday = new Date(Date.UTC(year, mes - 1, 1)).getUTCDay();
  const day = 1 + (diaSemana - firstWeekday + 7) % 7 + 7 * (ocurrencia - 1);
  return String(mes).padStart(2, "0") + "-" + String(day).padStart(2, "0");
}

function selectSeason(temporadas, requested, date = new Date()) {
  if (requested === "normal" || Object.hasOwn(temporadas, requested)) return requested;

  const parts = Object.fromEntries(colombianDate.formatToParts(date).map(({ type, value }) => [type, value]));
  const today = parts.month + "-" + parts.day;

  for (const [id, { inicio, fin }] of Object.entries(temporadas)) {
    const start = resolveSeasonDate(inicio, Number(parts.year));
    const end = resolveSeasonDate(fin, Number(parts.year));
    const matches = start <= end ? today >= start && today <= end : today >= start || today <= end;
    if (matches) return id;
  }
  return "normal";
}

function renderSeasonParticles(particles) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const layer = document.createElement("div");
  layer.className = "season-particles";
  layer.setAttribute("aria-hidden", "true");

  for (let index = 0; index < 12; index++) {
    const particle = document.createElement("span");
    particle.className = "season-particle";
    particle.textContent = particles[index % particles.length];
    particle.style.setProperty("--particle-left", (index * 41 % 100) + "%");
    particle.style.setProperty("--particle-size", (11 + index * 7 % 13) + "px");
    particle.style.setProperty("--particle-speed", (9 + index * 3 % 9) + "s");
    particle.style.setProperty("--particle-delay", -(index * 2) + "s");
    layer.appendChild(particle);
  }
  document.querySelector(".hero").prepend(layer);
}

async function initSeason() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);
  const style = document.getElementById("season-style");
  try {
    const response = await fetch("config/temas.json", { signal: controller.signal });
    if (!response.ok) return;
    const { temporadas } = await response.json();
    const requested = new URLSearchParams(window.location.search).get("tema");
    const active = selectSeason(temporadas, requested);
    if (active === "normal") return;

    const { nombre, css, animacion } = temporadas[active];
    // Preparar ambos recursos en paralelo sin aplicar un tema incompleto.
    const ready = new Promise((resolve, reject) => {
      style.onload = resolve;
      style.onerror = () => reject(new Error(css));
      style.href = css;
    });
    const resources = Promise.all([import(new URL(animacion, document.baseURI).href), ready]);
    const expired = new Promise((_, reject) => {
      if (controller.signal.aborted) reject(new Error("Tiempo de carga agotado"));
      else controller.signal.onabort = () => reject(new Error("Tiempo de carga agotado"));
    });
    const [{ particles, decorate }] = await Promise.race([resources, expired]);
    document.documentElement.dataset.season = active;
    document.querySelector(".hero-edition-tag").textContent = nombre;
    seasonConfetti = particles;
    if (decorate) decorate();
    else renderSeasonParticles(particles);
  } catch (error) {
    style.removeAttribute("href");
    delete document.documentElement.dataset.season;
    console.warn("No se pudo cargar el tema.", error);
  } finally {
    clearTimeout(timeout);
    style.onload = style.onerror = null;
  }
}
