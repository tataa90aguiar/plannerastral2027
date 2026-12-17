(function () {
  "use strict";

  var cfg = window.TEARTE_CONFIG || {};

  // 1. Dados reais validados de Janeiro/2027 (extraídos do .ics oficial)
  var PREVIEW_DAYS = {
    "01": {
      badge: "Exemplo 1 • Lua diária (dia inteiro)",
      title: "☽ Lua em Libra → Escorpião (07h16)",
      date: "Sexta-feira, 1 de janeiro de 2027 • O dia todo",
      body:
        "♎ Até 07h16 — Lua em Libra (Ar)\n" +
        "✦ Leitura: A Lua em Libra busca equilíbrio, escuta mútua e beleza nas formas e relações.\n\n" +
        "♏ A partir das 07h16 — Lua em Escorpião (Água)\n" +
        "✦ Leitura: A Lua em Escorpião intensifica a percepção do que está abaixo da superfície e pede entrega honesta ao que importa.\n" +
        "✦ Prática: Bom para pesquisas profundas, encerramentos conscientes e foco concentrado.\n" +
        "✦ Pergunta do dia: O que você já sabe que mudou por dentro, mas ainda tenta manter igual por fora?"
    },
    "07": {
      badge: "Exemplo 2 • Eventos com horário real (05h53 e 17h24)",
      title: "♀ Vênus ingressa em Sagitário (05h53)  •  🌑 Lua Nova em Capricórnio (17h24)",
      date: "Quinta-feira, 7 de janeiro de 2027 • Horário real de Brasília",
      body:
        "🌑 Lua Nova a 17°18' de Capricórnio — 17h24\n" +
        "✦ Função e linguagem: A Guardiã (Lua — \"Eu sinto\") em Capricórnio (\"Eu construo / Eu realizo\") • Início de ciclo lunar.\n" +
        "✦ Leitura simbólica: A primeira Lua Nova do ano pede que o sentir encontre chão, estrutura e compromisso.\n" +
        "✦ Potencial e desafio: Potencial: plantar intenções com responsabilidade e realismo de longo prazo. Desafio: rigidez ou cobrança dura logo na largada.\n" +
        "✦ Pergunta de investigação: Que intenção merece não apenas o seu entusiasmo, mas a sua constância?\n\n" +
        "♀ Vênus ingressa em Sagitário — 05h53\n" +
        "✦ Função e linguagem: A Musa (Vênus — \"Eu amo\") ingressa em Sagitário (\"Eu expando / Eu exploro\")."
    },
    "10": {
      badge: "Exemplo 3 • Lua diária + Horário real (09h59)",
      title: "☽ Lua em Aquário (dia inteiro)  •  ♂ Marte inicia Retrogradação em Virgem (09h59)",
      date: "Domingo, 10 de janeiro de 2027 • Horário real de Brasília",
      body:
        "♂ Marte inicia Retrogradação a 10°26' de Virgem — 09h59\n" +
        "✦ Função e linguagem: O Guerreiro (Marte — \"Eu ajo\") em Virgem (\"Eu analiso / Eu organizo\") • Início de Retrogradação.\n" +
        "✦ Leitura simbólica: O impulso de ação e conquista recolhe-se para dentro no território do método e do detalhe.\n" +
        "✦ Potencial e desafio: Potencial: enxugar retrabalho e ajustar limites práticos com precisão. Desafio: autocrítica paralisante.\n" +
        "✦ Pergunta de investigação: Onde insistir na força está escondendo a necessidade de ajustar o método?\n\n" +
        "♒ Lua em Aquário (dia inteiro)\n" +
        "✦ Pergunta do dia: Que hábito você pode reinventar hoje em vez de repetir apenas por costume?"
    },
    "22": {
      badge: "Exemplo 4 • Virada lunar (05h45) + Lua Cheia (09h17)",
      title: "🌕 Lua Cheia em Leão (09h17)  •  ☽ Lua em Câncer → Leão (05h45)",
      date: "Sexta-feira, 22 de janeiro de 2027 • Horário real de Brasília",
      body:
        "🌕 Lua Cheia a 02°14' de Leão — 09h17\n" +
        "✦ Função e linguagem: A Guardiã (Lua — \"Eu sinto\") em Leão (\"Eu brilho / Eu crio\") • Fase Cheia.\n" +
        "✦ Leitura simbólica: A Lua Cheia ilumina o eixo da expressão autoral: o cuidado consigo passa por reconhecer o próprio valor e criar com verdade.\n" +
        "✦ Potencial e desafio: Potencial: celebrar avanços reais com generosidade e presença criativa. Desafio: depender de aplauso externo ou dramatizar atritos.\n" +
        "✦ Pergunta de investigação: O que em você pede espaço para brilhar com mais autenticidade e menos defesa?"
    }
  };

  function renderPreview(dayKey) {
    var display = document.getElementById("gcal-display");
    var data = PREVIEW_DAYS[dayKey];
    if (!display || !data) return;

    display.innerHTML =
      '<div class="gcal-meta">' +
        '<span class="gcal-pill">' + data.badge + '</span>' +
        '<span class="gcal-calname">Agenda: O Céu de 2027 — TearTe</span>' +
      '</div>' +
      '<h3 class="gcal-title">' + data.title + '</h3>' +
      '<p class="gcal-date">' + data.date + '</p>' +
      '<div class="gcal-body"></div>';

    display.querySelector(".gcal-body").textContent = data.body;
  }

  var tabs = document.querySelectorAll(".preview-tab");
  tabs.forEach(function (btn) {
    btn.addEventListener("click", function () {
      tabs.forEach(function (b) {
        b.classList.remove("is-active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("is-active");
      btn.setAttribute("aria-selected", "true");
      renderPreview(btn.getAttribute("data-day"));
    });
  });
  renderPreview("01");

  // 2. Captura e persistência de UTMs + Cupom VIP
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "src", "sck", "cupom", "offDiscount"];
  function getStoredParams() {
    var saved = {};
    try {
      saved = JSON.parse(sessionStorage.getItem("tearte_utms") || "{}");
    } catch (e) {
      saved = {};
    }
    var search = new URLSearchParams(window.location.search);
    UTM_KEYS.forEach(function (k) {
      var val = search.get(k);
      if (val) saved[k] = val;
    });
    try {
      sessionStorage.setItem("tearte_utms", JSON.stringify(saved));
    } catch (e) {}
    return saved;
  }

  var params = getStoredParams();
  var activeCoupon = (params.cupom || params.offDiscount || "").trim().toUpperCase();
  var isVip50 = activeCoupon === "PRIMEIRAS10";
  var currentPrice = isVip50 ? 22 : 44;

  // Ativa visual VIP de 50% OFF somente para quem chegar com ?cupom=PRIMEIRAS10
  if (isVip50) {
    var banner = document.getElementById("vip-banner");
    if (banner) banner.classList.add("is-visible");

    var heroPrice = document.querySelector(".js-hero-price");
    if (heroPrice) heroPrice.textContent = "R$ 22 • 50% OFF VIP";

    var strike = document.querySelector(".js-price-strike");
    if (strike) strike.classList.add("is-visible");

    var priceMain = document.querySelector(".js-price-main");
    if (priceMain) priceMain.textContent = "22";

    var priceNote = document.querySelector(".js-price-note");
    if (priceNote) priceNote.textContent = "Cupom PRIMEIRAS10 (50% OFF) aplicado • Válido para as 10 primeiras compradoras";

    var stickyLabel = document.querySelector(".js-sticky-label");
    if (stickyLabel) stickyLabel.textContent = "VIP 50% OFF";

    var stickyPrice = document.querySelector(".js-sticky-price");
    if (stickyPrice) stickyPrice.textContent = "R$ 22";
  }

  function buildCheckoutUrl(baseUrl, ctaOrigin) {
    var url = new URL(baseUrl);
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "src", "sck"].forEach(function (k) {
      if (params[k] && !url.searchParams.has(k)) {
        url.searchParams.set(k, params[k]);
      }
    });
    if (activeCoupon && !url.searchParams.has("offDiscount")) {
      url.searchParams.set("offDiscount", activeCoupon);
    }
    if (!url.searchParams.has("src") && params.utm_source) {
      var srcParts = [params.utm_source, params.utm_content || ctaOrigin].filter(Boolean);
      url.searchParams.set("src", srcParts.join("_"));
    }
    if (!url.searchParams.has("sck") && params.utm_campaign) {
      url.searchParams.set("sck", params.utm_campaign);
    }
    return url.toString();
  }

  // 3. Carregamento opcional de Meta Pixel e GA4
  if (cfg.META_PIXEL_ID) {
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = !0;
      n.version = "2.0";
      n.queue = [];
      t = b.createElement(e);
      t.async = !0;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", cfg.META_PIXEL_ID);
    window.fbq("track", "PageView");
    window.fbq("track", "ViewContent", {
      content_name: "O Céu de 2027 - Pré-venda",
      value: currentPrice,
      currency: "BRL"
    });
  }

  if (cfg.GA4_ID) {
    var gaScript = document.createElement("script");
    gaScript.async = true;
    gaScript.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(cfg.GA4_ID);
    document.head.appendChild(gaScript);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", cfg.GA4_ID);
  }

  // 4. Wiring dos botões de CTA
  var modal = document.getElementById("preview-modal");
  var closeModalBtn = document.getElementById("close-modal");
  if (closeModalBtn && modal) {
    closeModalBtn.addEventListener("click", function () {
      modal.classList.remove("is-open");
    });
    modal.addEventListener("click", function (ev) {
      if (ev.target === modal) modal.classList.remove("is-open");
    });
  }

  var ctaButtons = document.querySelectorAll(".js-checkout-cta");
  ctaButtons.forEach(function (btn) {
    var origin = btn.getAttribute("data-cta") || "cta";
    if (isVip50 && origin !== "mobile-sticky") {
      btn.textContent = "Garantir com 50% OFF — R$ 22";
    }
    if (cfg.CHECKOUT_URL) {
      btn.setAttribute("href", buildCheckoutUrl(cfg.CHECKOUT_URL, origin));
      btn.setAttribute("target", "_blank");
      btn.setAttribute("rel", "noopener noreferrer");
    }

    btn.addEventListener("click", function (ev) {
      if (typeof window.fbq === "function") {
        window.fbq("track", "InitiateCheckout", { value: currentPrice, currency: "BRL" });
      }
      if (typeof window.gtag === "function") {
        window.gtag("event", "begin_checkout", { value: currentPrice, currency: "BRL", cta_origin: origin });
      }
      if (!cfg.CHECKOUT_URL) {
        ev.preventDefault();
        if (modal) modal.classList.add("is-open");
      }
    });
  });
})();
