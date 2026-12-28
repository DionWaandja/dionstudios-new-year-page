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

/* New Year countdown. Counts down to 00:00 on 1 January 2027 in Namibia time
   (CAT, UTC+2 all year, no daylight saving). No library. */
(function () {
  "use strict";
  var daysEl = document.getElementById("cd-days");
  var hoursEl = document.getElementById("cd-hours");
  var minsEl = document.getElementById("cd-minutes");
  var secsEl = document.getElementById("cd-seconds");
  var labelEl = document.getElementById("cd-label");
  var noteEl = document.getElementById("cd-note");
  if (!daysEl || !hoursEl || !minsEl || !secsEl) return;

  /* 1 January 2027, 00:00 Namibia time (UTC+2) = 31 December 2026, 22:00 UTC. */
  var TARGET = Date.UTC(2027, 0, 1, 0, 0, 0) - 2 * 60 * 60 * 1000;
  var timer = 0;
  var done = false;

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function render() {
    var left = TARGET - Date.now();
    if (left <= 0) {
      left = 0;
      if (!done) {
        done = true;
        if (labelEl) labelEl.textContent = "Happy New Year from DionStudios";
        if (noteEl) noteEl.textContent = "The new year is here. Ask us about the next open spot.";
        if (timer) window.clearInterval(timer);
      }
    }
    var total = Math.floor(left / 1000);
    var days = Math.floor(total / 86400);
    var hours = Math.floor((total % 86400) / 3600);
    var mins = Math.floor((total % 3600) / 60);
    var secs = total % 60;
    daysEl.textContent = pad(days);
    hoursEl.textContent = pad(hours);
    minsEl.textContent = pad(mins);
    secsEl.textContent = pad(secs);
  }

  render();
  if (!done) timer = window.setInterval(render, 1000);

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      if (timer) { window.clearInterval(timer); timer = 0; }
    } else if (!done && !timer) {
      render();
      timer = window.setInterval(render, 1000);
    }
  });
})();
