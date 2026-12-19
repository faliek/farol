// Shared logic: cart persistence (localStorage), price formatting, bag drawer, and WhatsApp checkout.
const CART_STORAGE_KEY = "farol_cart";
const LEGACY_CART_STORAGE_KEY = "farol_carrinho";

let lastAddedItem = null;
let bagOverlay = null;
let bagHistoryPushed = false;

function readCart() {
  try {
    let raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) {
      const legacy = localStorage.getItem(LEGACY_CART_STORAGE_KEY);
      if (legacy) {
        const migrated = (JSON.parse(legacy) || []).map((item) => ({
          id: item.id,
          size: item.size || item.tamanho,
          qty: item.qty || item.qtd || 1,
        }));
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(migrated));
        localStorage.removeItem(LEGACY_CART_STORAGE_KEY);
        return migrated;
      }
      return [];
    }
    return JSON.parse(raw) || [];
  } catch (e) {
    return [];
  }
}

function saveCart(items) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
}

function addToCart(id, size) {
  const items = readCart();
  const existing = items.find((item) => item.id === id && item.size === size);
  if (existing) existing.qty += 1;
  else items.push({ id, size, qty: 1 });
  saveCart(items);
  lastAddedItem = { id, size };
}

function removeFromCart(index) {
  const items = readCart();
  items.splice(index, 1);
  saveCart(items);
}

function getTotalItems() {
  return readCart().reduce((sum, item) => sum + item.qty, 0);
}

function formatPrice(value) {
  return "R$ " + value.toFixed(2).replace(".", ",");
}

function updateBagCounter() {
  const el = document.getElementById("bag-button");
  if (!el) return;
  const count = getTotalItems();
  el.textContent = count > 0 ? `Sacola (${count})` : "Sacola";
}

function buildWhatsAppMessage() {
  const items = readCart();
  let total = 0;
  let hasOnRequest = false;

  const lines = items.map((item) => {
    const product = PRODUCTS[item.id];
    const price = product.prices[item.size];
    const label = `${product.name} - ${product.brand} (${item.size})`;
    if (price === null) {
      hasOnRequest = true;
      return `• ${item.qty}x ${label} - sob consulta`;
    }
    total += price * item.qty;
    return `• ${item.qty}x ${label} - ${formatPrice(price)} un.`;
  });

  let message = "Olá! Gostaria de fazer um pedido de decants:\n\n" + lines.join("\n");
  message += `\n\nValor total: ${formatPrice(total)}`;
  if (hasOnRequest) message += " (+ itens sob consulta)";
  return message;
}

function getWhatsAppUrl() {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildWhatsAppMessage())}`;
}

/* ---------- Bag Drawer ---------- */
function isOnHome() {
  return Boolean(document.getElementById("product-grid"));
}

function goToHome() {
  if (isOnHome()) {
    closeBag();
    return;
  }
  if (bagHistoryPushed) {
    bagHistoryPushed = false;
    hideBagOverlay();
    location.replace("index.html");
  } else {
    location.href = "index.html";
  }
}

function isBagOpen() {
  return Boolean(bagOverlay && bagOverlay.classList.contains("is-open"));
}

function ensureBagOverlay() {
  if (bagOverlay) return bagOverlay;

  const overlay = document.createElement("div");
  overlay.className = "bag-overlay";
  overlay.id = "bag-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Sacola");
  overlay.setAttribute("aria-hidden", "true");
  overlay.inert = true;

  overlay.innerHTML = `
    <div class="app">
      <header class="header">
        <a class="logo" href="index.html" data-bag-home><img src="assets/logo.svg" alt="FAROL" width="72.353" height="16"></a>
        <button class="bag-toggle" type="button" data-bag-close>← Voltar</button>
      </header>

      <main class="bag-main">
        <div class="bag-empty" data-bag-empty hidden>
          <a class="btn btn-outline" href="index.html" data-bag-continue>+ Adicionar decants</a>
        </div>

        <div class="bag-filled" data-bag-filled hidden>
          <h1 class="bag-title" data-bag-title>Seus decants</h1>
          <div class="bag-list" data-bag-list></div>
          <div class="bag-summary-row"><span>Entrega:</span><span>*Grátis em algumas horas</span></div>
          <div class="bag-summary-row"><span>Valor total:</span><span data-bag-total></span></div>
          <div class="bag-actions">
            <a class="btn btn-outline" href="index.html" data-bag-continue>+ Adicionar mais decants</a>
            <a class="btn btn-primary" data-bag-checkout href="#" target="_blank" rel="noopener">
              <span>Fechar pedido no WhatsApp</span>
              <img src="assets/whatsapp.svg" alt="" width="16" height="16">
            </a>
          </div>
        </div>
      </main>

      <footer class="footer">
        <span>Pedidos exclusivos p/ Goiânia, GO.</span>
        <a href="index.html" aria-label="FAROL — Início" data-bag-home><img src="assets/symbol.svg" alt="" width="12" height="12"></a>
      </footer>
    </div>`;

  overlay.querySelector("[data-bag-close]").addEventListener("click", closeBag);

  overlay.querySelectorAll("[data-bag-home]").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      if (isOnHome()) {
        closeBag();
        window.scrollTo(0, 0);
      } else {
        goToHome();
      }
    });
  });

  overlay.querySelectorAll("[data-bag-continue]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      goToHome();
    });
  });

  document.body.appendChild(overlay);
  bagOverlay = overlay;
  return overlay;
}

function renderBag(recentlyAdded = null) {
  const overlay = ensureBagOverlay();
  const items = readCart();
  const totalCount = getTotalItems();

  const emptyEl = overlay.querySelector("[data-bag-empty]");
  const filledEl = overlay.querySelector("[data-bag-filled]");
  const titleEl = overlay.querySelector("[data-bag-title]");
  const listEl = overlay.querySelector("[data-bag-list]");
  const totalEl = overlay.querySelector("[data-bag-total]");
  const checkoutEl = overlay.querySelector("[data-bag-checkout]");

  emptyEl.hidden = items.length > 0;
  filledEl.hidden = items.length === 0;
  updateBagCounter();

  if (items.length === 0) return null;

  titleEl.textContent = `Seus decants (${totalCount})`;
  listEl.innerHTML = "";
  let total = 0;
  let hasOnRequest = false;
  let highlightedEl = null;

  items.forEach((item, index) => {
    const product = PRODUCTS[item.id];
    if (!product) return;
    const price = product.prices[item.size];
    if (price === null) hasOnRequest = true;
    else total += price * item.qty;

    const el = document.createElement("div");
    el.className = "bag-item";
    if (
      recentlyAdded &&
      item.id === recentlyAdded.id &&
      item.size === recentlyAdded.size
    ) {
      el.classList.add("bag-item-highlight");
      highlightedEl = el;
    }

    el.innerHTML = `
      <div class="image-placeholder"></div>
      <div class="bag-item-body">
        <p class="bag-item-name">${product.name} - ${product.brand}</p>
        <p class="bag-item-meta">${price === null ? "Sob consulta" : formatPrice(price)} / ${item.size}</p>
        <p class="bag-item-meta">${item.qty} unid.</p>
      </div>
      <button class="bag-item-remove" type="button">Remover</button>`;

    el.querySelector(".bag-item-remove").addEventListener("click", () => {
      removeFromCart(index);
      renderBag();
    });

    listEl.appendChild(el);
  });

  totalEl.textContent = formatPrice(total) + (hasOnRequest ? " + Consulta de volumetria" : "");
  checkoutEl.href = getWhatsAppUrl();
  return highlightedEl;
}

function showBagOverlay() {
  const overlay = ensureBagOverlay();
  const alreadyOpen = isBagOpen();
  const highlightTarget = lastAddedItem;
  lastAddedItem = null;
  const highlightedEl = renderBag(highlightTarget);
  if (!alreadyOpen) {
    overlay.scrollTop = 0;
  }
  if (highlightedEl) {
    highlightedEl.scrollIntoView({ block: "nearest" });
  }
  if (!alreadyOpen) {
    void overlay.offsetWidth;
  }
  overlay.classList.add("is-open");
  overlay.setAttribute("aria-hidden", "false");
  overlay.inert = false;
  document.body.classList.add("bag-open");
}

function hideBagOverlay() {
  if (!bagOverlay) return;
  bagOverlay.classList.remove("is-open");
  bagOverlay.setAttribute("aria-hidden", "true");
  bagOverlay.inert = true;
  document.body.classList.remove("bag-open");
}

function openBag() {
  const alreadyOpen = isBagOpen();
  showBagOverlay();
  if (!alreadyOpen) {
    try {
      history.pushState({ bag: true }, "");
      bagHistoryPushed = true;
    } catch (e) {
      bagHistoryPushed = false;
    }
  }
}

function closeBag() {
  hideBagOverlay();
  if (bagHistoryPushed) {
    bagHistoryPushed = false;
    history.back();
  }
}

window.addEventListener("popstate", (e) => {
  if (e.state && e.state.bag) {
    bagHistoryPushed = true;
    showBagOverlay();
  } else {
    bagHistoryPushed = false;
    hideBagOverlay();
  }
});

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && isBagOpen()) {
    closeBag();
  }
});

window.addEventListener("pageshow", () => {
  updateBagCounter();
  if (!(history.state && history.state.bag)) {
    bagHistoryPushed = false;
    hideBagOverlay();
  }
});

document.addEventListener("DOMContentLoaded", () => {
  updateBagCounter();
  const bagButton = document.getElementById("bag-button");
  if (bagButton) {
    bagButton.addEventListener("click", openBag);
  }
});
