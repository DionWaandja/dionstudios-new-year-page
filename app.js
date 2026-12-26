(function () {
  "use strict";

  var cfg = (typeof CONFIG === "object" && CONFIG) ? CONFIG : {};

  /* Claim buttons open and reveal the claim form. */
  var claimSection = document.getElementById("claim-form");
  var claimButtons = document.querySelectorAll("[data-claim]");
  for (var i = 0; i < claimButtons.length; i++) {
    claimButtons[i].addEventListener("click", function (e) {
      if (!claimSection) return;
      e.preventDefault();
      claimSection.hidden = false;
      var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      claimSection.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
      var firstField = document.getElementById("cf-name");
      if (firstField) setTimeout(function () { firstField.focus({ preventScroll: true }); }, 80);
    });
  }

  /* Claim form. Sends the claim straight to the DionStudios studio endpoint,
     which saves it in the studio dashboard under "Offer claims". */
  var form = document.getElementById("claim-form-el");
  if (form) {
    var statusEl = document.getElementById("cf-status");
    var submitBtn = document.getElementById("cf-submit");
    var consentBox = document.getElementById("cf-consent");
    var sending = false;

    var setStatus = function (text, kind) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.className = "form-status" + (kind ? " " + kind : "");
    };
    var syncConsent = function () {
      if (submitBtn && consentBox) submitBtn.disabled = sending || !consentBox.checked;
    };
    if (consentBox) consentBox.addEventListener("change", syncConsent);
    syncConsent();

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sending) return;
      if (!form.checkValidity()) {
        if (form.reportValidity) form.reportValidity();
        return;
      }
      if (!consentBox || !consentBox.checked) {
        setStatus("Please tick the box to allow a reply by email.", "err");
        return;
      }
      sending = true;
      syncConsent();
      setStatus("Sending...", "");
      var payload = {
        name: (form.elements.name && form.elements.name.value) || "",
        email: (form.elements.email && form.elements.email.value) || "",
        company: (form.elements.company && form.elements.company.value) || "",
        message: (form.elements.message && form.elements.message.value) || "",
        consent: true,
        website: (form.elements.website && form.elements.website.value) || ""
      };
      fetch("https://www.dionstudios.org/api/offer-claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          return { ok: r.ok && d && d.ok, error: d && d.error };
        });
      }).then(function (res) {
        sending = false;
        if (res.ok) {
          form.reset();
          syncConsent();
          setStatus("Thank you. Your claim has been received. DionStudios will reply by email.", "ok");
        } else {
          syncConsent();
          setStatus(res.error || "Sorry, the message did not send. Please try again, or email info@dionstudios.org.", "err");
        }
      }).catch(function () {
        sending = false;
        syncConsent();
        setStatus("Sorry, the message did not send. Please check your connection and try again, or email info@dionstudios.org.", "err");
      });
    });
  }

  /* Bank details. All four filled = show them. Otherwise show the note. */
  var b = cfg.BANK || {};
  var rows = [
    ["Bank", b.BANK_NAME],
    ["Account name", b.ACCOUNT_NAME],
    ["Account number", b.ACCOUNT_NUMBER],
    ["Branch", b.BRANCH]
  ];
  var complete = rows.every(function (r) { return String(r[1] || "").trim() !== ""; });
  var box = document.getElementById("pay-details");
  if (complete && box) {
    var table = document.createElement("table");
    table.className = "pay-table";
    var tbody = document.createElement("tbody");
    rows.forEach(function (r) {
      var tr = document.createElement("tr");
      var th = document.createElement("th");
      th.scope = "row";
      th.textContent = r[0];
      var td = document.createElement("td");
      td.textContent = String(r[1]).trim();
      tr.appendChild(th);
      tr.appendChild(td);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    box.textContent = "";
    box.appendChild(table);
  }

  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();

/* Terms consent popup. Blocks the site until the visitor accepts.
   The choice is saved in localStorage with the terms version date. */
(function () {
  "use strict";
  var VERSION = "2026-12-24";
  var KEY = "dionstudios_terms_accepted";
  var popup = document.getElementById("consent");
  if (!popup) return;
  var path = window.location.pathname.replace(/\/+$/, "") || "/";
  if (path === "/terms" || path === "/privacy") return;
  var accepted = false;
  try { accepted = window.localStorage.getItem(KEY) === VERSION; } catch (e) {}
  if (accepted) return;

  var blocked = [
    document.querySelector(".site-header"),
    document.querySelector(".greeting-strip"),
    document.querySelector("main"),
    document.querySelector(".site-footer")
  ].filter(Boolean);

  function block(on) {
    document.documentElement.classList.toggle("consent-open", on);
    for (var i = 0; i < blocked.length; i++) {
      if (on) {
        blocked[i].setAttribute("aria-hidden", "true");
        blocked[i].setAttribute("inert", "");
      } else {
        blocked[i].removeAttribute("aria-hidden");
        blocked[i].removeAttribute("inert");
      }
    }
  }

  var acceptBtn = document.getElementById("consent-accept");
  popup.hidden = false;
  block(true);
  if (acceptBtn) acceptBtn.focus();

  popup.addEventListener("keydown", function (e) {
    if (e.key !== "Tab" && e.keyCode !== 9) return;
    var items = popup.querySelectorAll("a[href],button:not([disabled])");
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  if (acceptBtn) acceptBtn.addEventListener("click", function () {
    try { window.localStorage.setItem(KEY, VERSION); } catch (e) {}
    popup.hidden = true;
    block(false);
    var firstClaim = document.querySelector("[data-claim]");
    if (firstClaim && firstClaim.focus) firstClaim.focus();
  });
})();

/* Gentle snow over the hero. No library. Pauses when hidden or scrolled away.
   Stops fully when the visitor prefers reduced motion. */
(function () {
  "use strict";
  var canvas = document.getElementById("snow");
  if (!canvas || !canvas.getContext) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduce && reduce.matches) return;

  var ctx = canvas.getContext("2d");
  var flakes = [];
  var w = 0, h = 0, dpr = 1;
  var raf = 0, last = 0, running = false, inView = true;

  function makeFlake(randomY) {
    var gold = Math.random() < 0.32;
    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : -8,
      r: 0.8 + Math.random() * 1.8,
      vy: 0.14 + Math.random() * 0.34,
      drift: 0.2 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      sway: 0.6 + Math.random() * 1.1,
      a: gold ? 0.28 + Math.random() * 0.38 : 0.35 + Math.random() * 0.45,
      gold: gold
    };
  }

  function size() {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = rect.width; h = rect.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = Math.max(18, Math.min(54, Math.round(w / 22)));
    if (flakes.length > count) flakes.length = count;
    while (flakes.length < count) flakes.push(makeFlake(true));
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      var x = f.x + Math.sin(f.phase) * f.sway;
      ctx.beginPath();
      ctx.arc(x, f.y, f.r, 0, 6.283);
      ctx.fillStyle = f.gold
        ? "rgba(240,181,82," + f.a + ")"
        : "rgba(255,255,255," + f.a + ")";
      ctx.fill();
    }
  }

  function step(now) {
    if (!running) return;
    var dt = Math.min(now - last, 50);
    last = now;
    var k = dt / 16.67;
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * k;
      f.phase += 0.008 * k * f.sway;
      f.x += f.drift * 0.12 * k;
      if (f.y > h + 8) { f.y = -8; f.x = Math.random() * w; }
      if (f.x > w + 8) f.x = -8;
    }
    draw();
    raf = window.requestAnimationFrame(step);
  }

  function start() {
    if (running || !inView || document.hidden) return;
    if (reduce && reduce.matches) return;
    if (!w || !h) size();
    if (!w || !h) return;
    running = true;
    last = window.performance && performance.now ? performance.now() : Date.now();
    raf = window.requestAnimationFrame(step);
  }

  function stop() {
    running = false;
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
  }

  size();
  draw();
  start();

  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      size();
      if (!running) draw();
    }, 150);
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop(); else start();
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      if (inView) start(); else stop();
    }, { threshold: 0.02 }).observe(canvas);
  }

  if (reduce && reduce.addEventListener) {
    reduce.addEventListener("change", function (e) {
      if (e.matches) { stop(); ctx.clearRect(0, 0, w, h); } else { start(); }
    });
  }
})();
