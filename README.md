# Voice Scheme Saathi

> **Live App (HTTPS):** **[https://malibalaji95.github.io/voice-scheme-saathi/](https://malibalaji95.github.io/voice-scheme-saathi/)**
> *(Installable offline-first PWA · Zero API keys required · Docker-ready on port `8080`)*

# certificate of the hackathon - https://drive.google.com/file/d/1za40Jzqejwak2qmoylrna8-VCu5xmnIm/view?usp=sharing
**Build for Bharat × Wispr Flow Hackathon — Theme: Public Infrastructure & Civic Services**

- **Problem:** Eligible citizens in India (widows, elderly people, small farmers) lose welfare benefits because applications are rejected over paperwork: mismatched names, missing documents, and dense portals that require reading and typing.
- **Solution:** Saathi lets citizens speak in **Hindi (`हिन्दी`)**, **Kannada (`ಕನ್ನಡ`)**, or **English**. It matches eligible Central & State welfare schemes (`Karnataka · KA`, `Maharashtra · MH`, `Tamil Nadu · TN`, `Madhya Pradesh · MP`), fills sectioned application sheets simultaneously by voice with strict field constraints, checks documents offline with local Tesseract OCR to catch rejection risks before applying, lets users fix only what looks wrong (**Fix this**), and produces a printable A4 readiness kit, counter script speaker, shareable summary, and follow-up tracker.
- **Why voice:** Low-literacy citizens cannot navigate multi-page English forms or keyboards; speaking in their own language is the natural interface.
- **Important disclaimer:** Saathi **prepares** applications on your device. It does **not** submit them to the government.

---

## Quick Start

### 1. Live HTTPS Link

Open **[https://malibalaji95.github.io/voice-scheme-saathi/](https://malibalaji95.github.io/voice-scheme-saathi/)** directly in Chrome/Edge or mobile browser (live mic works over HTTPS; **Run demo (Lakshmi, 62)** and system/Wispr Flow keyboard dictation work even with mic denied).

### 2. One-Command Docker Start (Zero Keys Required)

```bash
docker compose up --build
```

- Open **[http://localhost:8080](http://localhost:8080)** in your browser.
- Healthcheck endpoint: `http://localhost:8080/health` returns `200 ok`.
- Multi-stage [`Dockerfile`](Dockerfile) builds the static Vite + PWA bundle (with local Tesseract OCR worker/data and self-hosted Devanagari/Kannada fonts) and serves it via `nginx` using [`nginx.conf`](nginx.conf). No `.env` file or API keys are required.

### 3. Local Development (Without Docker)

```bash
npm install
npm run dev
```

- Open **[http://localhost:5173](http://localhost:5173)**.
- Run unit tests and production PWA build:

```bash
npm test
npm run build
```

---

## Environment Variables & Optional API Keys

**No environment variables or API keys are required** to run locally, in Docker, or in production. Everything runs locally out of the box using deterministic rules, Web Speech API + keyboard/demo fallbacks, and client-side Tesseract OCR.

If you want to enable optional cloud enhancements, copy `.env.example` to `.env` (never commit `.env`):

| Variable | Required? | Default / Fallback Behavior | Description |
| :--- | :--- | :--- | :--- |
| `VITE_SARVAM_API_KEY` | Optional | Uses browser Web Speech API / keyboard & tap fallback | Optional Sarvam AI key for enhanced Indian-language ASR/TTS |
| `VITE_LLM_API_KEY` | Optional | Uses local deterministic Hindi/Kannada/English rule parser (`src/lib/parser.ts`) | Optional OpenAI-compatible key for LLM-assisted profile extraction |
| `VITE_LLM_BASE_URL` | Optional | `https://api.openai.com/v1` | Base URL for optional OpenAI-compatible endpoint |
| `VITE_LLM_MODEL` | Optional | `gpt-4o-mini` | Model ID when `VITE_LLM_API_KEY` is provided |
| `VITE_SMS_API_KEY` | Optional | Opens device `sms:` / WhatsApp / Web Share & clipboard copy | Optional SMS gateway key for automated copy delivery |

---

## How Eligibility Rules, Forms & Offline OCR Work

1. **Multilingual Voice Parser (`src/lib/parser.ts`):** Parses spoken Hindi, Kannada, English, and Hinglish/mixed utterances for age, gender, marital status, farmland acres, annual income, children/school-going count, bank account, and follow-up answers—with immediate `"Did I understand?"` Yes/No confirmation and Undo.
2. **Deterministic Scheme Matching (`src/lib/rules.ts` & `src/data/schemes.json`):** Separates **Confirmed matches** from uncertain **Maybe, check these** schemes so benefit estimates (`"About ₹X/year"`, `"Up to"`) never overpromise.
3. **Sectioned Forms & Shared Profile (`src/data/forms.json`, `src/components/FormsScreen.tsx`):** One common household profile populates multiple scheme forms together (`Full Name`, `Age`, `Address`, `Bank Account`) in an online-exam-style section stepper (`Personal`, `Family`, `Land`, `Bank`, `Documents`) with tap-to-speak per field, `"Spell it"`, `"Scan from my ID"`, and **Helper Mode**.
4. **Offline OCR & Rejection Prevention (`src/lib/ocr.ts`, `src/lib/matching.ts`):** Runs local `tesseract.js` (`public/tessdata/eng.traineddata.gz` + local WASM worker) inside the browser to catch Aadhaar/Ration Card name, DOB, or address mismatches (`"Lakshmi Devi"` vs `"Laxmi Devi K"`) and guide fixes before applying.
5. **Optimistic Preview, Tracker & Kit (`src/components/PreviewScreen.tsx`, `TakeWithMeScreen.tsx`):** Filled entries are accepted automatically—citizens only tap **Fix this** on entries that look wrong, then export A4 printable checklists, share via WhatsApp/SMS/Copy, log `"I applied today"`, and download `.ics` follow-up reminders.

---

## 3-Minute Demo Script (Zero Mic / Offline Safe)

1. **Welcome (`/`):** Show the language buttons (**हिन्दी**, **ಕನ್ನಡ**, **English**) and tap **Run demo (Lakshmi, 62)** (works even with microphone denied).
2. **Talk (`/talk`):** Point out the extracted facts (`Widow`, `62 years`, `1 acre`, `2 school children`, `₹36,000`, `Bank account: Yes`) and tap **See my schemes**.
3. **My Schemes:** Show the confirmed annual benefit total, honest separation from unconfirmed schemes, and tap **Fill my form** on **Widow Pension**.
4. **My Forms (Exam-Style Sections):** Click across the left section tabs (`Personal`, `Family`, `Bank & ID`), switch schemes to show instant shared-field fill across forms, and tap **Check my forms**.
5. **Check:** Highlight the red/amber readiness ring and the Aadhaar vs Ration Card name-mismatch warning (`Lakshmi Devi` vs `Laxmi Devi K`), answer the quick Teach-Back check, and tap **Preview & verify every detail**.
6. **Preview & Fix:** Show the `"Spoken vs Paper"` conflict resolver, inspect sections without tedious checkboxes, click **Fix this** on one entry to jump straight back to edit it, then tap **Looks good — Take with me**.
7. **Take With Me:** Click **Send a copy** (preview/WhatsApp/SMS), mark **I applied today** to track wait times & `.ics` reminder, and show Print A4 sheets + theme switcher (`Sunrise` / `Harvest` / `High Contrast`).

---

## Deploying Over HTTPS (Optional Live Link)

Browser live microphone (`SpeechRecognition`) requires `http://localhost` or **HTTPS**. Static SPA rewrite rules are preconfigured:
- **Vercel:** [`vercel.json`](vercel.json)
- **Netlify:** [`netlify.toml`](netlify.toml)

Build command: `npm run build` · Publish directory: `dist`

---

## Known Limitations

- Browser `SpeechRecognition` requires Chrome/Edge and internet; editable text boxes beside the mic let **Wispr Flow** or OS keyboard dictation type directly into every step cleanly (note: Wispr Flow works via system/keyboard dictation into text fields—there is no proprietary Wispr API connection inside the app).
- Bundled local Tesseract OCR (`eng.traineddata.gz`) works best on crisp printed Roman characters; blurry captures prompt re-take or voice/manual entry.
- Wait-time SLAs default to `confidence: "varies"` until verified against each state's Right to Public Services charter.
