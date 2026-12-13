const cartButton          = document.getElementById("cart-button");
const cartModal           = document.getElementById("cart-modal");
const cartItemsContainer  = document.getElementById("cart-items");
const closeCartButton     = document.getElementById("close-cart");
const totalDisplay        = document.getElementById("total-display");
const cartCountEl         = document.getElementById("cart-count");

let cart        = loadCartFromStorage();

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

function firstOrderTip(name) {
  const key = "ec_tip_" + name;
  try {
    if (localStorage.getItem(key)) return false;
    localStorage.setItem(key, "1");
  } catch { return false; }
  return true;
}

function orderTip(container, name, message) {
  if (!container || !firstOrderTip(name)) return;
  const tip = document.createElement("p");
  tip.className = "guide-tip";
  tip.setAttribute("role", "status");
  tip.textContent = message;
  container.prepend(tip);
}

function checkout() {
  if (!business) return;
  if (!canOrderNow()) return;
  if (!cart.length) { showNotification("Tu carrito está vacío", "error"); return; }
  cartModal.classList.remove("show");
  document.getElementById("pedido-modal").style.display = "flex";
  toggleDeliveryNotice();
}

function canOrderNow() {
  const status = getOpenStatus();
  if (status.isOpen) return true;
  renderBadge();
  showClosedAlert(status.nextOpening);
  return false;
}

function showClosedAlert(nextDay) {
  document.getElementById("closed-alert")?.remove();
  const div = document.createElement("div");
  div.id = "closed-alert";
  div.innerHTML = `<div class="closed-alert-box">
    <div class="closed-alert-icon">😴</div>
    <h3>¡Estamos cerrados!</h3>
    <p>En este momento no estamos recibiendo pedidos.</p>
    <p class="closed-next">${nextDay ? "Próxima apertura · " + nextDay.label + " " + nextDay.open : "Cierre temporal"}</p>
    <button onclick="document.getElementById('closed-alert').remove()">Entendido</button>
  </div>`;
  document.body.appendChild(div);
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

let cartBellContext;
let lastCartBell = -Infinity;

async function playCartBells() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const requestedAt = performance.now();
  if (!Audio || requestedAt - lastCartBell < 150) return;
  lastCartBell = requestedAt;

  try {
    if (!cartBellContext || cartBellContext.state === "closed") cartBellContext = new Audio();
    const context = cartBellContext;
    if (context.state !== "running") await context.resume();
    if (performance.now() - requestedAt > 350) return;

    const time = context.currentTime + .012;
    const partials = [[1, .04, .27], [2.01, .015, .19], [3.08, .006, .14]];
    [783.99, 1046.5].forEach((frequency, index) => {
      const onset = time + index * .085;
      for (const [ratio, level, duration] of partials) {
        const bell = context.createOscillator();
        const envelope = context.createGain();
        bell.frequency.value = frequency * ratio;
        envelope.gain.setValueAtTime(.0001, onset);
        envelope.gain.exponentialRampToValueAtTime(level, onset + .008);
        envelope.gain.exponentialRampToValueAtTime(.0001, onset + duration);
        bell.connect(envelope).connect(context.destination);
        bell.start(onset);
        bell.stop(onset + duration);
        bell.onended = () => { bell.disconnect(); envelope.disconnect(); };
      }
    });
  } catch {
    // The cart remains usable when the browser does not allow sound.
  }
}

function addToCart(id, name, price, emoji, sourceBtn = null) {
  id = String(id);
  incrementPopularity(id);
  const existing = cart.find(i => i.id === id && i.name === name);
  if (existing) existing.quantity++;
  else cart.push({ id, name, price, emoji: emoji || "🍽️", quantity: 1 });
  updateCart();
  void playCartBells();
  if (sourceBtn) flyToCart(sourceBtn, emoji);
  const hint = firstOrderTip("added") ? "Toca el botón del carrito de abajo para revisar el total." : "";
  showNotification(`${name.split("(")[0].trim()} añadido`, "success", hint);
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
  if (!canOrderNow()) return;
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
  orderTip(div.querySelector(".conf-actions"), "send", "Después de abrir WhatsApp, toca Enviar en el chat para completar tu pedido.");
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

function buildWhatsAppUrl(message) {
  const url = new URL("https://wa.me/" + business.whatsapp);
  url.searchParams.set("text", message);
  return url.href;
}

function confirmAndSend() {
  if (!business || !canOrderNow()) return;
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
  lanzarConfeti(["🎉", "✨", "🎊", "⭐"], 22);
  cart = [];
  updateCart();
  clearCartStorage();
  
  window.currentPendingMsg = null;
  window.currentPropina = 0;
  window.currentOrderTotal = 0;
  
  setTimeout(() => {
    window.location.href = buildWhatsAppUrl(msg);
  }, 700);
}

// ── DELIVERY NOTICE ──────────────────────────────────────
function toggleDeliveryNotice() {
  const entrega = document.getElementById("entrega");
  const aviso   = document.getElementById("aviso-domicilio");
  const dirGrp  = document.getElementById("direccion-grupo");
  if (!entrega) return;
  const isDom = entrega.value === "Domicilio";
  if (aviso) aviso.classList.toggle("visible", isDom);
  const panel = document.getElementById("pedido-modal");
  panel.querySelector(".guide-tip")?.remove();
  if (isDom && panel.style.display === "flex") {
    orderTip(dirGrp, "delivery", "Incluye el barrio y una referencia para que puedan confirmar el costo del domicilio.");
  }
  if (dirGrp) dirGrp.style.display = isDom ? "flex" : "none";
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

function clearCart() {
  if (!confirm("¿Vaciar el carrito?")) return;
  cart = [];
  updateCart();
  clearCartStorage();
  showNotification("Carrito vaciado", "success");
}

// ── INIT ─────────────────────────────────────────────────
cartButton.addEventListener("click", () => {
  cartItemsContainer.querySelector(".guide-tip")?.remove();
  if (cartModal.classList.toggle("show") && cart.length) {
    orderTip(cartItemsContainer, "swipe", "Desliza un producto a la izquierda o toca la papelera para quitarlo.");
  }
});
closeCartButton.addEventListener("click", () => cartModal.classList.remove("show"));
cartModal.addEventListener("click", e => { if (e.target === cartModal) cartModal.classList.remove("show"); });
