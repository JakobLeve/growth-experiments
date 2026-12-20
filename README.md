# Four tools, one gate

**A RevOps case study: AI lead magnets for a construction software company entering Italy and Spain.**

The brief: bring in more trade businesses (electricians, roofers, plasterers) before signup, with experiments that are built with AI, live at a real URL, and judged on a number decided up front. I shipped three tools, killed a fourth, and wired every one of them into the same lead pipeline.

[Live tools](https://tools.jakobleve.com) · [How it is built (one page)](https://tools.jakobleve.com/en/case-study) · [Presentation (10 slides)](https://tools.jakobleve.com/presentation/) · Built November 2026

> The client is anonymised. Everything here was built from public information only, no internal data. This is a demo, not a real product.

![CIGO weather report: weather per day, verdict, blurred report behind an email gate](public/presentation/assets/screens/cigo-en.jpg)

---

## The idea in one line

Each country gets a free tool for a duty **only that country has**. The free part gives an answer in a minute. The finished work product sits behind an email. Code does the facts, AI does the language.

| Step | What the visitor gets |
|---|---|
| 1. A local duty with a deadline | Something they must do anyway: a CIGO weather report in Italy, the VeriFactu switch in Spain, a quote that has to win |
| 2. Free part | An answer in a minute: does the rain beat the INPS threshold? Does VeriFactu apply to me, and from when? |
| 3. Locked part | The work product: the drafted Italian report, the invoice review, the full list of quote fixes |
| 4. Email unlocks it | Contact lands in the CRM with tool, country and trade |
| 5. Then a conversation | After the unlock the page offers a direct line instead of another form |

Why southern Europe: the client already has many free tools in Germany, so one more adds little. Italy and Spain are where it wants to grow, and its free tools there are translations of German ones. At €1–2k contract value a year, every lead has to be cheap.

## The experiments

Every threshold was set before launch. No paid traffic has run yet, so these are targets I committed to, not measurements.

| | CIGO weather report 🇮🇹 | VeriFactu check 🇪🇸 | Quote check 🇮🇹 🇪🇸 |
|---|---|---|---|
| **Hypothesis** | Contractors lose time on CIGO weather claims because INPS rejects vague reports. A check against the official thresholds plus a drafted report turns ≥ 25 % of users with a result into leads. | Businesses don't know whether and when VeriFactu applies. A plain answer turns ≥ 20 % of users with a result into leads. | Businesses give an email for an honest verdict on a quote they really sent, because weak quotes lose jobs. ≥ 25 % of users who see a score leave an email. |
| **Funnel stage + metric** | Visitor → lead. Emails ÷ users with a result; secondary: cost per lead | Visitor → lead. Emails ÷ users with a result; secondary: cost per lead | Visitor → lead. Emails ÷ users with a score; secondary: trial clicks from the follow-up mail |
| **Smallest real test** | €300, 3 weeks in December: search ads on CIGO terms in northern provinces, social ads only the day after bad weather | €300, 2 weeks of search ads in Spain, plus 2–3 trade Facebook groups | No ad budget: WhatsApp, trade groups, my network in Italy and Spain |
| **Pass** | ≥ 25 % after 30 users, cost per lead ≤ €15 | ≥ 20 % after 30 users, cost per lead ≤ €15 | ≥ 25 % after 30 users |
| **Kill** | < 10 %, or most leads are payroll consultants | < 8 %, or a confirmed move to 2028 drains the traffic | < 10 % |
| **Main risk** | Weather values are model data and INPS checks its own stations, so the tool says "likely", never "approved" | The deadline may move, and a free government app covers simple cases. The tool says so honestly | Closest to the core product, so the best leads. But uploading a real customer document is a hurdle, and no deadline pushes it |

**Which one first:** the CIGO report. The duty comes back with every month of bad weather, the deadline is hard (end of the following month), and the locked report saves real office time.

### The clean kill: payment reminder writer

Built, live, logic tested, then stopped. The search demand exists in Italy, but the logic doesn't hold:

1. **No unique value behind the gate.** A general chatbot writes the same letter in 20 seconds, so the email buys almost nothing.
2. **Weak lead.** Late payment is far from the product's core: quotes, planning, invoicing.
3. **One-off need.** CIGO comes back every month of bad weather. A reminder doesn't.

### What happened after I submitted

Shortly after submission, trade press reported that Spain had published the VeriFactu postponement to 2028 in its official gazette. That is exactly the second kill criterion I had written down in advance. My call: don't spend the €300 on VeriFactu now, keep the page as search content, revisit about six months before the new date. In a real setup this is a job for a monitoring check on the gazette, not a fixed date in code.

The VeriFactu tool is kept as it was in November 2026, so its dates and wording reflect that state.

## Behind the gate

One request path from tool to CRM:

```
Tool page (Astro + React, 4 languages)
   │  free part shown, rest blurred
   ▼
Cloudflare Worker /api/…
   │  Turnstile bot check + rate limit (KV)
   │  Claude writes the result, the server signs it (HMAC)
   ▼
/api/unlock  ── email + consent; only a result this server signed goes further
   ▼
n8n webhook (header auth) ── normalise ── fan out:
   ├─ HubSpot contact   (lead_tool, country, trade)
   ├─ Resend            (result by mail)
   ├─ PostHog           (lead_created event)
   └─ Notification      (new lead mail)
   ▼
Contact call to action on the page (mail, tracked as contact_clicked)
```

![n8n flow: webhook, normalise, HubSpot contact, response, Resend result, PostHog event, notification](public/presentation/assets/screens/n8n_workflow.png)

![PostHog dashboard: funnel per tool, usage by language, visitors by country](public/presentation/assets/screens/analytics_posthog.jpg)

Measurement is live, the numbers so far are mostly my own test runs.

### Design choices worth pointing out

- **Rules where the logic is clear, AI where the input is messy.** INPS thresholds, VeriFactu dates and quote maths are plain code with tests. Claude reads photos and free text and writes Italian and Spanish.
- **Signed results.** The unlock endpoint only accepts results the server itself produced, so the gate can't be fed fake content.
- **No cookies, no session recording.** PostHog runs cookieless through a first-party proxy path; own visits can be excluded with `?intern=1`.
- **Privacy in the browser.** For the quote check, customer data is covered before the photo leaves the device.

## Stack

Astro · React · Cloudflare Workers + KV + Turnstile · Claude API (Sonnet) · n8n (self-hosted) · HubSpot · Resend · PostHog · Open-Meteo · Vitest

Built together with Claude Code.

## Run it locally

```bash
npm install
cp .env.example .env            # public keys (Turnstile test key works locally)
cp .dev.vars.example .dev.vars  # server secrets: Anthropic key, n8n webhook, signing secret
npm run dev
npm test
```

`src/config.ts` holds placeholder signup URLs; in the case study they pointed to the client's registration page per country. `wrangler.jsonc` needs your own KV namespace id and PostHog key before `npm run deploy`. Or keep them out of git: copy it to `wrangler.production.jsonc` (ignored), fill in your values put the public build values into `.env.production` (ignored) and deploy with `npm run deploy:prod`.

## What I don't know yet

- Who actually types the CIGO report: the contractor or the payroll consultant.
- The client's real conversion rates. My thresholds are guesses I commit to.

**Next I would build:** a weather forecast of net working hours per trade, so a site week can be planned ahead instead of only claiming lost days afterwards, and "send to my consultant" in CIGO as a second lead source.

---

Jakob Leve · [jakobleve.com](https://jakobleve.com)
