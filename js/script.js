/* =========================================================
   BellaBeauty — Interacciones de la tienda
   Carrito, filtros, navegación, favoritos y newsletter
   ========================================================= */

(() => {
  'use strict';

  /* ---------- Utilidades ---------- */
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  const euro = new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
  });

  const FREE_SHIPPING = 45;
  const STORAGE_KEY = 'bellabeauty-cart-v1';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const toast = $('#toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2800);
  }

  /* ---------- Catálogo a partir del HTML ---------- */
  const catalog = {};

  $$('.product-card').forEach((card) => {
    catalog[card.dataset.id] = {
      id: card.dataset.id,
      name: card.dataset.name,
      price: parseFloat(card.dataset.price),
      category: card.dataset.category,
      accent: getComputedStyle(card).getPropertyValue('--accent') || '',
      art: card.querySelector('.product-art')?.outerHTML || '',
    };
  });

  catalog['set-ritual'] = {
    id: 'set-ritual',
    name: 'Set Petal Glow',
    price: 64.9,
    category: 'sets',
    art: '',
  };

  /* Icono compacto para las líneas del carrito */
  const cartIcons = {
    labios: `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="24" y="30" width="16" height="24" rx="4" fill="#f7d6df"/><path d="M27 30V22c0-6 2-10 5-12 2 2 3 6 3 10v10z" fill="#c95b7e"/></svg>`,
    ojos: `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="12" y="22" width="40" height="26" rx="6" fill="#f4d4df"/><rect x="17" y="27" width="30" height="8" rx="3" fill="#e3b4c5"/><circle cx="22" cy="41" r="3" fill="#b87490"/><circle cx="31" cy="41" r="3" fill="#cb8ea7"/><circle cx="40" cy="41" r="3" fill="#a96580"/></svg>`,
    rostro: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="34" r="17" fill="#f6d3dd"/><circle cx="32" cy="34" r="11" fill="#e59db4"/><path d="M25 28c4-5 11-6 15-3" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".6"/></svg>`,
    brochas: `<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(16 32 32)"><rect x="29" y="26" width="6" height="26" rx="3" fill="#e7b7c6"/><rect x="27" y="22" width="10" height="6" rx="2" fill="#c9a24b"/><path d="M28 22c-2-10 1-17 4-19 3 2 6 9 4 19z" fill="#8c5a6b"/></g></svg>`,
    sets: `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="12" y="30" width="40" height="22" rx="4" fill="#f3cdd8"/><rect x="12" y="30" width="40" height="6" rx="3" fill="#e3a8bb"/><path d="M32 30c-5 0-9-3-9-7 4-1 8 1 9 5 1-4 5-6 9-5 0 4-4 7-9 7z" fill="#b3546f"/></svg>`,
  };

  function getCartIcon(category) {
    return cartIcons[category] || cartIcons.rostro;
  }

  /* ---------- Estado del carrito ---------- */
  let cart = loadCart();

  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((item) => item && catalog[item.id] && Number.isInteger(item.qty) && item.qty > 0)
        .map((item) => ({ id: item.id, qty: Math.min(item.qty, 20) }));
    } catch (error) {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch (error) {
      /* Almacenamiento no disponible: la compra sigue funcionando en memoria */
    }
  }

  const cartDrawer = $('#cart-drawer');
  const cartBackdrop = $('#cart-backdrop');
  const cartOpenBtn = $('#cart-open');
  const cartCloseBtn = $('#cart-close');
  const cartItemsEl = $('#cart-items');
  const cartCountEl = $('#cart-count');
  const cartHeadCount = $('#cart-head-count');
  const cartTotalEl = $('#cart-total');
  const shippingText = $('#shipping-text');
  const shippingBar = $('.shipping-bar');
  const shippingProgress = $('#shipping-progress');
  const checkoutBtn = $('#checkout-btn');
  const emptyMarkup = cartItemsEl.innerHTML;
  let lastFocused = null;
  let closeTimer = null;

  function cartTotals() {
    return cart.reduce((acc, item) => {
      const product = catalog[item.id];
      if (!product) return acc;
      acc.units += item.qty;
      acc.total += product.price * item.qty;
      return acc;
    }, { units: 0, total: 0 });
  }

  function renderCart(animateBadge = false) {
    const { units, total } = cartTotals();

    cartCountEl.textContent = units;
    cartHeadCount.textContent = `(${units})`;
    cartTotalEl.textContent = euro.format(total);

    if (animateBadge) {
      cartCountEl.classList.remove('is-bumping');
      void cartCountEl.offsetWidth;
      cartCountEl.classList.add('is-bumping');
    }

    const remaining = Math.max(0, FREE_SHIPPING - total);
    if (remaining <= 0) {
      shippingText.textContent = '¡Genial! Tu envío es gratis.';
    } else if (total === 0) {
      shippingText.textContent = `Te faltan ${euro.format(FREE_SHIPPING)} para el envío gratis.`;
    } else {
      shippingText.textContent = `Te faltan ${euro.format(remaining)} para el envío gratis.`;
    }

    const progress = Math.min(100, (total / FREE_SHIPPING) * 100);
    shippingProgress.style.width = `${progress}%`;
    shippingBar.setAttribute('aria-valuenow', Math.min(total, FREE_SHIPPING).toFixed(2));

    if (cart.length === 0) {
      cartItemsEl.innerHTML = emptyMarkup;
    } else {
      cartItemsEl.innerHTML = cart.map((item) => {
        const product = catalog[item.id];
        const lineTotal = euro.format(product.price * item.qty);
        return `
          <article class="cart-item" data-line="${product.id}">
            <div class="cart-item-media">${product.art || getCartIcon(product.category)}</div>
            <div class="cart-item-info">
              <strong>${product.name}</strong>
              <span>${euro.format(product.price)} · unidad</span>
              <p class="cart-item-price">${lineTotal}</p>
            </div>
            <div class="cart-item-right">
              <button class="cart-remove" type="button" data-remove="${product.id}" aria-label="Quitar ${product.name} de la bolsa">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
              </button>
              <div class="qty" role="group" aria-label="Cantidad de ${product.name}">
                <button type="button" data-qty="-1" data-id="${product.id}" aria-label="Quitar una unidad de ${product.name}">−</button>
                <span aria-live="polite">${item.qty}</span>
                <button type="button" data-qty="1" data-id="${product.id}" aria-label="Añadir una unidad de ${product.name}">+</button>
              </div>
            </div>
          </article>`;
      }).join('');
    }

    saveCart();
  }

  function addToCart(id, quantity = 1) {
    if (!catalog[id]) return;
    const existing = cart.find((item) => item.id === id);
    if (existing) {
      existing.qty = Math.min(existing.qty + quantity, 20);
    } else {
      cart.push({ id, qty: quantity });
    }
    renderCart(true);
    showToast(`${catalog[id].name} se ha añadido a tu bolsa.`);
  }

  function changeQty(id, delta) {
    const item = cart.find((entry) => entry.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      cart = cart.filter((entry) => entry.id !== id);
    } else {
      item.qty = Math.min(item.qty, 20);
    }
    renderCart();
  }

  function removeItem(id) {
    const product = catalog[id];
    cart = cart.filter((item) => item.id !== id);
    renderCart();
    if (product) showToast(`${product.name} se ha quitado de tu bolsa.`);
  }

  /* ---------- Abrir / cerrar la bolsa ---------- */
  function openCart() {
    window.clearTimeout(closeTimer);
    lastFocused = document.activeElement;
    cartBackdrop.hidden = false;
    cartDrawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    cartOpenBtn.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => {
      cartBackdrop.classList.add('is-visible');
      cartDrawer.classList.add('is-open');
    });
    window.setTimeout(() => cartCloseBtn.focus(), 120);
  }

  function closeCart() {
    if (!cartDrawer.classList.contains('is-open')) return;
    cartDrawer.classList.remove('is-open');
    cartBackdrop.classList.remove('is-visible');
    cartDrawer.setAttribute('aria-hidden', 'true');
    cartOpenBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('is-locked');
    closeTimer = window.setTimeout(() => {
      cartBackdrop.hidden = true;
      if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    }, 360);
  }

  cartOpenBtn?.addEventListener('click', openCart);
  cartCloseBtn?.addEventListener('click', closeCart);
  cartBackdrop?.addEventListener('click', closeCart);
  $('#cart-empty-btn')?.addEventListener('click', () => {
    closeCart();
    $('#productos')?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeCart();
      closeMenu();
    }

    if (event.key !== 'Tab' || !cartDrawer.classList.contains('is-open')) return;
    const focusable = $$('button:not([disabled]), a[href], input, [tabindex]:not([tabindex="-1"])', cartDrawer)
      .filter((el) => el.offsetParent !== null);
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  /* Delegación de eventos del carrito */
  cartItemsEl.addEventListener('click', (event) => {
    const removeId = event.target.closest('[data-remove]')?.dataset.remove;
    if (removeId) {
      removeItem(removeId);
      return;
    }

    const qtyBtn = event.target.closest('[data-qty]');
    if (qtyBtn) {
      changeQty(qtyBtn.dataset.id, Number(qtyBtn.dataset.qty));
      return;
    }

    if (event.target.closest('#cart-empty-btn')) {
      closeCart();
      $('#productos')?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  });

  checkoutBtn?.addEventListener('click', () => {
    if (cart.length === 0) {
      showToast('Añade algún producto antes de finalizar la compra.');
      return;
    }
    showToast('¡Gracias por tu compra! El pago es una demo en esta versión.');
  });

  /* ---------- Botones "Añadir" ---------- */
  document.addEventListener('click', (event) => {
    const addBtn = event.target.closest('[data-add]');
    if (!addBtn) return;

    addToCart(addBtn.dataset.add);

    if (addBtn.classList.contains('add-to-cart')) {
      const label = addBtn.querySelector('span');
      const original = label.textContent;
      addBtn.classList.add('is-added');
      label.textContent = 'Añadido ✓';
      window.setTimeout(() => {
        addBtn.classList.remove('is-added');
        label.textContent = original;
      }, 1400);
    }
  });

  /* ---------- Favoritos ---------- */
  document.addEventListener('click', (event) => {
    const wish = event.target.closest('.wishlist');
    if (!wish) return;
    const pressed = wish.getAttribute('aria-pressed') === 'true';
    wish.setAttribute('aria-pressed', String(!pressed));
    showToast(pressed ? 'Eliminado de tus favoritos.' : 'Añadido a tus favoritos ♡');
  });

  /* ---------- Filtros de producto ---------- */
  const filterButtons = $$('.filter');
  const cards = $$('.product-card');
  const resultsNote = $('#results-note');
  const filterLabels = {
    todos: 'todos los productos',
    labios: 'labios',
    ojos: 'ojos',
    rostro: 'rostro',
    brochas: 'brochas',
  };

  function applyFilter(filter) {
    let visible = 0;

    cards.forEach((card) => {
      const match = filter === 'todos' || card.dataset.category === filter;
      card.classList.toggle('is-hidden', !match);
      if (match) visible += 1;
    });

    filterButtons.forEach((button) => {
      const active = button.dataset.filter === filter;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });

    if (resultsNote) {
      resultsNote.textContent = `Mostrando ${visible} productos de ${filterLabels[filter] || 'la tienda'}.`;
    }
  }

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => applyFilter(button.dataset.filter));
  });

  $$('[data-filter-link]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      applyFilter(link.dataset.filterLink);
      $('#productos')?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
  });

  /* ---------- Menú móvil ---------- */
  const menuToggle = $('#menu-toggle');
  const mainNav = $('#main-nav');

  function closeMenu() {
    if (!menuToggle || !mainNav) return;
    menuToggle.classList.remove('is-active');
    mainNav.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Abrir el menú');
  }

  menuToggle?.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('is-open');
    menuToggle.classList.toggle('is-active', isOpen);
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Cerrar el menú' : 'Abrir el menú');
  });

  $$('#main-nav a').forEach((link) => link.addEventListener('click', closeMenu));

  /* ---------- Newsletter ---------- */
  const newsletterForm = $('#newsletter-form');
  const emailInput = $('#email');
  const newsletterMessage = $('#newsletter-message');

  newsletterForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const email = emailInput.value.trim();
    const valid = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email);

    newsletterMessage.classList.remove('is-error', 'is-success');

    if (!valid) {
      newsletterMessage.textContent = 'Escribe un correo válido para recibir tu descuento.';
      newsletterMessage.classList.add('is-error');
      emailInput.setAttribute('aria-invalid', 'true');
      emailInput.focus();
      return;
    }

    emailInput.removeAttribute('aria-invalid');
    newsletterMessage.textContent = '¡Bienvenida al Club Bella! Revisa tu correo para conseguir el 10 %.';
    newsletterMessage.classList.add('is-success');
    newsletterForm.reset();
    showToast('Suscripción confirmada. ¡Disfruta de tu 10 %!');
  });

  /* ---------- Header con scroll ---------- */
  const header = $('.site-header');
  const onScroll = () => {
    header?.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Animaciones de entrada ---------- */
  const revealEls = $$('.reveal');

  if (!('IntersectionObserver' in window) || prefersReducedMotion) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    revealEls.forEach((el) => observer.observe(el));
  }

  /* ---------- Año del footer ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Inicialización ---------- */
  renderCart();
})();
