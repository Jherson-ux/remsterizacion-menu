import { startChristmasAudio } from "./audio-navidad.js";

export const particles = ["\u2744", "\u2745", "\u2727", "\u00b7"];

function createChristmasWave(className) {
  const wave = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  wave.setAttribute("class", className);
  wave.setAttribute("viewBox", "0 0 360 120");
  wave.setAttribute("preserveAspectRatio", "none");
  wave.setAttribute("aria-hidden", "true");
  wave.innerHTML = `
    <path d="M0 52C90 112 185 -2 360 8V120H0Z" fill="var(--christmas-ribbon)"/>
    <path d="M0 72C92 130 192 22 360 34V120H0Z" fill="var(--christmas-wine)"/>
  `;
  return wave;
}

function styleWelcome(welcome) {
  welcome.classList.add("christmas-welcome");

  const photo = document.createElement("div");
  photo.className = "christmas-welcome-photo";
  photo.setAttribute("aria-hidden", "true");
  photo.innerHTML = `
<svg class="christmas-poinsettias" viewBox="0 0 230 240" aria-hidden="true">
      <defs>
        <symbol id="christmas-flower" viewBox="0 0 60 60">
          <g fill="#b51428">
            <ellipse cx="30" cy="14" rx="8" ry="15" transform="rotate(22 30 30)"/><ellipse cx="30" cy="14" rx="8" ry="15" transform="rotate(112 30 30)"/>
            <ellipse cx="30" cy="14" rx="8" ry="15" transform="rotate(202 30 30)"/><ellipse cx="30" cy="14" rx="8" ry="15" transform="rotate(292 30 30)"/>
          </g>
          <g fill="#e0283c">
            <ellipse cx="30" cy="14" rx="8" ry="15"/><ellipse cx="30" cy="14" rx="8" ry="15" transform="rotate(90 30 30)"/>
            <ellipse cx="30" cy="14" rx="8" ry="15" transform="rotate(180 30 30)"/><ellipse cx="30" cy="14" rx="8" ry="15" transform="rotate(270 30 30)"/>
          </g>
          <circle cx="30" cy="30" r="6" fill="#ffbd2f"/><circle cx="28" cy="28" r="1.6" fill="#fff6c8"/><circle cx="33" cy="32" r="1.4" fill="#b8730a"/>
        </symbol>
      </defs>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M238 10 49 13M235 42 55 80M235 74 78 127M235 107 119 163" stroke="#51452e" stroke-width="5"/><path d="m238 10-47-18 23 25-59-23 29 38-58-27 27 39-52-32 21 37-54-35m166 29-47-5 32 19-62-6 31 24-61-8 24 26-61-13m144-4-47 1 30 20-58 1 24 22-60 0m110-8-44 5 28 18-46 3 20 17" stroke="#2b8554" stroke-width="6"/><path d="m221 16-47-19m19 28-52-24m-15 41-41-22m145 29-38-11m-8 28-46-8m-11 23-39-8m142 10-38 1m-2 20-40 2m-4 19-34 7m113-18-34 7m-4 22-35 5" stroke="#62a46e" stroke-width="3"/></g>
      <path d="M205 70 C150 92 235 112 188 150 S 222 192 196 222" fill="none" stroke="#ff6b5e" stroke-width="6" stroke-linecap="round" opacity=".9"/>
      <use href="#christmas-flower" x="140" y="34" width="58" height="58"/>
      <use href="#christmas-flower" x="184" y="2" width="52" height="52"/>

      <g class="christmas-hanging" style="transform-origin:140px 126px;--t:3.4s">
        <line x1="140" y1="126" x2="140" y2="148" stroke="#f0e6d0" stroke-width="1"/>
        <rect x="135" y="146" width="10" height="7" rx="2" fill="#ffbd2f"/>
        <circle cx="140" cy="168" r="16" fill="#1b7f86"/>
        <rect x="124" y="164" width="32" height="7" fill="#ffd978" opacity=".9"/>
        <circle cx="134" cy="160" r="4" fill="#fff" opacity=".3"/>
      </g>
      <g class="christmas-hanging" style="transform-origin:190px 170px;--t:4.1s">
        <line x1="190" y1="170" x2="190" y2="188" stroke="#f0e6d0" stroke-width="1"/>
        <rect x="185" y="186" width="10" height="7" rx="2" fill="#ffbd2f"/>
        <circle cx="190" cy="209" r="17" fill="#d8283c"/>
        <circle cx="183" cy="203" r="2.4" fill="#ffd978"/><circle cx="194" cy="210" r="2.4" fill="#ffd978"/><circle cx="187" cy="216" r="2.4" fill="#ffd978"/>
        <circle cx="184" cy="201" r="4" fill="#fff" opacity=".35"/>
      </g>
    </svg>
  `;
  photo.prepend(createChristmasWave("christmas-wave"));
  welcome.prepend(photo);
  addLights(photo);

  const greeting = welcome.querySelector(".welcome-kicker");
  greeting.replaceChildren(
    "En Comidas R\u00e1pidas El Cu\u00f1ao",
    document.createElement("br"),
    "te deseamos una"
  );
  welcome.querySelector("#welcome-title").textContent = "Feliz Navidad";
  const dialog = welcome.closest("dialog");
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  const effect = AudioEngine && fetch("assets/audio/fuegos-artificiales.mp3")
    .then(response => response.ok ? response.arrayBuffer() : null)
    .then(bytes => bytes && new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes))
    .catch(() => null);
  dialog.addEventListener("welcome-enter", event => {
    event.detail.handled = true;
    dialog.classList.add("christmas-celebration", "welcome-leaving");
    const skip = dialog.querySelector("button");
    skip.textContent = "Saltar al menú →";
    skip.addEventListener("click", () => dialog.close(), { once: true });
    playFireworks(dialog, effect, event.detail.reducedMotion);
  }, { once: true });
}

async function playFireworks(dialog, effect, reduced) {
  const overlap = .35;
  let context;
  let timer;
  let started = false;
  const revealed = new Promise(resolve => dialog.addEventListener("close", () => {
    clearTimeout(timer);
    stop();
    if (!started) startChristmasAudio(Promise.resolve(), 0, 0);
    resolve();
  }, { once: true }));

  function stop() {
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pagehide", stop);
    if (context && context.state !== "closed") context.close();
  }
  function onVisibility() {
    if (document.hidden) stop();
  }
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", stop);

  async function prepare() {
    if (!effect || document.hidden) return null;
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    context = new AudioEngine();
    await context.resume();
    return effect;
  }

  // Si la descarga falla, mantener una bienvenida breve con fuegos visuales.
  const buffer = await Promise.race([
    prepare().catch(() => null),
    new Promise(resolve => { timer = setTimeout(() => resolve(null), 1200); })
  ]);
  clearTimeout(timer);
  if (!dialog.open) return;
  const audible = buffer && context.state === "running";
  const duration = audible ? buffer.duration * .50 : 2.12;
  const start = performance.now();
  const elapsed = () => (performance.now() - start) / 1000;
  let clock = elapsed;
  if (audible) {
    const source = context.createBufferSource();
    source.buffer = buffer;
    const gain = context.createGain();
    source.connect(gain).connect(context.destination);
    const now = context.currentTime;
    gain.gain.setValueAtTime(.42, now);
    gain.gain.setValueAtTime(.42, now + duration - overlap);
    gain.gain.linearRampToValueAtTime(0, now + duration);
    source.start(now, 0, duration);
    clock = () => context.state === "running" ? context.currentTime - now : elapsed();
    source.onended = () => { if (dialog.open && context.state === "running") dialog.close(); };
  } else {
    stop();
    clock = () => 2.55 + elapsed();
  }
  started = true;
  dialog.style.setProperty("--show-duration", duration + "s");
  dialog.classList.add("fireworks-playing");
  timer = setTimeout(() => dialog.close(), duration * 1000 + (audible ? 200 : 0));
  startChristmasAudio(revealed, duration * 1000, overlap * 1000);
  launchFireworks(dialog, clock, reduced);
}

function launchFireworks(dialog, clock, reduced) {
  const canvas = document.createElement("canvas");
  canvas.className = "christmas-fireworks";
  canvas.setAttribute("aria-hidden", "true");
  const width = dialog.clientWidth;
  const height = dialog.clientHeight;
  const pixelRatio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = width * pixelRatio;
  canvas.height = height * pixelRatio;
  dialog.appendChild(canvas);

  const painter = canvas.getContext("2d");
  if (!painter) return;
  painter.scale(pixelRatio, pixelRatio);
  painter.globalCompositeOperation = "lighter";
  const range = Math.min(width * .25, height * .20);
  // Segundos absolutos de los picos medidos en fuegos-artificiales.mp3.
  const cues = [
    [.97, .32, .27, "#ffdf88", .92],
    [2.08, .69, .32, "#9eeaff", 1.02],
    [2.91, .25, .32, "#ffd073", .8],
    [3.30, .77, .28, "#ff9285", .62],
    [3.66, .50, .22, "#ffdb82", 1.18],
    [3.81, .18, .43, "#a0eaff", .56],
    [3.99, .82, .41, "#ffd8ae", .58],
    [4.66, .36, .24, "#a8ffe5", .82],
    [5.32, .72, .32, "#ffb79a", .91],
    [5.56, .26, .36, "#f9d36c", .91],
    [5.69, .50, .17, "#fff1bc", .55],
    [6.17, .34, .23, "#aadfff", .85],
    [6.44, .67, .25, "#ffc494", .9],
    [6.58, .51, .39, "#fff3b8", .62],
    [7.67, .29, .33, "#ffb4bf", 1.05],
    [8.77, .54, .25, "#ffdb82", 1.3]
  ];
  const shows = cues.map(
    ([time, x, y, color, size], index) => ({
      flash: !reduced && time - (cues[index - 1]?.[0] ?? 0) >= .35,
      x: x * width, y: y * height, color, time,
      sparks: Array.from({ length: reduced ? 32 : 76 }, (_, ray) => {
        const angle = ray * 2.39996 + Math.random() * .06;
        const speed = range * size * (ray % 3 ? .82 + Math.random() * .32 : .38 + Math.random() * .18);
        return {
          dx: Math.cos(angle) * speed,
          dy: Math.sin(angle) * speed,
          life: (time === 8.77 ? 1 : .75) + Math.random() * .42,
          light: .5 + Math.random() * .5,
          white: ray % 6 === 0
        };
      })
    })
  );

  function drawLine(x1, y1, x2, y2, color, opacity, weight) {
    painter.globalAlpha = opacity;
    painter.strokeStyle = color;
    painter.lineWidth = weight;
    painter.beginPath();
    painter.moveTo(x1, y1);
    painter.lineTo(x2, y2);
    painter.stroke();
  }

  let frame;

  function render() {
    const elapsed = clock();
    painter.clearRect(0, 0, width, height);
    for (const show of shows) {
      const age = elapsed - show.time;
      const origin = width * .5;
      const ascent = show.time === .97 ? .97 : .48;
      if (!reduced && age < 0 && age > -ascent) {
        const progress = 1 - Math.pow(-age / ascent, 1.5);
        const x = origin + (show.x - origin) * progress;
        const y = height * .92 + (show.y - height * .92) * progress;
        drawLine(x, y, x + (origin - show.x) * .055, y + height * .10, show.color, progress, 2);
      }
      if (age < 0 || age > 1.42) continue;
      const flash = !show.flash ? 0 : Math.max(0, 1 - age / .16);
      if (flash) {
        const halo = painter.createRadialGradient(show.x, show.y, 0, show.x, show.y, 56);
        halo.addColorStop(0, "#fff8de");
        halo.addColorStop(1, "#fff4b000");
        painter.globalAlpha = flash * .7;
        painter.fillStyle = halo;
        painter.fillRect(show.x - 56, show.y - 56, 112, 112);
      }
      for (const spark of show.sparks) {
        const progress = age / spark.life;
        if (progress >= 1) continue;
        const spread = reduced ? .55 : 1 - Math.exp(-age * 3);
        const fall = reduced ? 0 : range * .45 * age * age;
        const x = show.x + spark.dx * spread;
        const y = show.y + spark.dy * spread + fall;
        const shimmer = reduced ? 1 : .86 + .14 * Math.sin(age * 29 + spark.dx);
        const brightness = (1 - progress) * spark.light * shimmer;
        const color = spark.white ? "#fff9db" : show.color;
        const tail = reduced ? .035 : .12 * (1 - progress);
        drawLine(x, y, x - spark.dx * tail, y - spark.dy * tail, color, brightness * .86, 1.3);
        painter.globalAlpha = brightness;
        painter.fillStyle = color;
        painter.fillRect(x, y, spark.white ? 2.5 : 1.7, spark.white ? 2.5 : 1.7);
      }
    }
    frame = requestAnimationFrame(render);
  }

  frame = requestAnimationFrame(render);
  dialog.addEventListener("close", () => cancelAnimationFrame(frame), { once: true });
}

function addLights(container) {
  const strand = document.createElement("div");
  strand.className = "christmas-lights";
  strand.setAttribute("aria-hidden", "true");

  for (let index = 0; index < 18; index++) {
    const bulb = document.createElement("span");
    bulb.style.setProperty("--bulb-drop", Math.round(Math.sin(index * Math.PI / 17) * 21) + "px");
    bulb.style.setProperty("--bulb-delay", -(index * 0.49) + "s");
    strand.appendChild(bulb);
  }
  container.prepend(strand);
}

export function decorate() {
  const hero = document.querySelector(".hero");
  const welcome = document.querySelector(".welcome-panel");
  addLights(hero);
  hero.appendChild(createChristmasWave("christmas-menu-wave"));
  if (welcome) styleWelcome(welcome);

  const garland = document.createElement("div");
  garland.className = "christmas-catalog-garland";
  garland.setAttribute("aria-hidden", "true");
  addLights(garland);
  document.getElementById("section-header").before(garland);
  const footerGarland = garland.cloneNode(true);
  footerGarland.classList.add("christmas-footer-garland");
  document.querySelector("footer").prepend(footerGarland);

  const ornaments = document.createElement("div");
  ornaments.className = "christmas-ornaments";
  ornaments.setAttribute("aria-hidden", "true");
  for (let index = 0; index < 3; index++) ornaments.appendChild(document.createElement("span"));
  hero.appendChild(ornaments);

  const snow = document.createElement("div");
  snow.className = "christmas-snow";
  snow.setAttribute("aria-hidden", "true");

  for (let index = 0; index < 24; index++) {
    const flake = document.createElement("span");
    flake.style.setProperty("--snow-left", (index * 37 % 100) + "%");
    flake.style.setProperty("--snow-size", (2 + index * 7 % 5) + "px");
    flake.style.setProperty("--snow-speed", (8 + index * 7 % 9) + "s");
    flake.style.setProperty("--snow-delay", -index * 1.17 + "s");
    flake.style.setProperty("--snow-drift", (index % 2 === 0 ? 1 : -1) * (15 + index % 5 * 9) + "px");
    snow.appendChild(flake);
  }
  if (welcome) welcome.appendChild(snow.cloneNode(true));
  snow.classList.add("christmas-snow-page");
  document.body.appendChild(snow);

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "fab-option-btn christmas-snow-toggle";
  toggle.textContent = "Ocultar nieve";
  toggle.addEventListener("click", () => {
    snow.hidden = !snow.hidden;
    toggle.textContent = snow.hidden ? "Mostrar nieve" : "Ocultar nieve";
  });
  document.getElementById("fab-menu-panel").appendChild(toggle);
}
