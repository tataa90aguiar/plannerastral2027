(function () {
  "use strict";

  var cfg = window.TEARTE_CONFIG || {};
  var currentPrice = typeof cfg.PRICE_USD === "number" ? cfg.PRICE_USD : 12;

  // 1. Real verified January 2027 data (matching The_2027_Sky_TEARTE_US_Eastern_EST_EDT.ics)
  var PREVIEW_DAYS = {
    "01": {
      badge: "Example 1 • Daily Moon (all-day)",
      title: "☽ Moon in Libra → Scorpio (5:16 AM)",
      date: "Friday, January 1, 2027 • All day (US Eastern example)",
      body:
        "♎ Until 5:16 AM EST — Moon in Libra (Air)\n" +
        "✦ Reading: The Moon in Libra seeks balance, mutual listening, and grace in form and relationship.\n\n" +
        "♏ From 5:16 AM EST — Moon in Scorpio (Water)\n" +
        "✦ Reading: The Moon in Scorpio sharpens perception of what moves beneath the surface and asks for honest devotion to what truly matters.\n" +
        "✦ Practice: Supportive for deep research, conscious endings, candid conversations, and concentrated focus.\n" +
        "✦ Daily question: What do you already know has shifted inside, even as you try to keep it the same on the outside?"
    },
    "07": {
      badge: "Example 2 • Exact-time transits (3:53 AM & 3:24 PM EST)",
      title: "♀ Venus enters Sagittarius (3:53 AM)  •  🌑 New Moon in Capricorn (3:24 PM)",
      date: "Thursday, January 7, 2027 • Exact UTC time (auto-converted to your timezone)",
      body:
        "🌑 New Moon at 17°18' Capricorn — 3:24 PM EST (20:24 UTC)\n" +
        "✦ Symbolic function: The Guardian (Moon — \"I feel\") in Capricorn (\"I build / I achieve\") • Opening of a lunar cycle.\n" +
        "✦ Symbolic reading: The first New Moon of the year asks feeling to find ground, structure, and commitment.\n" +
        "✦ Potential & challenge: Potential: planting intentions with responsibility and long-term realism. Challenge: rigidity or harsh self-pressure right out of the gate.\n" +
        "✦ Reflection question: Which intention deserves not only your enthusiasm, but your consistency?\n\n" +
        "♀ Venus enters Sagittarius — 3:53 AM EST (08:53 UTC)\n" +
        "✦ Symbolic function: The Muse (Venus — \"I love\") enters Sagittarius (\"I expand / I explore\") • Direct Motion."
    },
    "10": {
      badge: "Example 3 • Daily Moon + Exact transit (7:59 AM EST)",
      title: "☽ Moon in Aquarius (all-day)  •  ♂ Mars stations Retrograde in Virgo (7:59 AM)",
      date: "Sunday, January 10, 2027 • Exact UTC time (auto-converted to your timezone)",
      body:
        "♂ Mars stations Retrograde at 10°26' Virgo — 7:59 AM EST (12:59 UTC)\n" +
        "✦ Symbolic function: The Warrior (Mars — \"I act\") in Virgo (\"I analyze / I organize\") • Retrograde Station.\n" +
        "✦ Symbolic reading: The drive to act and conquer turns inward within the realm of method and detail.\n" +
        "✦ Potential & challenge: Potential: trimming rework, refining routines, and setting practical boundaries with precision. Challenge: paralyzing self-criticism or impatience over small flaws.\n" +
        "✦ Reflection question: Where is pushing harder hiding the real need to adjust the method?\n\n" +
        "♒ Moon in Aquarius (all-day)\n" +
        "✦ Daily question: Which habit can you reinvent today instead of repeating it purely out of routine?"
    },
    "22": {
      badge: "Example 4 • Moon shift (3:45 AM) + Full Moon (7:17 AM EST)",
      title: "🌕 Full Moon in Leo (7:17 AM)  •  ☽ Moon in Cancer → Leo (3:45 AM)",
      date: "Friday, January 22, 2027 • Exact UTC time (auto-converted to your timezone)",
      body:
        "🌕 Full Moon at 02°14' Leo — 7:17 AM EST (12:17 UTC)\n" +
        "✦ Symbolic function: The Guardian (Moon — \"I feel\") in Leo (\"I shine / I create\") • Full Moon phase.\n" +
        "✦ Symbolic reading: The Full Moon lights up the axis of creative expression: self-care passes through owning your value and creating with truth.\n" +
        "✦ Potential & challenge: Potential: celebrating real progress with generosity and creative presence. Challenge: leaning on outside applause or dramatizing friction.\n" +
        "✦ Reflection question: What in you is asking for room to shine with more authenticity and less armor?"
    }
  };

  function renderPreview(dayKey) {
    var display = document.getElementById("gcal-display");
    var data = PREVIEW_DAYS[dayKey];
    if (!display || !data) return;

    display.innerHTML =
      '<div class="gcal-meta">' +
        '<span class="gcal-pill">' + data.badge + '</span>' +
        '<span class="gcal-calname">Calendar: The 2027 Sky — TEARTE</span>' +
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

  // 2. Capture and persist UTMs + optional Hotmart coupon
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "src", "sck", "coupon", "offDiscount"];
  function getStoredParams() {
    var saved = {};
    try {
      saved = JSON.parse(sessionStorage.getItem("tearte_en_utms") || "{}");
    } catch (e) {
      saved = {};
    }
    var search = new URLSearchParams(window.location.search);
    UTM_KEYS.forEach(function (k) {
      var val = search.get(k);
      if (val) saved[k] = val;
    });
    try {
      sessionStorage.setItem("tearte_en_utms", JSON.stringify(saved));
    } catch (e) {}
    return saved;
  }

  var params = getStoredParams();
  var activeCoupon = (params.coupon || params.offDiscount || "").trim().toUpperCase();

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

  // 3. Optional Meta Pixel and GA4 loading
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
      content_name: "The 2027 Sky - Digital Astrological Planner (EN)",
      value: currentPrice,
      currency: "USD"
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

  // 4. CTA button wiring (scroll smoothly to #waitlist while CHECKOUT_URL is blank)
  var ctaButtons = document.querySelectorAll(".js-checkout-cta");
  ctaButtons.forEach(function (btn) {
    var origin = btn.getAttribute("data-cta") || "cta";
    if (cfg.CHECKOUT_URL) {
      btn.setAttribute("href", buildCheckoutUrl(cfg.CHECKOUT_URL, origin));
      btn.setAttribute("target", "_blank");
      btn.setAttribute("rel", "noopener noreferrer");
    }

    btn.addEventListener("click", function (ev) {
      if (cfg.CHECKOUT_URL) {
        if (typeof window.fbq === "function") {
          window.fbq("track", "InitiateCheckout", { value: currentPrice, currency: "USD" });
        }
        if (typeof window.gtag === "function") {
          window.gtag("event", "begin_checkout", { value: currentPrice, currency: "USD", cta_origin: origin });
        }
      } else {
        ev.preventDefault();
        var wl = document.getElementById("waitlist");
        if (wl) {
          wl.scrollIntoView({ behavior: "smooth", block: "center" });
          var emailInput = document.getElementById("EMAIL");
          if (emailInput) setTimeout(function () { emailInput.focus(); }, 400);
        }
      }
    });
  });

  // 5. Waitlist Brevo form wiring + analytics
  var wlForm = document.getElementById("tearte-waitlist-form");
  if (wlForm) {
    if (cfg.WAITLIST_FORM_ACTION) {
      wlForm.setAttribute("action", cfg.WAITLIST_FORM_ACTION);
    }
    wlForm.addEventListener("submit", function () {
      if (typeof window.fbq === "function") {
        window.fbq("track", "Lead", { content_name: "The 2027 Sky EN Waitlist" });
      }
      if (typeof window.gtag === "function") {
        window.gtag("event", "waitlist_signup", { language: "en", list: "waitlist_2027_sky_en" });
      }
    });
  }
})();
