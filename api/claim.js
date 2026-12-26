"use strict";

/*
  Claim a spot form endpoint for offer.dionstudios.org.
  The page now posts straight to the studio endpoint, which saves the claim
  in the studio dashboard under "Offer claims". This route stays as a backup
  and forwards the same fields. No API key or email service is needed.
*/

const STUDIO_ENDPOINT = "https://www.dionstudios.org/api/offer-claim";
const ORIGIN = "https://offer.dionstudios.org";

const MSG_GENERIC = "Sorry, the message did not send. Please try again, or email info@dionstudios.org.";
const MSG_ORIGIN = "Sorry, the form could not be verified. Please refresh the page and try again, or email info@dionstudios.org.";
const MSG_RATE = "Too many claims were sent just now. Please wait a minute and try again, or email info@dionstudios.org.";

function clean(value, max) {
  return String(value == null ? "" : value)
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, max);
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Use POST." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (e) { body = null; }
  }
  if (!body || typeof body !== "object") {
    return res.status(400).json({ ok: false, error: "Please send the form again." });
  }

  // Hidden trap field. Bots fill it. Pretend it worked.
  if (clean(body.website, 200)) {
    return res.status(200).json({ ok: true });
  }

  const name = clean(body.name, 80);
  const email = clean(body.email, 160);
  const company = clean(body.company, 120);
  const want = clean(body.message, 2000);
  const consent = body.consent === true || body.consent === "true" || body.consent === "on";

  if (!name || !email || !want) {
    return res.status(400).json({ ok: false, error: "Please fill in your name, email and what you want." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: "Please enter a valid email address." });
  }
  if (!consent) {
    return res.status(400).json({ ok: false, error: "Please tick the box to allow a reply by email." });
  }

  // Length checks so long text gives a clear message here, not a raw error.
  const raw = {
    name: String(body.name == null ? "" : body.name).trim(),
    email: String(body.email == null ? "" : body.email).trim(),
    company: String(body.company == null ? "" : body.company).trim(),
    want: String(body.message == null ? "" : body.message).trim()
  };
  if (raw.name.length > 80) {
    return res.status(400).json({ ok: false, error: "Please keep your name to 80 characters or less." });
  }
  if (raw.email.length > 160) {
    return res.status(400).json({ ok: false, error: "Please use an email address with 160 characters or less." });
  }
  if (raw.company.length > 120) {
    return res.status(400).json({ ok: false, error: "Please keep the company name to 120 characters or less." });
  }
  if (raw.want.length > 2000) {
    return res.status(400).json({ ok: false, error: "Please keep what you want to 2000 characters or less." });
  }

  const controller = new AbortController();
  const timer = setTimeout(function () { controller.abort(); }, 15000);
  let r, data;
  try {
    r = await fetch(STUDIO_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Origin": ORIGIN,
        "Accept": "application/json"
      },
      body: JSON.stringify({
        name: name,
        email: email,
        company: company,
        message: want,
        website: "",
        consent: true
      }),
      signal: controller.signal
    });
    data = await r.json().catch(function () { return null; });
  } catch (e) {
    clearTimeout(timer);
    return res.status(502).json({ ok: false, error: MSG_GENERIC });
  }
  clearTimeout(timer);

  if (r.ok) {
    if (data && data.ok === true) return res.status(200).json({ ok: true });
    return res.status(502).json({ ok: false, error: MSG_GENERIC });
  }

  if (r.status === 400) {
    const msg = data && typeof data.error === "string" && data.error.trim() ? data.error.trim() : "Please check the form and try again.";
    return res.status(400).json({ ok: false, error: msg });
  }
  if (r.status === 403) {
    return res.status(403).json({ ok: false, error: MSG_ORIGIN });
  }
  if (r.status === 429) {
    return res.status(429).json({ ok: false, error: MSG_RATE });
  }
  return res.status(502).json({ ok: false, error: MSG_GENERIC });
};
