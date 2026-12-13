const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const { createServer } = require("node:http");
const os = require("node:os");
const path = require("node:path");
const browser = process.argv[2];
const root = path.resolve(process.argv[3] || ".");
const entry = process.argv[4] || "index.html";
const lighthouse = process.argv[5];
if (!browser) throw new Error("Pass the Chrome executable as the first argument.");

const driver = `<script>
const runtimeErrors = []; console.warn = (...args) => runtimeErrors.push(args.join(" "));
window.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => { if (!document.body.dataset.layoutReady && !document.body.dataset.smokeTest) document.body.dataset.diagnostics = JSON.stringify({errors: runtimeErrors, url: location.href, theme: document.documentElement.dataset.season, reduce: matchMedia("(prefers-reduced-motion: reduce)").matches, cards: document.querySelectorAll(".favorite-btn").length, particles: document.querySelectorAll(".season-particle").length, disabled: document.getElementById("checkout-button").disabled}); }, 16000);
});
window.addEventListener("error", event => runtimeErrors.push(event.message || "resource error"), true);
window.addEventListener("unhandledrejection", event => runtimeErrors.push(String(event.reason)));
const check = (condition, message) => { if (!condition) throw new Error(message); };

sessionStorage.setItem("ec_welcome_seen", "1");
let welcomeSeen = false;
const showModal = HTMLDialogElement.prototype.showModal;
HTMLDialogElement.prototype.showModal = function () {
  if (this.matches(".welcome-screen")) {
    check(this.querySelector(".christmas-welcome-photo"), "Welcome decorated before opening");
    check(document.getElementById("season-style").sheet, "Season CSS ready before opening");
    check(document.documentElement.classList.contains("welcome-ready"), "Loading screen cleared");
  }
  return showModal.call(this);
};
let welcomeArtworkLoaded = false;
let welcomeShineMoved = false;
let fireworksPlayed = false;
let song;
let overlapHeard = false;
window.Audio = class extends Audio {
  constructor(src) {
    super(src);
    if (src.endsWith("/jingle-bell-rock.mp3")) song = this;
  }
};
let effect;
const startSource = AudioBufferSourceNode.prototype.start;
AudioBufferSourceNode.prototype.start = function (when, offset, duration) {
  startSource.apply(this, arguments);
  if (offset === 0 && this.buffer.duration > 10 && Math.abs(duration / this.buffer.duration - .50) < .001) {
    effect = { context: this.context, when, duration };
  }
};
const timer = setInterval(() => {
  const welcome = document.querySelector(".welcome-screen[open]");
  if (welcome && welcome.querySelector(".christmas-lights span") && !welcomeSeen) {
    welcomeSeen = true;
    const photo = welcome.querySelector(".christmas-welcome-photo");
    welcomeArtworkLoaded = photo?.getBoundingClientRect().height > 0
      && getComputedStyle(photo).backgroundImage.includes("portada.webp")
      && Boolean(photo.querySelector(".christmas-wave") && photo.querySelector(".christmas-poinsettias"));
    window.scrollTo({ top: 410, behavior: "instant" });
    const button = welcome.querySelector("button");
    const before = getComputedStyle(button, "::after").transform;
    setTimeout(() => {
      const after = getComputedStyle(button, "::after").transform;
      welcomeShineMoved = before !== after && after !== "none"
        && getComputedStyle(button, "::after").animationIterationCount === "infinite";
      button.click();
      setTimeout(() => {
        const canvas = welcome.querySelector("canvas.christmas-fireworks");
        const pixels = canvas?.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
        const hasSparks = pixels?.some((value, index) => index % 4 === 3 && value > 30);
        fireworksPlayed = song.paused && song.currentTime === 0 && welcome.open && hasSparks && effect?.context.state === "running"
          && effect.context.currentTime - effect.when > .97
          && getComputedStyle(welcome).animationName === "welcome-leave"
          && document.querySelector(".christmas-audio").hidden;
      }, 1500);
    }, 650);
  }
  if (effect?.context.state === "running" && song && !song.paused && song.currentTime > 0
      && song.volume > 0 && song.volume < .25 && effect.context.currentTime > effect.when + effect.duration - .45
      && effect.context.currentTime < effect.when + effect.duration) {
    overlapHeard = true;
  }
  if (document.querySelector(".welcome-screen") || !welcomeSeen) return;
  if (!document.querySelector(".favorite-btn") ||
      !document.querySelector(".hero .christmas-ornaments span") ||
      !document.querySelector(".christmas-audio:not([hidden])") ||
      document.getElementById("checkout-button").disabled) return;
  if (!document.body.dataset.layoutChecked) {
    document.body.dataset.layoutReady = "1";
    return;
  }
  clearInterval(timer);
  try {
    check(overlapHeard && song.volume === .25, "Music fades in during the final fireworks");
    check(fireworksPlayed && effect.context.state === "closed", "Fireworks play with audio and stop at menu entry");
    check(document.querySelector("header .christmas-audio"), "Audio control in sticky header");
    check(!document.querySelector("iframe") && document.querySelector(".christmas-audio").textContent.startsWith("Pausar"), "Local music starts");
    check(welcomeShineMoved, "Animated light sweeps across the welcome button");
    check(welcomeArtworkLoaded, "Welcome photograph, red wave and poinsettias");
    check(!document.querySelector(".welcome-screen"), "Welcome opens despite the old key and can be closed");
    const bulbs = [...document.querySelectorAll(".hero .christmas-lights span")];
    check(bulbs.length === 18, "Christmas light strand");
    check(window.scrollY === 0, "Welcome opens the top of the page");
    check(bulbs.every(bulb => {
      const bounds = bulb.getBoundingClientRect();
      const style = getComputedStyle(bulb);
      return bounds.width >= 8 && bounds.top >= 0 && bounds.bottom <= innerHeight && style.boxShadow !== "none";
    }), "Decorative lights visible in the first viewport");
    check(document.documentElement.dataset.season === "navidad", "Theme override");
    check(getComputedStyle(document.querySelector(".hero")).backgroundImage.includes("portada.webp"), "Food photography");
    check(document.querySelector(".hero .christmas-menu-wave"), "Menu shares the welcome ribbon");
    const garland = document.querySelector("main .christmas-catalog-garland");
    check(garland?.getAttribute("aria-hidden") === "true" && garland.querySelectorAll(".christmas-lights span").length === 18,
      "Decorative catalog garland");
    check(document.querySelector("footer .christmas-footer-garland .christmas-lights span"), "Footer lights");
    check(getComputedStyle(document.querySelector(".cart-header"), "::after").backgroundImage !== "none", "Festive cart trim");
    check(getComputedStyle(document.querySelector(".menu-section-featured .card-top"), "::before").backgroundImage !== "none",
      "Holly in featured cards");
    check(getComputedStyle(document.querySelector(".category-btn.active")).backgroundColor === "rgb(255, 210, 105)", "Gold category selection");
    check(getComputedStyle(document.querySelector(".menu-item")).backgroundColor === "rgb(229, 187, 136)", "Caramel menu cards");
    check(getComputedStyle(document.querySelector(".category-btn .cat-ball")).display === "none", "Text category navigation");
    check(activeCatId === 1, "Category deep link");
    check(document.querySelectorAll(".menu-section-featured .menu-item").length === 1, "One featured dish in Salchipapas");
    const productButton = document.querySelector(".menu-item-footer .add-btn");
    check(productButton.textContent === "Agregar", "Readable product action");
    check(getComputedStyle(productButton).backgroundColor === "rgb(247, 208, 121)", "Gold cart action");
    check(document.querySelector(".card-category").textContent === "Salchipapas", "Card category label");
    check(!document.querySelector('.category-btn[data-id="0"]'), "Only real categories");
    const reset = document.getElementById("show-all-menu");
    check(!reset.hidden, "Reset visible while filtered");
    reset.click();
    check(activeCatId === 0 && reset.hidden, "Reset shows all products");
    check(document.querySelectorAll(".menu-section-featured .menu-item").length === 2, "Two house specialties on arrival");
    check(!document.getElementById("menu").textContent.includes("NaN"), "Valid prices including pizzas");
    check(location.search === "?tema=navidad", "Reset preserves theme");
    document.querySelector('.category-btn[data-id="1"]').click();
    check(activeCatId === 1 && !reset.hidden, "Category can be selected again");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const snow = document.querySelector("body > .christmas-snow-page");
    check(snow && getComputedStyle(snow).position === "fixed" && getComputedStyle(snow).pointerEvents === "none", "Snow covers the whole menu without blocking interactions");
    check(getComputedStyle(snow.firstElementChild).animationIterationCount === "infinite", "Snow loops");
    check((getComputedStyle(snow.children[6]).display === "none") === reduced, "Fewer flakes with reduced motion");
    check((getComputedStyle(document.querySelector(".christmas-lights span")).animationName === "none") === reduced, "Lights respect reduced motion");
    const favorite = document.querySelector(".favorite-btn");
    favorite.click();
    check(favorite.getAttribute("aria-pressed") === "true", "Favorite");
    check(JSON.parse(localStorage.getItem("ec_favorites")).length === 1, "Favorite storage");
    document.querySelector(".add-btn").click();
    document.querySelector("#note-add-btn").click();
    check(cart.length === 1, "Add to cart");
    check(localStorage.getItem("ec_tip_added"), "First add tip");
    cartButton.click();
    check(document.querySelector("#cart-items .guide-tip"), "First cart tip");
    cartButton.click();
    cartButton.click();
    check(!document.querySelector("#cart-items .guide-tip"), "Cart tip shown only once");
    const realClock = getBusinessClock;
    getBusinessClock = () => ({ index: 4, minutes: 1079 });
    checkout();
    check(document.querySelector(".closed-next").textContent.includes("Viernes 6:00 PM"), "Same-day opening");
    document.querySelector("#closed-alert button").click();
    getBusinessClock = () => ({ index: 4, minutes: 1080 });
    checkout();
    check(document.querySelector("#direccion-grupo .guide-tip"), "Delivery hint");
    document.getElementById("entrega").value = "Recoger en el local";
    document.getElementById("cliente-nombre").value = "Prueba";
    document.getElementById("cliente-celular").value = "3000000000";
    enviarPedido();
    check(document.querySelector("#order-confirm") && window.currentPendingMsg.includes("Prueba"), "Order preview");
    check(document.querySelector("#order-confirm .guide-tip"), "WhatsApp reminder");
    getBusinessClock = () => ({ index: 4, minutes: 1380 });
    check(!getOpenStatus().isOpen, "Closed at 11 pm");
    window.currentPendingMsg = null;
    confirmAndSend();
    check(document.querySelector(".closed-next").textContent.includes("Sábado 5:00 PM") && cart.length === 1, "Late confirmation blocked");
    getBusinessClock = realClock;
    renderBadge();
    check(document.documentElement.scrollWidth <= window.innerWidth, "Horizontal overflow");
    check(runtimeErrors.length === 0, runtimeErrors.join(", "));
    document.body.dataset.smokeTest = "pass";
    document.body.dataset.viewport = innerWidth;
  } catch (error) {
    document.body.dataset.smokeTest = "fail: " + error.message;
  }
}, 30);
</script>`;
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".json": "application/json" };

async function waitFor(read, attempts = 80) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const value = await read();
    if (value) return value;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error("Chrome did not reach the expected state");
}

const missing = [];
const server = createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/favicon.ico" || url.pathname === "/robots.txt") { res.writeHead(204).end(); return; }
  const relative = url.pathname.replace(/^\/carta-virtual\//, "") || entry;
  const file = path.resolve(root, relative);
  // Serve silent PCM when the optional song has not been supplied.
  if (url.pathname === "/carta-virtual/assets/audio/jingle-bell-rock.mp3" && !fs.existsSync(file)) {
    const wav = Buffer.alloc(8044, 128);
    wav.write("RIFF");
    wav.writeUInt32LE(wav.length - 8, 4);
    wav.write("WAVEfmt ", 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(8000, 24);
    wav.writeUInt32LE(8000, 28);
    wav.writeUInt16LE(1, 32);
    wav.writeUInt16LE(8, 34);
    wav.write("data", 36);
    wav.writeUInt32LE(8000, 40);
    res.writeHead(200, { "Content-Type": "audio/wav" }).end(wav);
    return;
  }
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    missing.push(url.pathname);
    res.writeHead(404).end(); return;
  }
  res.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
  if (relative === entry && !lighthouse) res.end(fs.readFileSync(file, "utf8").replace("<head>", "<head>" + driver));
  else res.end(fs.readFileSync(file));
});
server.listen(0, "127.0.0.1", async () => {
  try {
    if (lighthouse) {
      for (const device of ["mobile", "desktop"]) {
        const url = "http://127.0.0.1:" + server.address().port + "/carta-virtual/";
        const args = [lighthouse, url, "--output=json", "--output-path=stdout", "--quiet",
          "--only-categories=performance,accessibility,best-practices,seo", "--chrome-flags=--headless"];
        if (device === "desktop") args.push("--preset=desktop");
        const result = await new Promise((resolve, reject) => {
          const processHandle = spawn(process.execPath, args, {
            env: { ...process.env, CHROME_PATH: browser }, windowsHide: true
          });
          let out = "", errors = "";
          processHandle.stdout.on("data", data => { out += data; });
          processHandle.stderr.on("data", data => { errors += data; });
          processHandle.on("error", reject);
          processHandle.on("close", code => code ? reject(new Error(errors || out)) : resolve(JSON.parse(out)));
        });
        console.log(device, JSON.stringify(Object.fromEntries(Object.entries(result.categories).map(
          ([id, category]) => [id, Math.round(category.score * 100)]
        ))));
        console.log(["first-contentful-paint", "largest-contentful-paint", "total-blocking-time", "cumulative-layout-shift"].map(id => id + "=" + result.audits[id].displayValue).join(", "));
        console.log(Object.entries(result.audits).filter(([, audit]) => audit.score !== null && audit.score < 1
          && audit.scoreDisplayMode === "binary").map(([id]) => id).join(", "));
      }
      assert.deepEqual(missing, []);
      return;
    }
    for (const width of [390, 1366]) {
      const profile = fs.mkdtempSync(path.join(os.tmpdir(), "menu-chrome-"));
      try {
        const url = `http://127.0.0.1:${server.address().port}/carta-virtual/?tema=navidad&cat=1`;
        const child = spawn(browser, ["--headless", "--disable-gpu", "--no-first-run",
          "--disable-background-networking", "--autoplay-policy=no-user-gesture-required", "--remote-debugging-port=0",
          `--window-size=${width},900`, `--user-data-dir=${profile}`, "about:blank"], { windowsHide: true });
        let socket;
        try {
          const portFile = path.join(profile, "DevToolsActivePort");
          const port = await waitFor(() => {
            try { return fs.readFileSync(portFile, "utf8").split(/\r?\n/)[0]; }
            catch (error) {
              if (error.code !== "ENOENT" && error.code !== "EBUSY") throw error;
              return null;
            }
          });
          const tab = await waitFor(async () => {
            const response = await fetch("http://127.0.0.1:" + port + "/json/list");
            return (await response.json()).find(target => target.type === "page");
          });
          socket = new WebSocket(tab.webSocketDebuggerUrl);
          await new Promise((resolve, reject) => {
            socket.addEventListener("open", resolve, { once: true });
            socket.addEventListener("error", reject, { once: true });
          });
          let request = 0;
          const send = (method, params) => new Promise(resolve => {
            const id = ++request;
            function receive(event) {
              const message = JSON.parse(event.data);
              if (message.id !== id) return;
              socket.removeEventListener("message", receive);
              resolve(message.result);
            }
            socket.addEventListener("message", receive);
            socket.send(JSON.stringify({ id, method, params }));
          });
          const evaluate = async expression => (await send("Runtime.evaluate", { expression }))?.result?.value;
          await send("Emulation.setEmulatedMedia", {
            features: [{ name: "prefers-reduced-motion", value: width < 500 ? "reduce" : "no-preference" }]
          });
          await send("Page.navigate", { url });
          await waitFor(() => evaluate("document.body?.dataset.layoutReady"), 180);
          const clickGuide = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
          const guideState = () => evaluate("JSON.stringify([cart, [...favorites], activeCatId, searchQuery, location.href, viewMode])");
          const snapshot = await guideState();
          await waitFor(() => evaluate('document.querySelector("#tutorial-modal")?.open'));
          if (width < 500) {
            await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: false });
            await waitFor(() => evaluate("innerWidth === 360"));
          }
          for (const [mode, count] of [["quick", 4], ["all", 12]]) {
            if (mode === "all") {
              await clickGuide("#fab-menu-toggle");
              await clickGuide("#fab-tutorial-btn");
            }
            await clickGuide(`[data-mode="${mode}"]`);
            for (let step = 1; step <= count; step++) {
              const state = await evaluate(`(() => {
                const card = document.querySelector(".guide-card");
                const bar = card.querySelector("progress");
                const rect = card.getBoundingClientRect();
                return bar.value === ${step} && bar.max === ${count} && rect.left >= 0 &&
                  rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight &&
                  card.scrollWidth <= card.clientWidth + 1;
              })()`);
              assert.ok(state, mode + " layout step " + step);
              if (mode === "all" && [1,2,3,4,6,11,12].includes(step)) {
                assert.ok(await evaluate('!document.querySelector(".guide-focus").hidden'), "Spotlight " + step);
              }
              if (mode === "all" && step === 5) {
                assert.ok(await evaluate('document.querySelectorAll(".guide-example select option").length > 2'));
              }
              if ((mode === "quick" && step === count) || (mode === "all" && step === 10)) {
                assert.equal(await evaluate('(() => { const tip = document.querySelector(".guide-example select"); tip.value = "2000"; tip.onchange(); return document.querySelector(".guide-example output").textContent; })()'), "Total $14.000");
              }
              if (step === 2) {
                await clickGuide(".guide-prev");
                assert.equal(await evaluate('document.querySelector(".guide-card progress").value'), 1);
                await clickGuide(".guide-next");
              }
              await evaluate('document.querySelector(".guide-example button:last-child")?.click()');
              if (mode === "quick" && step === count) await clickGuide(".guide-choice input");
              await clickGuide(".guide-next");
            }
            await waitFor(() => evaluate('!document.querySelector("#tutorial-modal")'));
            assert.equal(await guideState(), snapshot);
            assert.equal(await evaluate('localStorage.getItem("ec_tutorial_seen")'), "1");
          }
          await evaluate("initTutorial()");
          assert.equal(await evaluate('Boolean(document.querySelector("#tutorial-modal"))'), false);
          if (width < 500) await send("Emulation.clearDeviceMetricsOverride", {});
          await waitFor(() => evaluate("innerWidth !== 360"));
          const initialWidth = await evaluate("innerWidth");
          for (const size of [320, 360, 390, 560, 701, 821, 1366]) {
            await send("Emulation.setDeviceMetricsOverride", { width: size, height: 900, deviceScaleFactor: 1, mobile: false });
            await waitFor(() => evaluate(`innerWidth === ${size}`));
            await waitFor(() => evaluate(`(() => {
              const button = document.querySelector(".christmas-audio");
              const box = button.getBoundingClientRect();
              const settings = document.querySelector("#fab-menu-toggle").getBoundingClientRect();
              const badge = document.querySelector(".badge-open, .badge-abierto, .badge-cerrado").getBoundingClientRect();
              return innerWidth === ${size} && box.width >= 44 && box.height >= 44 &&
                badge.right <= box.left && box.right <= settings.left && settings.right <= innerWidth &&
                button.contains(document.elementFromPoint(box.left + 22, box.top + 22));
            })()`));
          }
          await send("Emulation.clearDeviceMetricsOverride", {});
          await waitFor(() => evaluate(`innerWidth === ${initialWidth} && document.documentElement.scrollWidth <= innerWidth`));
          await evaluate('document.body.dataset.layoutChecked = "1"');
          const status = await waitFor(() => evaluate("document.body?.dataset.smokeTest || document.body?.dataset.diagnostics"));
          assert.equal(status, "pass");
          await waitFor(() => evaluate('cartBellContext?.state === "running"'));
          assert.equal(await evaluate('document.getElementById("fab-menu-panel").inert'), true);
          await evaluate('document.getElementById("fab-menu-toggle").click()');
          assert.equal(await evaluate('document.getElementById("fab-menu-toggle").getAttribute("aria-expanded")'), "true");
          assert.equal(await evaluate('getComputedStyle(document.getElementById("fab-menu-toggle")).backgroundColor'), "rgb(134, 54, 39)");
          await evaluate('document.querySelector(".christmas-snow-toggle").click()');
          assert.equal(await evaluate('document.querySelector(".christmas-snow-page").hidden'), true);
          await evaluate('document.querySelector(".christmas-snow-toggle").click()');
          assert.equal(await evaluate('document.querySelector(".christmas-snow-page").hidden'), false);
          const playing = () => evaluate('document.querySelector(".christmas-audio").textContent.startsWith("Pausar")');
          const toggleMusic = () => evaluate('document.querySelector(".christmas-audio").click()');
          await toggleMusic();
          assert.equal(await playing(), false);
          await toggleMusic();
          assert.equal(await playing(), true);
          await evaluate('Object.defineProperty(document, "hidden", {value:true, configurable:true}); document.dispatchEvent(new Event("visibilitychange"))');
          assert.equal(await playing(), false);
          await evaluate('delete document.hidden; document.dispatchEvent(new Event("visibilitychange"))');
          assert.equal(await playing(), true);
          await evaluate('window.dispatchEvent(new Event("pagehide"))');
          assert.equal(await playing(), false);
          await evaluate('document.getElementById("fab-menu-toggle").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))');
          assert.equal(await evaluate('document.getElementById("fab-menu-panel").inert'), true);
          console.log("Viewport: " + await evaluate("document.body.dataset.viewport"));
        } finally {
          socket?.close();
          child.kill();
        }
        assert.deepEqual(missing, []);
        console.log(`OK: Chrome ${width}px, catalog, favorites, cart, order preview, tutorial and seasons`);
      } finally {
        const resolved = path.resolve(profile);
        assert.equal(path.dirname(resolved), path.resolve(os.tmpdir()));
        assert.ok(path.basename(resolved).startsWith("menu-chrome-"));
        try { fs.rmSync(resolved, { recursive: true, force: true, maxRetries: 2 }); } catch {}
      }
    }
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});
