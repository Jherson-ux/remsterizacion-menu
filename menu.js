const theMenu = document.getElementById("menu");
const categoriesContainer = document.getElementById("categories");
const cartButton = document.getElementById("cart-button");
const cartModal = document.getElementById("cart-modal");
const cartItemsContainer = document.getElementById("cart-items");
const closeCartButton = document.getElementById("close-cart");
const totalDisplay = document.getElementById("total-display");
const cartCount = document.getElementById("cart-count");

let cart = [];
let allProducts = [];

// Categorías actualizadas según el menú completo
const categoryNames = {
  1: "Salchipapas",
  2: "Perros Calientes",
  3: "Hamburguesas",
  4: "Desgranados",
  5: "Patacones Rellenos",
  6: "Arepas Picadas y Chuzos",
  7: "Pizzas",
  8: "Picadas",
  9: "Asados",
  10: "Bebidas"
};

function loadCategories() {
  fetch("categorias.json")
    .then(r => r.json())
    .then(categories => {
      categoriesContainer.innerHTML = '<button class="category-btn active" data-id="0">✨ Todos</button>';
      categories.forEach(cat => {
        const btn = document.createElement("button");
        btn.className = "category-btn";
        btn.dataset.id = cat.id;
        btn.textContent = cat.nombre;
        categoriesContainer.appendChild(btn);
      });
      categoriesContainer.addEventListener("click", e => {
        const btn = e.target.closest(".category-btn");
        if (!btn) return;
        document.querySelectorAll(".category-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        loadMenu(parseInt(btn.dataset.id));
      });
    });
}

function loadMenu(categoryId = 0) {
  if (allProducts.length === 0) {
    fetch("productos.json")
      .then(r => r.json())
      .then(products => {
        allProducts = products;
        renderProducts(categoryId);
      });
  } else {
    renderProducts(categoryId);
  }
}

function renderProducts(categoryId) {
  theMenu.innerHTML = "";
  const filtered = categoryId > 0
    ? allProducts.filter(p => p.categoria_id === categoryId)
    : allProducts;

  if (!filtered.length) {
    theMenu.innerHTML = '<div class="empty-state"><p>Sin productos en esta categoría</p></div>';
    return;
  }

  filtered.forEach(product => {
    const card = document.createElement("div");
    card.className = "menu-item";
    
    // Configuración de imagen: usa la imagen del JSON o la ruta img/default.jpg
    const imgSrc = product.imagen && product.imagen !== "default.jpg"
      ? `img/${product.imagen}` 
      : `img/default.jpg`;

    card.innerHTML = `
      <div class="menu-item-img-wrap">
        <img src="${imgSrc}" alt="${product.nombre}" onerror="this.src='img/default.jpg'">
      </div>
      <div class="menu-item-body">
        <h5>${product.nombre}</h5>
        <p>${product.descripcion || "Sin descripción"}</p>
        <div class="menu-item-footer">
          <div class="price"><span>$</span>${parseInt(product.precio).toLocaleString("es-CO")}</div>
          <button class="add-btn" title="Agregar al carrito" onclick="addToCart('${product.id}','${product.nombre}',${product.precio})">+</button>
        </div>
      </div>
    `;
    theMenu.appendChild(card);
  });
}

function addToCart(id, name, price) {
  id = String(id);
  const existing = cart.find(i => i.id === id);
  if (existing) {
    existing.quantity++;
  } else {
    cart.push({ id, name, price, quantity: 1 });
  }
  updateCart();
  showNotification(`${name} agregado ✓`, "success");
}

function updateCart() {
  cartItemsContainer.innerHTML = "";
  let total = 0;

  if (!cart.length) {
    cartItemsContainer.innerHTML = '<div class="empty-state"><p>Tu carrito está vacío</p></div>';
  } else {
    cart.forEach(item => {
      const itemTotal = item.price * item.quantity;
      total += itemTotal;
      const el = document.createElement("div");
      el.className = "cart-item";
      el.innerHTML = `
        <div class="cart-item-details">
          <div class="name">${item.name}</div>
          <div class="item-price">$${parseInt(itemTotal).toLocaleString("es-CO")}</div>
        </div>
        <div class="cart-controls">
          <button onclick="changeQty('${item.id}',-1)">−</button>
          <span>${item.quantity}</span>
          <button onclick="changeQty('${item.id}',1)">+</button>
        </div>
        <button class="remove-btn" onclick="removeFromCart('${item.id}')">✕</button>
      `;
      cartItemsContainer.appendChild(el);
    });
  }

  totalDisplay.textContent = "$" + total.toLocaleString("es-CO");
  const count = cart.reduce((s, i) => s + i.quantity, 0);
  if(cartCount) cartCount.textContent = count;
}

function changeQty(id, delta) {
  const item = cart.find(i => i.id === String(id));
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) removeFromCart(id, true);
  else updateCart();
}

function removeFromCart(id, silent = false) {
  cart = cart.filter(i => i.id !== String(id));
  updateCart();
  if (!silent) showNotification("Producto eliminado");
}

function checkout() {
  if (!cart.length) {
    showNotification("Tu carrito está vacío", "error");
    return;
  }
  cartModal.classList.remove("show");
  document.getElementById("pedido-modal").style.display = "flex";
}

function enviarPedido() {
  const nombre = document.getElementById("cliente-nombre").value.trim();
  const direccion = document.getElementById("cliente-direccion").value.trim();
  const notas = document.getElementById("cliente-notas").value.trim();
  const entrega = document.getElementById("entrega").value;
  const metodoPago = document.getElementById("metodo-pago").value;

  if (!nombre) {
    showNotification("Por favor ingresa tu nombre", "error");
    return;
  }
  if (entrega === "Domicilio" && !direccion) {
    showNotification("Por favor ingresa tu dirección", "error");
    return;
  }

  let total = 0;
  let msg = `🍽️ *Pedido - El Cuñao*\n\n`;
  cart.forEach(item => {
    const t = item.price * item.quantity;
    total += t;
    msg += `• ${item.name} x${item.quantity} → $${parseInt(t).toLocaleString("es-CO")}\n`;
  });
  msg += `\n💰 *Total: $${parseInt(total).toLocaleString("es-CO")}*\n`;
  msg += `\n🧍 *Nombre:* ${nombre}`;
  if (entrega === "Domicilio") msg += `\n📍 *Dirección:* ${direccion}`;
  if (notas) msg += `\n📝 *Observaciones:* ${notas}`;
  msg += `\n📦 *Entrega:* ${entrega}`;
  msg += `\n💳 *Pago:* ${metodoPago}`;
  msg += `\n\n📎 _Por favor adjunta el comprobante de pago._`;

  window.location.href = `https://wa.me/573204206795?text=${encodeURIComponent(msg)}`;
}

function showNotification(msg, type = "success") {
  const n = document.createElement("div");
  n.className = `notification ${type}`;
  n.textContent = msg;
  document.body.appendChild(n);
  setTimeout(() => {
    n.classList.add("fade-out");
    setTimeout(() => n.remove(), 400);
  }, 2200);
}

cartButton.addEventListener("click", () => cartModal.classList.toggle("show"));
closeCartButton.addEventListener("click", () => cartModal.classList.remove("show"));
cartModal.addEventListener("click", e => { if (e.target === cartModal) cartModal.classList.remove("show"); });

window.addEventListener("DOMContentLoaded", () => {
  loadCategories();
  loadMenu();
  document.getElementById("entrega").addEventListener("change", e => {
    document.getElementById("direccion-grupo").style.display =
      e.target.value === "Domicilio" ? "flex" : "none";
  });
});