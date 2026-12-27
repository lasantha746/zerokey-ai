<div align="center">

# ZeroKey AI

**Build Your Own ChatGPT & Claude-Style AI Web App With \$0 API Keys**

A sleek, modern, dark-mode AI workspace powered 100% by **Puter.js v2** — zero backend, zero build tools, and zero API keys required.

![Zero Backend](https://img.shields.io/badge/Backend-Zero-18181b?style=flat-square)
![Puter.js v2](https://img.shields.io/badge/Powered%20by-Puter.js%20v2-facc15?style=flat-square&labelColor=18181b)
![API Keys](https://img.shields.io/badge/API%20Keys-%240-22c55e?style=flat-square&labelColor=18181b)
![Stack](https://img.shields.io/badge/Stack-HTML5%20%7C%20Tailwind%20%7C%20Vanilla%20JS-38bdf8?style=flat-square&labelColor=18181b)
![License: MIT](https://img.shields.io/badge/License-MIT-a1a1aa?style=flat-square&labelColor=18181b)

</div>

---

## Screenshots

### 1. Multi-Model Chat & Markdown Tables (`Gemini 3.5 Flash Lite`)
Real-time streaming responses rendered with clean Markdown, structured tables, and fast model switching right from the top bar.

![Multi-Model Chat & Comparison Table](screenshots/01-chat-comparison.png)

### 2. Code Generation with Copyable Blocks (`Claude Sonnet 5.6`)
Syntax-friendly monospace code blocks complete with language labels and one-click **Copy code** buttons.

![Code Generation with Claude Sonnet 5.6](screenshots/02-code-generation.png)

### 3. Vision & Receipt OCR to Structured JSON (`GPT-6 Luna`)
Attach any image directly from the composer to analyze visuals or extract structured JSON from receipts, documents, and screenshots.

![Vision and Receipt OCR Extraction](screenshots/03-vision-ocr.jpg)

### 4. AI Image Generation & Free Cloud KV Sync (`GPT Image 2.6`)
Toggle **Create Image** mode to generate visuals with multiple image models, optional **Test Mode**, **Download PNG**, and automatic **Cloud Synced** history via `puter.kv`.

![AI Image Generation and Cloud Sync](screenshots/04-image-generation.jpg)

---

## Key Features

- **Streaming AI Chat + Stop Control:** Smooth token-by-token responses via `puter.ai.chat(..., { stream: true })` with an inline **Stop** button to halt generation anytime.
- **Vision & OCR Uploads:** Attach images (`image/*`) with a removable thumbnail preview pill; converted to Base64 Data URLs via `FileReader` and analyzed seamlessly.
- **Image Generation Mode:** Switch into **Create Image** mode with inline model selection, a **Test Mode** checkbox (`test_mode: true`) to test without spending credits, and a working **Download PNG** button.
- **Read Aloud (Text-to-Speech):** Listen to any assistant response with a single click using `puter.ai.txt2speech()`.
- **Free Cloud History & Auth:** Conversations save instantly to `localStorage` and automatically sync to the signed-in user's private Puter Cloud KV store (`zerokey_chats_v1`).
- **ChatGPT / Claude-Inspired Dark UI:** Collapsible sidebar (`260px` desktop, slide-over drawer on mobile), floating rounded composer pill, amber accents (`#facc15`), responsive typography (`Inter` + `JetBrains Mono`), and starter prompt cards.
- **Zero Setup:** Pure HTML5, Tailwind CSS (CDN), Marked.js (CDN), and Vanilla ES6+ JavaScript — no `npm install`, no bundler, no `.env` files.

---

## Project Structure

```text
zerokey-ai/
├── index.html          # Full ChatGPT / Claude-style UI shell & model selectors
├── app.js              # Modular JS (Auth & KV, Streaming Chat/Vision, Image Gen, TTS)
├── demo.html           # Minimal beginner-friendly HTML demo (streaming chat)
├── screenshots/        # Real app screenshots showcased in this README
│   ├── 01-chat-comparison.png
│   ├── 02-code-generation.png
│   ├── 03-vision-ocr.jpg
│   └── 04-image-generation.jpg
├── .gitignore          # Standard OS, editor, and environment ignores
├── LICENSE             # MIT License
└── README.md           # Documentation & setup guide
```

---

## Quick Start

> **Important:** Open this project over a local **HTTP server** — **not** by double-clicking the HTML file (`file://`). Puter.js authentication popups and Cloud Key-Value storage require an `http://` or `https://` origin.

### Option 1: VS Code Live Server (Recommended)
1. Clone this repository and open the folder in **VS Code**:
   ```bash
   git clone https://github.com/lasantha746/zerokey-ai.git
   cd zerokey-ai
   ```
2. Install the **Live Server** extension if you haven't already.
3. Right-click `index.html` (or `demo.html`) and click **"Open with Live Server"**.

### Option 2: Python HTTP Server
```bash
python -m http.server 8000
```

### Option 3: Node.js (`npx serve`)
```bash
npx serve .
```

Then visit `http://localhost:8000/index.html` (main app) or `http://localhost:8000/demo.html` (simple demo).

---

## How the \$0 API Key Model Works (User-Pays)

Traditional AI web apps force the developer to maintain a backend server, secure secret API keys, and pay every visitor's usage bill.

**ZeroKey AI** uses Puter's **User-Pays model**:
- Every AI call (`puter.ai.chat`, `puter.ai.txt2img`, `puter.ai.txt2speech`) and cloud storage operation (`puter.kv`) runs directly in the browser through the signed-in visitor's own Puter account.
- You never buy, store, or rotate OpenAI, Anthropic, Google, or xAI API keys.
- Even if thousands of users visit your deployed static site, your developer API bill stays **\$0**.

---

## Supported Models

### Chat & Vision Models (`puter.ai.chat`)

| Model ID | Display Label |
| :--- | :--- |
| `gpt-6-luna` | GPT-6 Luna (Default) |
| `claude-sonnet-latest` | Claude Sonnet 5.6 |
| `claude-opus-latest` | Claude Opus 5.6 |
| `gemini-3.5-flash-lite` | Gemini 3.5 Flash Lite |
| `grok-4.5` | Grok 4.5 |

### Image Generation Models (`puter.ai.txt2img`)

| Model ID | Display Label |
| :--- | :--- |
| `gpt-image-2.6-flare` | GPT Image 2.6 |
| `gemini-nano-banana-3` | Nano Banana 3 |
| `gemini-3.1-flash-image` | Gemini 3.1 Flash Image |
| `grok-imagine-image` | Grok Imagine |

> **Note:** No hardcoded `quality` parameter is passed to `puter.ai.txt2img()`, so every provider uses its valid default tier without throwing `bad_request` errors.

---

## Free Static Deployment

Because ZeroKey AI has **zero backend and zero build steps**, you can deploy it anywhere in under a minute with **zero environment variables**:

- **GitHub Pages:** Push to GitHub → **Settings → Pages** → Deploy from branch `main` / `/ (root)`.
- **Netlify:** Drag and drop the folder or connect the repo (leave build command empty, publish directory `.`).
- **Vercel:** Import the repo with **Framework Preset: Other** and no build command.
- **Cloudflare Pages:** Connect the repo with no build command and output directory `/`.

---

## Official Puter.js Resources

- **LLM-Friendly Docs Index:** [https://docs.puter.com/llms.txt](https://docs.puter.com/llms.txt)
- **Developer Portal:** [https://developer.puter.com](https://developer.puter.com)
- **Powered by Puter:** Featured in the sidebar footer of `index.html`.

---

## Contributing

Contributions, bug reports, and feature ideas are welcome! Feel free to fork the repository, create a feature branch, and open a pull request.

## License

This project is open source and available under the [MIT License](LICENSE).
