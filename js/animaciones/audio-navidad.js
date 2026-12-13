export function startChristmasAudio(revealed, duration, overlap) {
  const music = new Audio("assets/audio/jingle-bell-rock.mp3");
  const volume = .25;
  music.preload = "auto";
  music.volume = 0;
  music.loop = true;
  const control = document.createElement("button");
  control.type = "button";
  control.className = "christmas-audio";
  control.innerHTML = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M9 5v11a3.5 3.5 0 1 0 2 3V9l4-1V3z"/><path class="pause" d="M15 12h2.5v8H15zm5 0h2.5v8H20z"/><path class="play" d="M15 11v10l8-5z"/></svg><span></span>';
  control.hidden = true;
  document.getElementById("fab-menu").before(control);
  let enabled = false;
  let away = false;

  function update() {
    const label = music.paused ? "Reproducir música" : "Pausar música";
    control.title = label;
    control.setAttribute("aria-label", label);
    control.dataset.paused = String(music.paused);
    control.querySelector("span").textContent = label;
  }

  function sync() {
    if (!enabled || away || document.hidden) {
      music.pause();
    } else if (music.paused) {
      music.play().catch(update);
    }
    update();
  }

  music.addEventListener("error", () => {
    control.hidden = true;
  });
  control.addEventListener("click", () => {
    enabled = music.paused;
    sync();
  });
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pagehide", () => {
    away = true;
    sync();
  });
  window.addEventListener("pageshow", () => {
    away = false;
    sync();
  });
  // Empezar desde la primera nota mientras baja el volumen de los fuegos.
  const fadeStart = performance.now() + duration - overlap;
  let frame;
  function fade(now) {
    const progress = Math.min(1, Math.max(0, (now - fadeStart) / overlap));
    music.volume = volume * progress;
    if (progress < 1) frame = requestAnimationFrame(fade);
  }
  const timer = setTimeout(() => {
    enabled = true;
    sync();
    frame = requestAnimationFrame(fade);
  }, duration - overlap);

  revealed.then(() => {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    music.volume = volume;
    if (!enabled) {
      enabled = true;
      sync();
    }
    control.hidden = Boolean(music.error);
  });
}
