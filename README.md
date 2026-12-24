# DionStudios — New Year business page

One-page sales site for a simple offer: a **New Year business page for N$1,000 flat**, for small businesses in Swakopmund, Walvis Bay and across Namibia. Only a few spots before 1 January.

- **Live page:** https://dionstudios-new-year-page.vercel.app
- **Repo:** https://github.com/DionWaandja/dionstudios-new-year-page
- **Post pack:** `POST-PACK.md` (messages, captions, who to message, daily plan for 24–31 December)
- **Outreach list:** `OUTREACH-LIST.md` (log who you messaged and who paid)

The site is one static file (`index.html`) with the CSS and JavaScript inside it. No build step, no dependencies.

---

## What you must fill in yourself

Open `index.html`. At the very top, inside the block marked `FILL THESE IN`, there is one `CONFIG` object. All edits happen there.

### 1. Your WhatsApp number — line 27

```js
WHATSAPP_NUMBER: "",
```

Put your number in full international format, digits only. No `+`, no spaces, no leading `0`.
Example: `"264811234567"`.

- When it is set, every **"Claim a spot"** button opens WhatsApp to your number with a ready message.
- When it is empty, the buttons open an email to `info@dionstudios.org` instead. Nothing breaks.
- A number that starts with `0` (for example `"0811234567"`) is changed to `264...` for you. Still, the full `264` format is safer.

### 2. Your EFT bank details — lines 34–37

```js
BANK: {
  BANK_NAME: "",
  ACCOUNT_NAME: "",
  ACCOUNT_NUMBER: "",
  BRANCH: ""
}
```

Fill in all four. Then the **"How to pay"** section on the page shows a small table with your bank, account name, account number and branch.
If any of the four is empty, the page shows: *"Bank details: ask us on WhatsApp or by email and we will send them to you."* That is the placeholder — it is safe to leave live until you have the details.

Do not put anything else in the bank block (no payment links, no card numbers).

---

## After you edit: put the change live

Pick one:

**Option A — Vercel dashboard (no installs)**
1. Edit `index.html` on GitHub (pencil icon → edit → Commit changes).
2. Open the project `dionstudios-new-year-page` in Vercel.
3. If the repo is linked under **Settings → Git**, the change goes live by itself in about a minute.
4. To link it once: Vercel project → **Settings → Git → Connect Git Repository** → choose `DionWaandja/dionstudios-new-year-page`.

**Option B — terminal**
```bash
npx vercel --prod
```
Run it in this folder, logged in to your Vercel account.

Then open the live URL on your phone and tap **"Claim a spot"**. It must open WhatsApp to your number with the message filled in.

---

## Files

| File | What it is |
|------|------------|
| `index.html` | The whole sales page. Edit the `CONFIG` block at the top. |
| `POST-PACK.md` | 3 outreach messages, 1 follow-up, 2 captions, who to message first, daily plan 24–31 December. |
| `OUTREACH-LIST.md` | Simple table to log who you messaged and who paid. |
| `README.md` | This file. |

---

## What the page says (and does not say)

- Price: N$1,000 flat, one page, paid by EFT. Only a few spots before 1 January.
- Includes: home, services, contact, WhatsApp button, made for phones, set up to be found on Google, live fast before the new year.
- No fake reviews, no stats, no client names, no ranking promises, no day promises.
- "Sites you can trust" appears once.
- The only link out is WhatsApp (once your number is set), email, Instagram and www.dionstudios.org.

## Later

PayToday or a bank payment link can be added to the "How to pay" section when you have one. Do not add it until it is real.
