/* OASIS LOOK — sliders (Swiper do tema) + reveal ao rolar + top bar rotativa */
(function () {
  var io = 'IntersectionObserver' in window
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
        });
      }, { threshold: 0.15 })
    : null;

  function initReveal(root) {
    root.querySelectorAll('.oa-reveal:not(.is-in)').forEach(function (el) {
      io ? io.observe(el) : el.classList.add('is-in');
    });
  }

  function initSliders(root) {
    if (typeof window.Swiper === 'undefined') return false;
    root.querySelectorAll('[data-oa-swiper]').forEach(function (el) {
      if (el.swiper) el.swiper.destroy(true, true);
      var cfg = {};
      try { cfg = JSON.parse(el.getAttribute('data-oa-swiper') || '{}'); } catch (e) {}
      var wrap = el.closest('[data-oa-slider]') || el.parentElement;
      var opts = {
        loop: !!cfg.loop,
        speed: cfg.speed || 700,
        slidesPerView: cfg.mobile || 1,
        spaceBetween: cfg.gapMobile != null ? cfg.gapMobile : 8,
        navigation: { prevEl: wrap.querySelector('.oa-arrow--prev'), nextEl: wrap.querySelector('.oa-arrow--next') },
        pagination: { el: wrap.querySelector('.oa-dots'), clickable: true },
        centeredSlides: !!cfg.centerMobile,
        watchSlidesProgress: true,
        breakpoints: {
          990: { slidesPerView: cfg.desktop || 1, spaceBetween: cfg.gap != null ? cfg.gap : 16, centeredSlides: false }
        }
      };
      if (cfg.fade) { opts.effect = 'fade'; opts.fadeEffect = { crossFade: true }; }
      if (cfg.autoplay) opts.autoplay = { delay: cfg.autoplay * 1000, disableOnInteraction: false, pauseOnMouseEnter: true };
      new window.Swiper(el, opts);
    });
    return true;
  }

  function initTopbar(root) {
    root.querySelectorAll('[data-oa-topbar]').forEach(function (bar) {
      var msgs = bar.querySelectorAll('.oa-topbar__msg');
      if (bar._oaTimer) clearInterval(bar._oaTimer);
      if (msgs.length < 2) return;
      var i = 0, every = (parseInt(bar.getAttribute('data-every'), 10) || 4) * 1000;
      bar._oaTimer = setInterval(function () {
        msgs[i].classList.remove('is-active');
        i = (i + 1) % msgs.length;
        msgs[i].classList.add('is-active');
      }, every);
    });
  }

  function initFooter(root) {
    var mobile = window.matchMedia('(max-width: 989px)').matches;
    root.querySelectorAll('.oa-footer__acc').forEach(function (d) {
      if (mobile) d.removeAttribute('open'); else d.setAttribute('open', '');
    });
  }

  // vídeos das seções Oasis: garante play quando visível (alguns scripts/navegadores seguram o autoplay)
  var vio = 'IntersectionObserver' in window
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var v = e.target;
          if (e.isIntersecting) { v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
          else { v.pause(); }
        });
      }, { threshold: 0.2 })
    : null;
  function initVideos(root) {
    root.querySelectorAll('.oa video').forEach(function (v) {
      v.muted = true; v.setAttribute('playsinline', '');
      if (vio) vio.observe(v); else { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    });
  }

  // Coleção: botão FILTRAR flutuante no canto inferior esquerdo quando a barra sai da tela
  function initFloatFilter() {
    var original = document.querySelector('.sec__collection-main btn-filter');
    var bar = original && (original.closest('.toolbar-products') || original);
    var old = document.querySelector('.oa-float-filter');
    if (old) old.remove();
    if (!original || !('IntersectionObserver' in window)) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'oa-float-filter';
    btn.setAttribute('aria-label', 'Abrir filtros');
    btn.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M4 8h8M6 12h4" stroke="currentColor" stroke-width="1.2" fill="none" stroke-linecap="round"/></svg><span>Filtrar</span>';
    btn.addEventListener('click', function () { original.click(); });
    document.body.appendChild(btn);
    var started = false;
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        // só mostra depois que a barra passou para cima da tela (rolando para baixo)
        var passed = !e.isIntersecting && e.boundingClientRect.top < 0;
        btn.classList.toggle('is-visible', passed);
        started = true;
      });
    }, { threshold: 0 }).observe(bar);
  }

  // Cards com vídeo (metafield custom.video). O <video> fica num shadow DOM para que o
  // código de swatches do tema (que esconde/mostra qualquer <video> do card) não interfira.
  var cio = 'IntersectionObserver' in window
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var v = e.target.video;
          if (!v) return;
          if (e.isIntersecting) {
            if (!v.src && e.target.dataset.src) v.src = e.target.dataset.src;
            v.muted = true;
            var p = v.play(); if (p && p.catch) p.catch(function () {});
          } else if (!v.paused) { v.pause(); }
        });
      }, { rootMargin: '200px 0px', threshold: 0.1 })
    : null;
  if (window.customElements && !customElements.get('oa-card-video')) {
    customElements.define('oa-card-video', class extends HTMLElement {
      connectedCallback() {
        // o mesmo vídeo costuma estar nas versões de cor do mesmo modelo: mostra só no 1º card
        var src = this.dataset.src;
        var dup = Array.prototype.some.call(document.querySelectorAll('oa-card-video'), function (o) {
          return o !== this && o.dataset.src === src && o.video && !o.hasAttribute('data-dup');
        }, this);
        if (dup) { this.setAttribute('data-dup', ''); return; }
        if (!this.video) {
          var root = this.attachShadow({ mode: 'open' });
          root.innerHTML = '<style>:host{display:block}video{width:100%;height:100%;object-fit:cover;display:block}</style><video muted loop playsinline preload="none"></video>';
          this.video = root.querySelector('video');
          this.video.muted = true;
          var host = this;
          this.video.addEventListener('playing', function () { host.classList.add('is-playing'); });
        }
        if (cio) cio.observe(this);
        else { this.video.src = this.dataset.src; this.video.play().catch(function () {}); }
      }
      disconnectedCallback() { if (cio) cio.unobserve(this); }
    });
  }
  // ao escolher outra cor no card, mostra a foto da cor no lugar do vídeo
  document.addEventListener('click', function (e) {
    if (!e.isTrusted) return; // o tema dispara cliques sintéticos na cor ativa ao carregar
    var sw = e.target.closest && e.target.closest('.product__color-swatches--js');
    if (!sw) return;
    var card = sw.closest('.product-item');
    var v = card && card.querySelector('oa-card-video');
    if (v) { v.classList.add('is-off'); if (v.video) v.video.pause(); }
  }, true);

  // Produto: tocar em tamanho/cor não deve rolar a página. O clique no <label> foca o
  // radio escondido (visually-hidden) e o navegador rola até ele; aqui marcamos o radio
  // na mão, disparamos o change que o tema escuta e focamos sem rolar.
  document.addEventListener('click', function (e) {
    var label = e.target.closest && e.target.closest('label[for]');
    if (!label || !label.closest('variant-radios-detail .product-form__input')) return;
    var input = document.getElementById(label.htmlFor);
    if (!input || input.type !== 'radio') return;
    e.preventDefault();
    if (!input.checked) {
      input.checked = true;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    try { input.focus({ preventScroll: true }); } catch (err) {}
  });

  // Mobile: marca quando o usuário está rolando para baixo (os botões flutuantes somem)
  (function () {
    var lastY = window.scrollY, ticking = false, html = document.documentElement;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY, dy = y - lastY;
        if (y < 150) html.classList.remove('oa-scroll-down');
        else if (dy > 8) html.classList.add('oa-scroll-down');
        else if (dy < -8) html.classList.remove('oa-scroll-down');
        if (Math.abs(dy) > 8 || y < 150) lastY = y;
        ticking = false;
      });
    }, { passive: true });
  })();

  function initAll(root) {
    root = root || document;
    if (root === document) initFloatFilter();
    initFooter(root);
    initVideos(root);
    initReveal(root);
    initTopbar(root);
    if (!initSliders(root)) {
      var tries = 0;
      var t = setInterval(function () {
        if (initSliders(root) || ++tries > 50) clearInterval(t);
      }, 100);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { initAll(); });
  } else {
    initAll();
  }
  document.addEventListener('shopify:section:load', function (e) { initAll(e.target); });
})();
