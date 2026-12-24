"use strict";

/*
  Claim a spot form endpoint.
  Sends the visitor's details to DionStudios by email with Resend.
  Needs the project environment variable RESEND_API_KEY.
*/

const TO = "dionstudios01@gmail.com";
const FROM = "DionStudios <info@dionstudios.org>";
const FALLBACK = "Sorry, the message did not send. Please try again, or email info@dionstudios.org.";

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

  const name = clean(body.name, 120);
  const email = clean(body.email, 254);
  const company = clean(body.company, 160);
  const message = clean(body.message, 4000);
  const consent = body.consent === true || body.consent === "true" || body.consent === "on";

  if (!name || !email || !message) {
    return res.status(400).json({ ok: false, error: "Please fill in your name, email and what you want." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: "Please enter a valid email address." });
  }
  if (!consent) {
    return res.status(400).json({ ok: false, error: "Please tick the box to allow a reply by email." });
  }

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    return res.status(500).json({
      ok: false,
      error: "The email service is not set up yet. Please email info@dionstudios.org for now."
    });
  }

  const text = [
    "New claim from the offer page",
    "",
    "Name: " + name,
    "Email: " + email,
    "Company: " + (company || "(not given)"),
    "",
    "What they want:",
    message,
    "",
    "They agreed that DionStudios may reply by email.",
    "Sent from the form at offer.dionstudios.org."
  ].join("\n");

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + key,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        reply_to: email,
        subject: "New claim: New Year business page - " + name,
        text: text
      })
    });
    if (!r.ok) {
      return res.status(502).json({ ok: false, error: FALLBACK });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(502).json({ ok: false, error: FALLBACK });
  }
};
