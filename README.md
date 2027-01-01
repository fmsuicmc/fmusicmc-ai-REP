# fmusicmc ai — Smart Twitter/X Replies

> **by fmusicmc Gemgym team**  
> Generate short, on‑topic replies for Twitter/X using LLMs (OpenAI‑compatible) with optional web search (SerpAPI/Wikipedia).

---
[![fmusicmc ai screenshot](https://i.ibb.co/TBDj2gdX/Screenshot-2025-09-02-at-12-52-30-AM.png)](https://ibb.co/XZf0LCMB)



## Features
- Floating **fmusicmc Smart Twitter Replies** button on Twitter/X
- One‑click panel: analyze tweet → generate concise reply → insert into reply box (no auto‑send)
- Tone control (friendly / professional / witty / analytical / neutral)
- Entity extraction (hashtags, cashtags, mentions, keywords)
- Optional web search via **SerpAPI**; Wikipedia fallback
- Works with any **OpenAI‑compatible** API (OpenRouter, OpenAI, custom, local/Ollama)
- Clean glassmorphism UI, Shadow DOM, MV3

---

## Quick Start (EN)
1. **Download the extension**
   - The source code lives in the `fmusicmc-ai/` folder in this repository.
   - For a complete installable package (including icons and logos), download `fmusicmc-ai-extension (2) 2.zip` from this repository and unzip it.
   - Keep the unzipped folder somewhere permanent; Chrome loads the extension from that folder, so do not delete or move it after installing.

2. **Load unpacked**
   - Go to `chrome://extensions/` → enable **Developer mode**
   - Click **Load unpacked** and select the unzipped folder (the one containing `manifest.json`)

3. **Configure (OpenRouter)**
   - Click **Details → Extension options** or open `options.html`
   - Set:
     - **Provider**: `openrouter` (or `custom`)
     - **API Endpoint**: `https://openrouter.ai/api/v1/chat/completions`
     - **Model**: e.g. `openai/gpt-4o-mini` (or any model you have access to on OpenRouter)
     - **API Key**: your `sk-or-...` key from OpenRouter
   - (Optional) **SerpAPI Key** if you want web search context

4. **Use on Twitter/X**
   - Open any tweet, click the floating **fmusicmc ai** button
   - Choose a tone → **Generate** → **Insert into reply box**
   - You press **Send** (auto‑send is intentionally disabled)

### Important Notes
- The extension calls an OpenAI‑style `/v1/chat/completions` endpoint.  
- For **OpenRouter**, extra headers are sent automatically:
  - `Authorization: Bearer <sk-or-...>`
  - `HTTP-Referer: https://x.com`
  - `X-Title: fmusicmc ai`
- If you see `401 invalid_api_key`, double‑check **Endpoint**, **Model**, and your **key**.
- If you previously saw `import() is disallowed on ServiceWorkerGlobalScope`, this build uses ES module imports in `background.js` and is fixed.

---

## File Structure
```
fmusicmc-ai/
├─ manifest.json
├─ background.js              # MV3 service worker (ES module)
├─ content.js                 # injects UI panel + FAB button
├─ lib/
│  └─ llm.js                  # OpenAI-style chat API client (OpenRouter headers)
├─ options.html / options.js  # settings page
├─ popup.html / popup.js      # quick actions
├─ styles/overlay.css         # glass UI
├─ assets/
│  ├─ logo_main.png           # main project logo (portrait)
│  └─ logo_gemgym.png         # Gemgym co‑branding
├─ icons/                     # Chrome icons (derived from portrait)
└─ LICENSE.txt
```

---

## Configuration Details

### OpenRouter
- **Endpoint**: `https://openrouter.ai/api/v1/chat/completions`
- **Model**: any model string OpenRouter supports (e.g. `openai/gpt-4o-mini`, `anthropic/claude-3.5-sonnet`, …)
- **API Key**: `sk-or-...`
- Sent headers (by `lib/llm.js`):
```http
Authorization: Bearer <sk-or-...>
Content-Type: application/json
HTTP-Referer: https://x.com
X-Title: fmusicmc ai
```

### OpenAI (optional alternative)
- **Endpoint**: `https://api.openai.com/v1/chat/completions`
- **Model**: e.g. `gpt-4o-mini`
- **API Key**: your `sk-...` OpenAI key

### Local / Custom (Ollama etc.)
- **Provider**: `custom`
- **Endpoint**: e.g. `http://localhost:11434/v1/chat/completions`
- **Model**: model name exposed by your server
- **API Key**: leave empty if not required

---

## Privacy
- No analytics. API keys are stored via Chrome `storage.local` on this device only — they are never synced to your Chrome account. (Keys saved by older versions in `storage.sync` are moved to `storage.local` automatically on update and deleted from sync.)
- The API key is only sent over HTTPS: a remote `http://` endpoint is refused before any request (plain HTTP is allowed only for `localhost`, e.g. a local Ollama server).
- We **do not** auto‑send tweets; you always confirm before posting.

---

## Troubleshooting
- **Nothing inserted into reply box** → X occasionally changes DOM. Try copy‑to‑clipboard, paste manually, or update extension.
- **401** → Wrong key/model/endpoint. For OpenRouter ensure the endpoint and model exist for your account.
- **429** → Rate limited by provider; slow down or switch model.
- **CORS on SerpAPI/Wikipedia** → It’s client‑side fetch; SerpAPI recommended with API key.

---

## License

```
fmusicmc ai — © fmusicmc Gemgym team. All rights reserved.
Contact: https://x.com/mr_satoshiii — @fmusicmc_P
```

Using the code implies acceptance that the **fmusicmc Gemgym team** holds full rights to the project name, branding, and included logos , . Third‑party model/API usage is subject to their respective terms.
