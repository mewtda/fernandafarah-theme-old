/*
 * Favoritos (bandeirinha dos cards) ligados à conta da cliente.
 * O tema guarda a lista no navegador (localStorage "milano__wishlist-items"). Com a cliente logada, este script
 * sincroniza a lista com o ConvertriaCRM, para ela reencontrar os favoritos em outro aparelho:
 *  - ao carregar: junta o que está no navegador com o que está salvo na conta (merge) e atualiza a tela;
 *  - a cada favoritar/desfavoritar: a lista do navegador passa a ser a salva (replace).
 * Ao sair da conta, os favoritos dela saem deste navegador.
 */
(() => {
  const KEY = "milano__wishlist-items";
  const OWNER = "ff_wishlist_owner";
  const cfg = window.ffWishlist || {};
  const rawSet = Storage.prototype.setItem;

  const read = () => {
    try {
      const ids = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(ids) ? ids.map(String) : [];
    } catch (_) {
      return [];
    }
  };
  const write = (ids) => rawSet.call(localStorage, KEY, JSON.stringify(ids));
  const done = () => {
    cfg.pending = false;
    document.dispatchEvent(new CustomEvent("ff:wishlist:synced", { detail: { ids: read() } }));
  };
  const refresh = () => {
    const ids = read();
    document.querySelectorAll("button-wishlist[data-product-id]").forEach((button) => {
      button.classList.toggle("active", ids.includes(button.dataset.productId));
    });
    if (window.wishlistHeader) window.wishlistHeader.init();
  };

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

  const send = (mode, ids) =>
    fetch(cfg.api, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shop: cfg.shop, customer_id: cfg.customerId, signature: cfg.signature, mode, ids }),
      keepalive: true,
    }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`wishlist ${r.status}`))));

  // qualquer gravação da lista pelo tema (card, página de favoritos, mini carrinho) vai para a conta
  let synced = false;
  let timer;
  Storage.prototype.setItem = function (key, value) {
    rawSet.call(this, key, value);
    if (synced && this === localStorage && key === KEY) {
      clearTimeout(timer);
      timer = setTimeout(() => send("replace", read()).catch(() => {}), 300);
    }
  };

  // mesmo dono neste navegador: a conta manda (pode ter mudado em outro aparelho); senão, junta as duas
  const sameOwner = localStorage.getItem(OWNER) === String(cfg.customerId);
  send("merge", sameOwner ? [] : read())
    .then(({ ids }) => {
      write(ids.map(String));
      rawSet.call(localStorage, OWNER, String(cfg.customerId));
      synced = true;
      refresh();
    })
    .catch(() => {})
    .finally(done);
})();
