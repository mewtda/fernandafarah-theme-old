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

  // Cards com vídeo (metafield custom.video): carrega e toca só quando visível
  var cio = 'IntersectionObserver' in window
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var v = e.target;
          if (e.isIntersecting) {
            if (!v.src && v.dataset.src) v.src = v.dataset.src;
            v.muted = true;
            var p = v.play(); if (p && p.catch) p.catch(function () {});
          } else if (!v.paused) { v.pause(); }
        });
      }, { rootMargin: '200px 0px', threshold: 0.1 })
    : null;
  function initCardVideos(root) {
    root.querySelectorAll('video.oa-card-video:not([data-oa])').forEach(function (v) {
      v.setAttribute('data-oa', '');
      v.addEventListener('playing', function () { v.classList.add('is-playing'); });
      if (cio) cio.observe(v); else { v.src = v.dataset.src; }
    });
  }
  document.addEventListener('oa:refresh-videos', function () { initCardVideos(document); });
  // ao escolher outra cor no card, mostra a foto da cor no lugar do vídeo
  document.addEventListener('click', function (e) {
    var sw = e.target.closest && e.target.closest('.product__color-swatches--js');
    if (!sw) return;
    var card = sw.closest('.product-item');
    var v = card && card.querySelector('video.oa-card-video');
    if (v) { v.classList.add('is-off'); v.pause(); }
  }, true);

  function initAll(root) {
    root = root || document;
    initCardVideos(root);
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
(function () {
  if (!('MutationObserver' in window)) return;
  var t;
  new MutationObserver(function () {
    clearTimeout(t);
    t = setTimeout(function () { document.dispatchEvent(new CustomEvent('oa:refresh-videos')); }, 150);
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
