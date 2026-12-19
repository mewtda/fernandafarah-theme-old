/*
 * Favoritos (bandeirinha dos cards) com o ConvertriaCRM.
 * O tema guarda a lista no navegador (localStorage "milano__wishlist-items"). Este script:
 *  - registra cada favoritar/desfavoritar (de qualquer visitante, com um id aleatório do navegador) para o
 *    relatório de Favoritos;
 *  - com a cliente logada, sincroniza a lista com a conta dela, para reencontrar os favoritos em outro aparelho:
 *    ao carregar junta navegador + conta (merge); a cada mudança, a lista do navegador passa a ser a salva (replace).
 * Ao sair da conta, os favoritos dela saem deste navegador.
 */
(() => {
  const KEY = "milano__wishlist-items";
  const OWNER = "ff_wishlist_owner";
  const VISITOR = "ff_wishlist_visitor";
  const cfg = window.ffWishlist || {};
  const rawSet = Storage.prototype.setItem;

  const parse = (value) => {
    try {
      const ids = JSON.parse(value);
      return Array.isArray(ids) ? ids.map(String) : [];
    } catch (_) {
      return [];
    }
  };
  const read = () => parse(localStorage.getItem(KEY));
  const write = (ids) => rawSet.call(localStorage, KEY, JSON.stringify(ids));
  const done = () => {
    cfg.pending = false;
    document.dispatchEvent(new CustomEvent("ff:wishlist:synced", { detail: { ids: read() } }));
  };
  // número na bandeirinha do topo (mesma bolinha da sacola); some quando não há favoritos
  const updateCount = () => {
    const count = read().length;
    document.querySelectorAll(".wishlist-count").forEach((el) => {
      el.textContent = count;
      el.classList.toggle("has-items", count > 0);
    });
  };
  const refresh = () => {
    const ids = read();
    document.querySelectorAll("button-wishlist[data-product-id]").forEach((button) => {
      button.classList.toggle("active", ids.includes(button.dataset.productId));
    });
    if (window.wishlistHeader) window.wishlistHeader.init();
    updateCount();
  };
  const post = (url, body) =>
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shop: cfg.shop, customer_id: cfg.customerId, signature: cfg.signature, ...body }),
      keepalive: true,
    });

  let visitor = localStorage.getItem(VISITOR);
  if (!visitor) {
    visitor = Math.random().toString(36).slice(2) + Date.now().toString(36);
    rawSet.call(localStorage, VISITOR, visitor);
  }

  // qualquer gravação da lista pelo tema (card, página de favoritos, mini carrinho): registra o que entrou e saiu
  // e, logada, leva a lista para a conta
  let synced = false;
  let timer;
  Storage.prototype.setItem = function (key, value) {
    const before = this === localStorage && key === KEY ? read() : null;
    rawSet.call(this, key, value);
    if (!before) return;

    const after = read();
    updateCount();
    if (cfg.eventApi) {
      after.filter((id) => !before.includes(id)).forEach((id) => post(cfg.eventApi, { kind: "add", product_id: id, visitor_id: visitor }).catch(() => {}));
      before.filter((id) => !after.includes(id)).forEach((id) => post(cfg.eventApi, { kind: "remove", product_id: id, visitor_id: visitor }).catch(() => {}));
    }
    if (synced) {
      clearTimeout(timer);
      timer = setTimeout(() => post(cfg.api, { mode: "replace", ids: read() }).catch(() => {}), 300);
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", updateCount);
  else updateCount();

  if (!cfg.customerId) {
    // saiu da conta: os favoritos eram dela, não ficam para quem usar o navegador depois
    if (localStorage.getItem(OWNER)) {
      localStorage.removeItem(OWNER);
      write([]);
      refresh();
    }
    return done();
  }
  if (!cfg.signature || !cfg.api) return done();

  // mesmo dono neste navegador: a conta manda (pode ter mudado em outro aparelho); senão, junta as duas
  const sameOwner = localStorage.getItem(OWNER) === String(cfg.customerId);
  post(cfg.api, { mode: "merge", ids: sameOwner ? [] : read() })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`wishlist ${r.status}`))))
    .then(({ ids }) => {
      write(ids.map(String));
      rawSet.call(localStorage, OWNER, String(cfg.customerId));
      synced = true;
      refresh();
    })
    .catch(() => {})
    .finally(done);
})();
