// Shared application logic: catalog helpers, cart persistence, bag drawer, WhatsApp checkout, and page initializers.
const CART_STORAGE_KEY = "farol_cart";
const LEGACY_CART_STORAGE_KEY = "farol_carrinho";
const MARQUEE_STORAGE_KEY = "farol_marquee_t0";
const MARQUEE_DURATION_MS = 48000;
const CARD_TEXT_MAX_LENGTH = 22;
const PILLS_PER_ROW = 3;

let memoryCart = [];
let lastAddedItem = null;
let bagOverlay = null;
let bagRefs = null;
let bagHistoryPushed = false;
let bagBackPending = false;
let bagReopenRequested = false;
let lastFocusedTrigger = null;
let savedPageScrollY = 0;

/* ---------- Announcement Marquee Sync ---------- */
function getMarqueeElapsedMs() {
  const now = Date.now();
  let t0 = now;
  try {
    const saved = Number(sessionStorage.getItem(MARQUEE_STORAGE_KEY));
    if (Number.isFinite(saved) && saved > 0 && saved <= now) {
      t0 = saved;
    } else {
      sessionStorage.setItem(MARQUEE_STORAGE_KEY, String(now));
    }
  } catch (e) {
    // Ignore storage errors.
  }
  return (now - t0) % MARQUEE_DURATION_MS;
}

function syncAnnouncementTracks({ seekRunning = false } = {}) {
  const elapsedMs = getMarqueeElapsedMs();
  document.documentElement.style.setProperty("--announcement-delay", `-${(elapsedMs / 1000).toFixed(3)}s`);
  if (!seekRunning) return;

  document.querySelectorAll(".announcement-track").forEach((track) => {
    const anims = typeof track.getAnimations === "function" ? track.getAnimations() : [];
    if (anims.length > 0) {
      anims.forEach((anim) => {
        anim.currentTime = elapsedMs;
      });
    } else {
      track.style.animation = "none";
      void track.offsetWidth;
      track.style.animation = "";
    }
  });
}

/* ---------- Catalog & Formatting Helpers ---------- */
function hasOwn(obj, key) {
  return Boolean(obj) && typeof key === "string" && Object.prototype.hasOwnProperty.call(obj, key);
}

function getProductById(id) {
  return hasOwn(PRODUCTS, id) ? PRODUCTS[id] : null;
}

function getFallbackProduct() {
  const keys = Object.keys(PRODUCTS);
  return keys.length > 0 ? PRODUCTS[keys[0]] : null;
}

function isValidSize(product, size) {
  return Boolean(product && hasOwn(product.prices, size));
}

function formatPrice(value) {
  return "R$ " + Number(value).toFixed(2).replace(".", ",");
}

function fitEllipsis(el) {
  const fullText = el.dataset.fullText;
  if (!fullText) return;
  el.textContent = fullText;
  if (el.clientWidth === 0 || el.scrollWidth <= el.clientWidth) return;

  let low = 0;
  let high = fullText.length;
  let best = "...";
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const candidate = fullText.slice(0, mid).trimEnd() + "...";
    el.textContent = candidate;
    if (el.scrollWidth <= el.clientWidth) {
      best = candidate;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  el.textContent = best;
}

function fitAllEllipsis() {
  document.querySelectorAll("[data-full-text]").forEach(fitEllipsis);
}

window.addEventListener("resize", fitAllEllipsis);

/* ---------- Cart Persistence ---------- */
function sanitizeCartItems(items) {
  if (!Array.isArray(items)) return [];
  const merged = new Map();

  items.forEach((raw) => {
    if (!raw || typeof raw !== "object") return;
    const id = raw.id;
    const size = raw.size || raw.tamanho;
    const product = getProductById(id);
    if (!isValidSize(product, size)) return;

    const rawQty = raw.qty ?? raw.qtd ?? 1;
    const qty = Math.floor(Number(rawQty));
    if (!Number.isFinite(qty) || qty < 1) return;

    const key = `${id}::${size}`;
    const existing = merged.get(key);
    if (existing) {
      existing.qty += qty;
    } else {
      merged.set(key, { id, size, qty });
    }
  });

  return Array.from(merged.values());
}

function saveCart(items) {
  const clean = sanitizeCartItems(items);
  memoryCart = clean;
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(clean));
  } catch (e) {
    // Fallback to in-memory cart when storage is blocked or full.
  }
}

function readCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) {
      const legacy = localStorage.getItem(LEGACY_CART_STORAGE_KEY);
      if (legacy) {
        const migrated = sanitizeCartItems(JSON.parse(legacy));
        saveCart(migrated);
        try {
          localStorage.removeItem(LEGACY_CART_STORAGE_KEY);
        } catch (e) {
          // Ignore cleanup errors.
        }
        return migrated;
      }
      return memoryCart.slice();
    }

    const parsed = JSON.parse(raw);
    const valid = sanitizeCartItems(parsed);
    if (!Array.isArray(parsed) || valid.length !== parsed.length) {
      saveCart(valid);
    } else {
      memoryCart = valid;
    }
    return valid;
  } catch (e) {
    return memoryCart.slice();
  }
}

function addToCart(id, size) {
  const product = getProductById(id);
  if (!isValidSize(product, size)) return;

  const items = readCart();
  const existing = items.find((item) => item.id === id && item.size === size);
  if (existing) {
    existing.qty += 1;
  } else {
    items.push({ id, size, qty: 1 });
  }
  saveCart(items);
  lastAddedItem = { id, size };
}

function removeFromCart(index) {
  const items = readCart();
  if (index < 0 || index >= items.length) return;
  items.splice(index, 1);
  saveCart(items);
}

function getCartSummary(items = readCart()) {
  let totalCount = 0;
  let totalPrice = 0;
  let hasPricedItem = false;
  let hasOnRequest = false;

  items.forEach((item) => {
    const product = getProductById(item.id);
    if (!product) return;
    totalCount += item.qty;
    const price = product.prices[item.size];
    if (price === null) {
      hasOnRequest = true;
    } else {
      hasPricedItem = true;
      totalPrice += price * item.qty;
    }
  });

  return { totalCount, totalPrice, hasPricedItem, hasOnRequest };
}

function formatTotalDisplay(summary) {
  if (!summary.hasPricedItem && summary.hasOnRequest) {
    return "Consulta de volumetria";
  }
  return formatPrice(summary.totalPrice) + (summary.hasOnRequest ? " + Consulta de volumetria" : "");
}

function updateBagCounter() {
  const el = document.getElementById("bag-button");
  if (!el) return;
  const { totalCount } = getCartSummary();
  el.textContent = totalCount > 0 ? `Sacola (${totalCount})` : "Sacola";
}

function buildWhatsAppMessage(items = readCart()) {
  const summary = getCartSummary(items);
  const lines = items
    .map((item) => {
      const product = getProductById(item.id);
      if (!product) return null;
      const price = product.prices[item.size];
      const label = `${product.name} - ${product.brand} (${item.size})`;
      if (price === null) {
        return `• ${item.qty}x ${label} - sob consulta`;
      }
      return `• ${item.qty}x ${label} - ${formatPrice(price * item.qty)}`;
    })
    .filter(Boolean);

  let message = "Olá! Gostaria de fazer um pedido de decants:\n\n" + lines.join("\n");
  if (!summary.hasPricedItem && summary.hasOnRequest) {
    message += "\n\nValor total: Sob consulta";
  } else {
    message += `\n\nValor total: ${formatPrice(summary.totalPrice)}`;
    if (summary.hasOnRequest) {
      message += " (+ itens sob consulta)";
    }
  }
  return message;
}

function getWhatsAppUrl(items = readCart()) {
  const phone = typeof WHATSAPP_NUMBER === "string" ? WHATSAPP_NUMBER.replace(/\D/g, "") : "";
  return `https://wa.me/${phone}?text=${encodeURIComponent(buildWhatsAppMessage(items))}`;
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
  if (bagHistoryPushed || isBagHistoryEntry()) {
    bagHistoryPushed = false;
    bagReopenRequested = false;
    hideBagOverlay({ restoreFocus: false });
    location.replace("index.html");
  } else {
    location.href = "index.html";
  }
}

function isBagHistoryEntry() {
  return Boolean(history.state && history.state.bag);
}

function isBagOpen() {
  return Boolean(bagOverlay && bagOverlay.classList.contains("is-open"));
}

function setBackgroundInert(isInert) {
  const pageApp = document.querySelector("body > .app");
  if (!pageApp) return;
  pageApp.hidden = isInert;
  pageApp.inert = isInert;
  if (isInert) {
    pageApp.setAttribute("aria-hidden", "true");
  } else {
    pageApp.removeAttribute("aria-hidden");
  }

  const bagButton = document.getElementById("bag-button");
  if (bagButton) {
    bagButton.setAttribute("aria-expanded", isInert ? "true" : "false");
  }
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
      <div class="announcement-bar" role="region" aria-label="Avisos">
        <div class="announcement-track">
          <span class="announcement-group"><span>Pedidos exclusivos para Goiânia, GO.</span><span>Entrega grátis acima de R$ 100.</span></span>
          <span class="announcement-group" aria-hidden="true"><span>Pedidos exclusivos para Goiânia, GO.</span><span>Entrega grátis acima de R$ 100.</span></span>
          <span class="announcement-group" aria-hidden="true"><span>Pedidos exclusivos para Goiânia, GO.</span><span>Entrega grátis acima de R$ 100.</span></span>
          <span class="announcement-group" aria-hidden="true"><span>Pedidos exclusivos para Goiânia, GO.</span><span>Entrega grátis acima de R$ 100.</span></span>
          <span class="announcement-group" aria-hidden="true"><span>Pedidos exclusivos para Goiânia, GO.</span><span>Entrega grátis acima de R$ 100.</span></span>
          <span class="announcement-group" aria-hidden="true"><span>Pedidos exclusivos para Goiânia, GO.</span><span>Entrega grátis acima de R$ 100.</span></span>
        </div>
      </div>
      <header class="header">
        <a class="logo" href="index.html" data-bag-home><img src="assets/logo.svg" alt="FAROL" width="72" height="16"></a>
        <button class="bag-toggle" type="button" data-bag-close>← Voltar</button>
      </header>

      <main class="bag-main">
        <div class="bag-empty" data-bag-empty hidden>
          <p class="sr-only">Sua sacola está vazia.</p>
          <a class="btn btn-outline" href="index.html" data-bag-continue>+ Adicionar decants</a>
        </div>

        <div class="bag-filled" data-bag-filled hidden>
          <h2 class="bag-title" data-bag-title>Seus decants</h2>
          <div class="bag-list" data-bag-list></div>
          <div class="bag-summary-row"><span>Entrega:</span><span data-bag-shipping>*Grátis em algumas horas</span></div>
          <div class="bag-summary-row"><span>Valor total:</span><span data-bag-total></span></div>
          <div class="bag-actions">
            <a class="btn btn-outline" href="index.html" data-bag-continue>+ Adicionar mais decants</a>
            <a class="btn btn-primary" data-bag-checkout href="#" target="_blank" rel="noopener noreferrer">
              <span>Fechar pedido no WhatsApp</span>
              <img src="assets/whatsapp.svg" alt="" width="16" height="16" decoding="async">
            </a>
          </div>
        </div>
      </main>
    </div>`;

  bagRefs = {
    closeBtn: overlay.querySelector("[data-bag-close]"),
    emptyEl: overlay.querySelector("[data-bag-empty]"),
    filledEl: overlay.querySelector("[data-bag-filled]"),
    titleEl: overlay.querySelector("[data-bag-title]"),
    listEl: overlay.querySelector("[data-bag-list]"),
    totalEl: overlay.querySelector("[data-bag-total]"),
    shippingEl: overlay.querySelector("[data-bag-shipping]"),
    checkoutEl: overlay.querySelector("[data-bag-checkout]"),
  };

  bagRefs.closeBtn.addEventListener("click", closeBag);

  overlay.querySelectorAll("[data-bag-home]").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      if (isOnHome()) {
        savedPageScrollY = 0;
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
  // Ensure initial hidden state is committed once so the first open transition animates cleanly.
  void overlay.offsetWidth;
  bagOverlay = overlay;
  return overlay;
}

function createBagItemElement(item, index, product) {
  const price = product.prices[item.size];
  const productUrl = `produto.html?id=${encodeURIComponent(product.id)}&tam=${encodeURIComponent(item.size)}`;

  const el = document.createElement("div");
  el.className = "bag-item";

  const placeholder = document.createElement("div");
  placeholder.className = "image-placeholder";
  placeholder.setAttribute("aria-hidden", "true");

  const thumbLink = document.createElement("a");
  thumbLink.className = "bag-item-thumb";
  thumbLink.href = productUrl;
  thumbLink.setAttribute("aria-hidden", "true");
  thumbLink.tabIndex = -1;
  thumbLink.appendChild(placeholder);

  const body = document.createElement("div");
  body.className = "bag-item-body";

  const nameEl = document.createElement("a");
  nameEl.className = "bag-item-name";
  nameEl.href = productUrl;
  nameEl.dataset.fullText = product.name;
  nameEl.textContent = product.name;
  requestAnimationFrame(() => fitEllipsis(nameEl));

  const priceMetaEl = document.createElement("p");
  priceMetaEl.className = "bag-item-meta";
  priceMetaEl.textContent = `${price === null ? "Sob consulta" : formatPrice(price)} / ${item.size}`;

  const qtyMetaEl = document.createElement("p");
  qtyMetaEl.className = "bag-item-meta";
  qtyMetaEl.textContent = `${item.qty} unid.`;

  body.append(nameEl, priceMetaEl, qtyMetaEl);

  const removeBtn = document.createElement("button");
  removeBtn.className = "bag-item-remove";
  removeBtn.type = "button";
  removeBtn.innerHTML = `<svg width="16" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><path d="M1 3.5H15"/><path d="M5.25 3.5V1H10.75V3.5"/><path d="M3 3.5V15H13V3.5"/><path d="M6.25 6.5V12"/><path d="M9.75 6.5V12"/></svg>`;
  removeBtn.setAttribute("aria-label", `Remover ${product.name} (${item.size}) da sacola`);
  removeBtn.addEventListener("click", () => {
    removeFromCart(index);
    renderBag();
  });

  el.append(thumbLink, body, removeBtn);
  return el;
}

function renderBag(recentlyAdded = null) {
  ensureBagOverlay();
  const items = readCart();
  const summary = getCartSummary(items);

  bagRefs.emptyEl.hidden = items.length > 0;
  bagRefs.filledEl.hidden = items.length === 0;
  updateBagCounter();

  if (items.length === 0) {
    bagRefs.listEl.textContent = "";
    return null;
  }

  bagRefs.titleEl.textContent = `Seus decants (${summary.totalCount})`;

  const fragment = document.createDocumentFragment();
  let highlightedEl = null;

  items.forEach((item, index) => {
    const product = getProductById(item.id);
    if (!product) return;

    const el = createBagItemElement(item, index, product);
    if (recentlyAdded && item.id === recentlyAdded.id && item.size === recentlyAdded.size) {
      highlightedEl = el;
    }
    fragment.appendChild(el);
  });

  bagRefs.listEl.replaceChildren(fragment);
  bagRefs.totalEl.textContent = formatTotalDisplay(summary);
  if (bagRefs.shippingEl) {
    bagRefs.shippingEl.textContent = summary.totalPrice < 100 ? "A combinar. Chegará hoje." : "*Grátis. Chegará hoje.";
  }
  bagRefs.checkoutEl.href = getWhatsAppUrl(items);
  return highlightedEl;
}

function showBagOverlay({ focusClose = true } = {}) {
  const overlay = ensureBagOverlay();
  const alreadyOpen = isBagOpen();
  if (!alreadyOpen) {
    savedPageScrollY = window.scrollY;
    if (document.activeElement instanceof HTMLElement) {
      lastFocusedTrigger = document.activeElement;
    }
  }

  const highlightTarget = lastAddedItem;
  lastAddedItem = null;

  syncAnnouncementTracks();
  overlay.classList.add("is-open");
  overlay.setAttribute("aria-hidden", "false");
  overlay.inert = false;
  setBackgroundInert(true);

  const highlightedEl = renderBag(highlightTarget);

  if (!alreadyOpen) {
    window.scrollTo(0, 0);
  }
  if (highlightedEl) {
    highlightedEl.scrollIntoView({ block: "nearest" });
  }

  if (focusClose && !alreadyOpen && bagRefs && bagRefs.closeBtn) {
    bagRefs.closeBtn.focus({ preventScroll: true });
  }
}

function hideBagOverlay({ restoreFocus = true } = {}) {
  if (!bagOverlay) return;
  const wasOpen = isBagOpen();
  syncAnnouncementTracks();
  bagOverlay.classList.remove("is-open");
  bagOverlay.setAttribute("aria-hidden", "true");
  bagOverlay.inert = true;
  setBackgroundInert(false);

  if (wasOpen) {
    window.scrollTo(0, savedPageScrollY);
  }

  if (restoreFocus && lastFocusedTrigger && document.contains(lastFocusedTrigger)) {
    lastFocusedTrigger.focus({ preventScroll: true });
  }
  lastFocusedTrigger = null;
}

function pushBagHistoryEntry() {
  try {
    history.pushState({ bag: true }, "");
    bagHistoryPushed = true;
  } catch (e) {
    bagHistoryPushed = false;
  }
}

function openBag() {
  const alreadyOpen = isBagOpen();
  showBagOverlay();
  if (alreadyOpen) return;

  if (bagBackPending) {
    // A close is still traversing history; push the entry once it settles.
    bagReopenRequested = true;
    return;
  }
  if (isBagHistoryEntry()) {
    // Current entry already represents the bag; never stack a duplicate.
    bagHistoryPushed = true;
    return;
  }
  pushBagHistoryEntry();
}

function closeBag() {
  bagReopenRequested = false;
  hideBagOverlay();
  if (bagHistoryPushed && !bagBackPending) {
    bagHistoryPushed = false;
    bagBackPending = true;
    history.back();
  }
}

/* ---------- Home Page ---------- */
function setCardPriceContent(priceEl, product, size) {
  const price = product.prices[size];
  const mainText = price === null ? "Sob consulta " : `${formatPrice(price)} `;
  const smallEl = document.createElement("small");
  smallEl.textContent = `/ ${size}`;
  priceEl.replaceChildren(document.createTextNode(mainText), smallEl);
}

function renderCard(entry) {
  const productId = typeof entry === "string" ? entry : entry && entry.id;
  const product = getProductById(productId);
  if (!product) return null;

  const initialSize =
    typeof entry === "object" && entry && isValidSize(product, entry.size) ? entry.size : SIZES[0];
  let selectedSize = initialSize;

  const card = document.createElement("article");
  card.className = "card";

  const linkEl = document.createElement("a");
  linkEl.className = "card-link";
  linkEl.setAttribute("aria-label", `${product.name} — ${product.brand}`);

  const placeholderEl = document.createElement("div");
  placeholderEl.className = "image-placeholder";
  placeholderEl.setAttribute("aria-hidden", "true");

  const nameEl = document.createElement("h2");
  nameEl.className = "card-name";
  nameEl.dataset.fullText = product.name;
  nameEl.textContent = product.name;
  if (product.name.length > CARD_TEXT_MAX_LENGTH) {
    nameEl.title = product.name;
  }

  const brandEl = document.createElement("span");
  brandEl.className = "card-brand";
  brandEl.dataset.fullText = product.brand;
  brandEl.textContent = product.brand;
  if (product.brand.length > CARD_TEXT_MAX_LENGTH) {
    brandEl.title = product.brand;
  }
  requestAnimationFrame(() => {
    fitEllipsis(nameEl);
    fitEllipsis(brandEl);
  });

  linkEl.append(placeholderEl, nameEl, brandEl);

  const dividerEl = document.createElement("div");
  dividerEl.className = "card-divider";
  dividerEl.setAttribute("aria-hidden", "true");

  const priceEl = document.createElement("div");
  priceEl.className = "card-price";

  const pillsEl = document.createElement("div");
  pillsEl.className = "pills";
  pillsEl.setAttribute("role", "group");
  pillsEl.setAttribute("aria-label", `Opções de volume para ${product.name}`);

  const addBtn = document.createElement("button");
  addBtn.className = "card-add";
  addBtn.type = "button";
  addBtn.textContent = "+ Adicionar a sacola";

  const rows = [];
  for (let i = 0; i < SIZES.length; i += PILLS_PER_ROW) {
    const row = document.createElement("div");
    row.className = "pills-row";
    pillsEl.appendChild(row);
    rows.push(row);
  }

  const pillButtons = SIZES.map((size, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pill";
    if (size === "Frasco") btn.hidden = true;
    btn.dataset.size = size;
    btn.textContent = size;
    btn.addEventListener("click", () => {
      selectedSize = size;
      updateCard();
    });
    rows[Math.floor(index / PILLS_PER_ROW)].appendChild(btn);
    return btn;
  });

  function updateCard() {
    setCardPriceContent(priceEl, product, selectedSize);
    linkEl.href = `produto.html?id=${encodeURIComponent(product.id)}&tam=${encodeURIComponent(selectedSize)}`;
    addBtn.setAttribute("aria-label", `Adicionar ${product.name} (${selectedSize}) à sacola`);
    pillButtons.forEach((btn) => {
      const isSelected = btn.dataset.size === selectedSize;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
    });
  }

  addBtn.addEventListener("click", () => {
    addToCart(product.id, selectedSize);
    updateBagCounter();
    openBag();
  });

  updateCard();
  card.append(linkEl, dividerEl, priceEl, pillsEl, addBtn);
  return card;
}

function initHomePage() {
  const gridEl = document.getElementById("product-grid");
  if (!gridEl || !Array.isArray(HOME_CARDS)) return;

  const fragment = document.createDocumentFragment();
  HOME_CARDS.forEach((entry) => {
    const cardEl = renderCard(entry);
    if (cardEl) fragment.appendChild(cardEl);
  });
  gridEl.replaceChildren(fragment);

  const homeScrollLinks = document.querySelectorAll(
    ".header .logo[href='index.html'], .footer a[href='index.html']"
  );
  homeScrollLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  const backToTopBtn = document.getElementById("back-to-top");
  if (backToTopBtn) {
    const footerEl = document.querySelector(".footer");
    const toggleBackToTop = () => {
      backToTopBtn.classList.toggle("is-visible", window.scrollY > 200);
      if (footerEl) {
        const overlap = window.innerHeight - footerEl.getBoundingClientRect().top;
        backToTopBtn.style.bottom = overlap > 0 ? `${overlap + 20}px` : "20px";
      }
    };
    window.addEventListener("scroll", toggleBackToTop, { passive: true });
    window.addEventListener("resize", toggleBackToTop, { passive: true });
    toggleBackToTop();

    backToTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
}

/* ---------- Product Detail Page ---------- */
function formatYieldDescription(size) {
  if (size === "Frasco") {
    return "Frasco original com volume restante.";
  }
  const ml = Number.parseInt(size, 10);
  if (!Number.isFinite(ml) || ml <= 0) {
    return "";
  }
  return `Rende de ${Math.round(ml * 12.5)} a ${ml * 15} borrifadas.`;
}

function initProductPage() {
  const nameEl = document.getElementById("product-name");
  if (!nameEl) return;

  const brandEl = document.getElementById("product-brand");
  const priceEl = document.getElementById("product-price");
  const yieldEl = document.getElementById("product-yield");
  const pillsEl = document.getElementById("pills");
  const addBtn = document.getElementById("add-to-bag");
  const backLink = document.getElementById("product-back");

  const params = new URLSearchParams(location.search);
  const product = getProductById(params.get("id")) || getFallbackProduct();
  if (!product) return;

  const requestedSize = params.get("tam");
  let selectedSize = isValidSize(product, requestedSize) ? requestedSize : SIZES[0];

  document.title = `FAROL — ${product.name}`;
  nameEl.textContent = product.name;
  brandEl.textContent = product.brand;

  const fragment = document.createDocumentFragment();
  const pillButtons = SIZES.map((size) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pill";
    if (size === "Frasco") btn.hidden = true;
    btn.dataset.size = size;
    btn.textContent = size;
    btn.addEventListener("click", () => {
      selectedSize = size;
      updateProductView();
    });
    fragment.appendChild(btn);
    return btn;
  });
  pillsEl.replaceChildren(fragment);

  function updateProductView() {
    const price = product.prices[selectedSize];
    priceEl.textContent = price === null ? "Sob consulta" : formatPrice(price);
    yieldEl.textContent = formatYieldDescription(selectedSize);

    pillButtons.forEach((btn) => {
      const isSelected = btn.dataset.size === selectedSize;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
    });
  }

  addBtn.addEventListener("click", () => {
    addToCart(product.id, selectedSize);
    updateBagCounter();
    openBag();
  });

  backLink.addEventListener("click", (e) => {
    if (history.length > 1 && document.referrer && document.referrer.startsWith(location.origin)) {
      e.preventDefault();
      history.back();
    }
  });

  updateProductView();
}

/* ---------- Global Listeners ---------- */
window.addEventListener("popstate", () => {
  const wasClosing = bagBackPending;
  bagBackPending = false;

  if (isBagHistoryEntry()) {
    if (wasClosing && !bagReopenRequested) {
      // Closing landed on a stale duplicate bag entry; keep going back.
      bagBackPending = true;
      history.back();
      return;
    }
    bagReopenRequested = false;
    bagHistoryPushed = true;
    showBagOverlay();
    return;
  }

  bagHistoryPushed = false;
  if (bagReopenRequested) {
    bagReopenRequested = false;
    showBagOverlay();
    pushBagHistoryEntry();
    return;
  }
  hideBagOverlay();
});

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && isBagOpen()) {
    closeBag();
  }
});

window.addEventListener("pageshow", (e) => {
  updateBagCounter();
  bagBackPending = false;
  bagReopenRequested = false;
  if (isBagHistoryEntry()) {
    // Keep UI in sync with the history entry (e.g. page reloaded without bfcache).
    bagHistoryPushed = true;
    if (!isBagOpen()) showBagOverlay({ focusClose: false });
  } else {
    bagHistoryPushed = false;
    hideBagOverlay({ restoreFocus: false });
  }
  if (e.persisted) {
    syncAnnouncementTracks({ seekRunning: true });
  }
});

document.addEventListener("DOMContentLoaded", () => {
  updateBagCounter();
  const bagButton = document.getElementById("bag-button");
  if (bagButton) {
    bagButton.addEventListener("click", openBag);
  }
  initHomePage();
  initProductPage();
});
