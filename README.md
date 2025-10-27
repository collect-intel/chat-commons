# Chat Commons

An open archive for AI conversations. Users can submit conversations by pasting raw text, providing a public URL, or using the companion browser extension for Chrome and Firefox. The app derives a structured conversation, stores it, and enables lightweight public feedback.

## 📚 Documentation

**For Firefox reviewers**: See [FOR_FIREFOX_REVIEWERS.txt](./FOR_FIREFOX_REVIEWERS.txt)

**Additional docs**: [`docs/`](./docs/) directory contains Firefox submission guide and archived ideas/vision docs.

## Tech Stack
- Next.js 15.5 (App Router, TypeScript, Tailwind 4)
- Prisma 6.16 + PostgreSQL (Supabase)
- **Browser Extension**: Manifest V3, TypeScript, shared codebase for Chrome & Firefox
- Transcript Parsing & Security:
  - **Browser Extension**: Captures raw HTML from supported sites (ChatGPT, Claude, Gemini) via content scripts
  - **Server-side parsing**: `cheerio` extracts structured messages from HTML
  - **HTML sanitization**: `sanitize-html` removes classes, styles, dangerous tags, event handlers (preserves images, links, safe formatting)
  - **Pasted Text**: LLM-based turn detection via OpenRouter (Google Gemini 2.5 Flash Lite)
  - **ChatGPT URLs**: Headless browser scraping via Playwright
  - **Claude URLs**: Proxied HTML scraping via ScrapingBee (bypasses Cloudflare)
- Netlify (local dev via `netlify dev` supported)

Local endpoints:
- Next dev: `http://localhost:3000` (sometimes proxied at `http://localhost:3008`)
- Netlify dev proxy: `http://localhost:8886` → proxies to Next dev

## Quick Start

### 1) Install
```bash
pnpm install
# Install Playwright's browser dependencies
pnpm exec playwright install
```

### 2) Environment
Create a `.env` in the project root with:
```dotenv
DATABASE_URL=postgresql://...
DIRECT_URL=postgresql://...
OPENROUTER_API_KEY=sk-or-...
SCRAPINGBEE_API_KEY=...
INGRESS_SECRET=SOMETHING
WEVAL_API_BASE_URL=http://localhost:8888
WEVAL_API_KEY=your_weval_api_key
ADMIN_KEY=your_secret_admin_key
OWNER_TOKEN_PEPPER=optional_pepper_string
```
- `DATABASE_URL`/`DIRECT_URL`: from Supabase.
- `OPENROUTER_API_KEY`: for LLM parsing of pasted text.
- `SCRAPINGBEE_API_KEY`: for proxying requests to Claude.
- `INGRESS_SECRET`: A shared secret to authenticate requests from the browser extension (must match extension build secret).
- `WEVAL_API_BASE_URL`: The base URL for your Weval instance (e.g., http://localhost:8888 for local dev).
- `WEVAL_API_KEY`: The API key for authenticating with your Weval instance.
- `ADMIN_KEY`: A secret key to access the admin dashboard at `/admin/{ADMIN_KEY}`.
- `OWNER_TOKEN_PEPPER` (optional): A server-side pepper used when hashing owner tokens.

**Note**: `APP_ORIGIN` is NOT needed in `.env` - it's only required when building the extension for production (see "Publishing the Browser Extensions" section below).

### 3) Database
```bash
pnpm prisma generate
pnpm prisma db push
```

### 4) Development
- Standard Next dev server:
```bash
pnpm dev
# http://localhost:3000
```
- Netlify dev proxy (mirrors Netlify environment locally):
```bash
netlify dev
# Proxy: http://localhost:8886  → Next dev: http://localhost:3000
```
Note: `netlify.toml` sets `port = 8886`, `targetPort = 3000`.

### 5) Browser Extension (Local Testing)
The source code for the browser extensions is in the `extensions/` directory. For local development, the API secret is hardcoded to match the value in your `.env` file.

#### Google Chrome
1.  Navigate to `chrome://extensions`.
2.  Enable "Developer mode".
3.  Click "Load unpacked" and select the `extensions/chrome` folder.
4.  The Capture icon will appear on supported sites (e.g., `chatgpt.com`, `claude.ai`, `gemini.google.com`).

#### Mozilla Firefox
1.  Navigate to `about:debugging#/runtime/this-firefox`.
2.  Click "Load Temporary Add-on...".
3.  Select the `extensions/firefox/manifest.json` file.
4.  The add-on is active until you close Firefox. To see code changes, use the "Reload" button on the debugging page.
5.  Supported sites include `chatgpt.com`, `claude.ai`, and `gemini.google.com` (and legacy `bard.google.com`).

### Developing the Extension
The extension is architected with a shared codebase to support both Chrome and Firefox from a single source where possible. Here's what you need to know:

*   **Shared Code (`extensions/common/`)**: This is where most of the development happens.
    *   The core content script logic is written in TypeScript in `extensions/common/src/`.
    *   The UI for the popup and options pages are in `extensions/common/popup/` and `extensions/common/options.html` (and their related `.css` and `.js` files).
*   **Browser-Specific Files**: Files that are unique to each browser are located in their respective directories:
    *   `extensions/chrome/`: `manifest.json`, `background.js`, icons.
    *   `extensions/firefox/`: `manifest.json`, `background.js`, icons.
*   **Generated Files**: The shared files are **not** used directly by the browser. A build process compiles the TypeScript and copies the resulting JavaScript, HTML, and CSS into the `chrome` and `firefox` directories. **You should not edit files like `content.js` or `popup/` inside the `chrome` or `firefox` directories directly**, as your changes will be overwritten.

**Recommended Workflow**

To develop the extension, run the watch commands. These will automatically recompile the TypeScript and sync the common files whenever you make a change. The per-turn UI (capsule) is single-sourced in a shared module and built for both the extension and the sandbox.

```bash
# This command watches for changes in extensions/common and rebuilds automatically.
pnpm watch:common

# Watch and rebuild the shared capsule UI for the sandbox (real code in /public/capsule.esm.js)
pnpm watch:capsule

# Dev server + capsule watcher in one (Next dev): open http://localhost:3000/sandbox.html
pnpm sandbox

# Or Netlify dev proxy + capsule watcher: open http://localhost:8886/sandbox.html
pnpm netlify-dev
```
After the files are rebuilt, you still need to reload the extension in your browser to see the changes.

### 6) Browser Extension (Production Build)
To create a secure, production-ready version of the extension for distribution, use the build script. This process creates a copy of the extension and injects a real secret from an environment variable, replacing the insecure development key. Your source code is not modified.

**Run the Build Command**:
```bash
INGRESS_SECRET="your_real_production_secret" pnpm run build
```
**Find the Build Artifacts**: The production-ready extension files will be generated in the `build/chrome` and `build/firefox` directories. These are the folders you should zip and upload to the respective web stores.

### 7) Testing & Typechecking
```bash
pnpm test       # runs API tests
pnpm typecheck  # strict TS typecheck
```

### 8) Sandbox (Real Capsule UI)
The sandbox page uses the exact shared capsule module to guarantee parity with the extension UI.

```bash
# Build & watch the shared capsule, and run Next dev
pnpm sandbox

# Open:
# http://localhost:3000/sandbox.html (Next dev)
# or with Netlify dev:
pnpm netlify-dev  # http://localhost:8886/sandbox.html
```
The sandbox renders a mock chat and mounts the real per-turn capsule into it. Use the controls to switch states and interaction modes.

### 8) Publishing the Browser Extensions

This project ships Chrome and Firefox extensions. The build process is **fully automated** - just set environment variables and run one command.

#### Production Build Process (Automated)

**Important**: Source manifests (`extensions/chrome/manifest.json` and `extensions/firefox/manifest.json`) **keep localhost permissions** for local development. The build process automatically:
- Injects production secrets
- Replaces localhost URLs with production URLs
- **Strips localhost permissions** from manifests
- Creates versioned ZIP files ready for store submission

**One-Command Release**:
```bash
# Bump version (1.0.0 → 1.0.1) and create production build
APP_ORIGIN="https://chatcommons.org" \
INGRESS_SECRET="your-production-secret" \
pnpm release:ext:patch

# Output:
# build/captures-chrome-v1.0.1.zip  (ready for Chrome Web Store)
# build/captures-firefox-v1.0.1.zip (ready for Firefox AMO)
```

**What this does**:
1. ✅ Bumps version in both manifests (patch: x.y.z → x.y.z+1)
2. ✅ Compiles TypeScript → JavaScript
3. ✅ Injects `INGRESS_SECRET` → replaces `SUPER_SECRET_VALUE` placeholder
4. ✅ Injects `APP_ORIGIN` → replaces `http://localhost:8886` everywhere
5. ✅ **Removes localhost permissions** from manifests (auto-stripped for stores)
6. ✅ Validates build integrity (secrets injected, no placeholders remain)
7. ✅ Creates versioned ZIPs ready for upload

**Alternative Commands**:
```bash
# Version bumping only
pnpm ext:version:patch     # 1.0.0 → 1.0.1
pnpm ext:version:minor     # 1.0.0 → 1.1.0
pnpm ext:version:major     # 1.0.0 → 2.0.0

# Build without version bump
APP_ORIGIN="https://chatcommons.org" \
INGRESS_SECRET="your-secret" \
pnpm release:ext

# Manual verification (optional)
./scripts/verify-production-build.sh
```

**Versioning Note**: This monorepo uses independent versioning. Extension versions (in `extensions/*/manifest.json`) and web app versions (in `package.json`) are managed separately since they have different release cycles (extension: store approval process, web app: instant Netlify deploy).

#### Pre-Submission Checklist

**1. Test the production build locally**:
```bash
# Chrome: chrome://extensions → Load unpacked → select build/chrome/
# Firefox: about:debugging → Load Temporary Add-on → select build/firefox/manifest.json
```

**2. Verify on supported sites** (`chatgpt.com`, `claude.ai`, `gemini.google.com`):
- [ ] Extension loads without console errors
- [ ] Capsule UI appears next to AI responses
- [ ] Clicking capture button opens `chatcommons.org/c/{id}` (NOT localhost)
- [ ] Auto-sharing works (if enabled in options)
- [ ] Network calls target `https://chatcommons.org/api/...`
- [ ] Check DevTools → Network tab for correct API origin

**3. Verify build artifacts**:
```bash
# Run automated checks
./scripts/verify-production-build.sh

# Expected output:
# ✅ No localhost URLs in manifest
# ✅ Production secret injected
# ✅ Production APP_ORIGIN configured
# ✅ ZIP file created: build/captures-firefox-v1.0.X.zip
```

#### Submit to Stores

**Firefox AMO** (addons.mozilla.org):
1. Go to https://addons.mozilla.org/developers/
2. Click "Submit a New Add-on"
3. Upload `build/captures-firefox-vX.Y.Z.zip`
4. Fill in metadata:
   - **Name**: Chat Commons
   - **Summary**: An open archive for AI conversations
   - **Categories**: Productivity, Social & Communication
5. Add **Review Notes** explaining the extension's purpose and permissions
6. Include privacy policy URL (required)
7. Review typically takes 2-7 days

**Chrome Web Store** (chrome.google.com/webstore/devconsole):
1. Register as developer ($5 one-time fee)
2. Click "New Item"
3. Upload `build/captures-chrome-vX.Y.Z.zip`
4. Provide screenshots, description, privacy policy
5. Review typically takes 1-3 days

**After Approval**:
```bash
# Tag the release in git
git tag -a v1.0.1 -m "Release v1.0.1"
git push origin v1.0.1
```

#### Important Notes

**Environment Variables**:
- `APP_ORIGIN`: Production domain (e.g., `https://chatcommons.org`)
- `INGRESS_SECRET`: Must match your server's secret **exactly**

**Development vs Production**:
- **Source files** (`extensions/*/manifest.json`): Keep localhost for local testing
- **Build output** (`build/*/manifest.json`): Localhost automatically removed
- Never manually edit source manifests before release - the build handles it!

**Security**:
- Secrets are injected at build time (never committed to source)
- Source files remain development-friendly
- Build artifacts are production-ready
- Validation ensures no dev placeholders remain

**Review Times**:
- Adding new permissions or host_permissions triggers longer reviews
- Keep build scripts accessible (Firefox may request source code review)
- Consider monitoring endpoint to verify extension health post-release

## Core Features
- Submit a conversation via browser extension, by pasting raw text, or a supported URL.
- **Browser Extension UI**
  - Captures are the only public artifact. The extension surfaces a minimal capture button next to AI turns. Clicking it opens the capture page immediately while saving in the background.
  - Capture URLs are globally unique via `publicId`. The page resolves from any optimistic identifier and normalizes the URL to `/c/{publicId}`.
  - Conversations (auto-ingress) are private, invisible background captures used for reparsing and analytics. They are not surfaced to end users by default, and feedback is not available on conversation pages.
- Options defaults: Auto-share OFF; Live reactions OFF; Advanced on-page controls OFF. The popup always shows the auto-ingress toggle and access level radios; the header indicator only appears when auto-share is ON.
- Backend detects input type and routes to the appropriate parser:
  - **HTML (from Extension)**: A server-side parser (`cheerio`) extracts turns from the raw HTML structure.
  - **URL**: A provider-specific scraper (Playwright for ChatGPT, ScrapingBee for Claude) extracts structured turns.
  - **Text**: An LLM infers conversational turns from the raw text.
- **Canonical & Additive Saves**: Submissions from the browser extension are canonicalized by the conversation's source URL. Multiple saves from the same URL are additive, updating a single `Conversation` record rather than creating new ones.
- Users can save the entire transcript, everything up to a certain point, or just a single user/AI turn. Unsaved turns are stored as empty "placeholder" messages to preserve the conversation's structure.
- **Content Preservation & Security**:
  - Extension extracts raw HTML (preserves images, formatting, inline content)
  - Server sanitizes HTML (removes classes, styles, data-* attributes, dangerous tags/scripts)
  - Stores clean HTML with images intact in `content` field
  - Image URLs also tracked in message `meta.imageUrl` for programmatic access
  - Renders with `dangerouslySetInnerHTML` (safe post-sanitization)
- Public conversation page at `/conversation/{publicId}`.
- Per-message reactions (like/dislike) and comments with Markdown support.
- Conversation owner (session) can delete their own conversations.

### Owner Token & Self-Service Deletions
- The browser extension generates a per-install Owner Token and stores it in extension storage. The extension includes this token as the `X-Owner-Token` header on create calls (`/api/captures/create`) and auto-ingress (`/api/ingress`).
- The server stores only a SHA-256 hash of the token (optionally peppered via `OWNER_TOKEN_PEPPER`) on created `Capture`/`Conversation` records.
- Destructive actions are authorized if either:
  - The current session owns the item, or
  - The presented `X-Owner-Token` hashes to the stored `ownerTokenHash`.
- Manage page: visit `/manage` to paste an Owner Token and list/delete your Captures and Conversations from any device.

APIs (Owner Portal):
- `GET /api/owner/items` — requires `X-Owner-Token`; returns your captures and conversations.
- `POST /api/owner/delete-all` — requires `X-Owner-Token`; deletes all items matching the token.
- `DELETE /api/captures/{id}` — accepts `X-Owner-Token` (or session) to delete an capture by `publicId` or `captureId`.
- `DELETE /api/conversations/{publicId}` — accepts `X-Owner-Token` (or session) to delete a conversation.

Notes:
- CORS for extension calls includes `X-Owner-Token` where applicable.
- Treat the Owner Token like a password; do not share it publicly.

## Data Model (Prisma)
- `Session`: anonymous user session (cookie `sessionId`)
- `Conversation`: Full chat transcripts (private by default)
  - `publicId` (unique), `sourceUrl` (unique, canonical)
  - `accessLevel` enum: 'cip' | 'academic' | 'public'
  - `ownerTokenHash` (SHA-256 hashed for self-service deletion)
  - `ingressHtml` (full page HTML from extension)
  - Ordered `Message` records
- `Message`: Individual turns
  - `role`: 'user' | 'ai'
  - `content`: Sanitized HTML (images preserved) or empty string (placeholders)
  - `order`: Turn index
  - `meta`: `{ imageUrl?, rawHtml?, modelSlug? }`
  - Unique constraint on `[conversationId, order]`
- `Capture` (Capture): User-initiated public exchanges (user prompt + AI response)
  - `publicId` (unique), `captureId` (hash or provider ID)
  - `sourceUrl`, `messages[]` (JSON array)
  - `ownerTokenHash` for deletion
  - Unique constraint on `[sourceUrl, captureId]`
- `Annotation`: flexible JSON `data` store for reactions and comments

See `prisma/schema.prisma` for full schema details.

## Transcript Extraction Flow
1.  **Input**: User submits via the browser extension, a URL, or raw text.
2.  **Routing**:
  - **If Extension**: The primary interaction is creating a "Capture" (a user/AI turn pair), which is sent to the `/api/captures/create` endpoint. The auto-share flow for full conversations sends the page HTML to `/api/ingress` for an "upsert" operation based on the unique `sourceUrl`.
   - **If URL**: A dispatcher (`app/lib/transcript-sources/index.ts`) selects the correct provider scraper.
   - **If Text**: The LLM parsing flow is used.
3.  **Parsing**: HTML is parsed with `cheerio` to extract structured messages.
4.  **Sanitization**: All HTML content is sanitized with `sanitize-html` to remove dangerous elements, classes, styles, and event handlers while preserving images and safe formatting.
5.  **Persistence**: The sanitized messages, along with metadata (`sourceUrl`, `ingressHtml`, image URLs), are saved to the database.
6.  **Fallback**: If parsing fails, the input is stored with a placeholder message.

## APIs

### Ingest conversation from browser extension
POST `/api/ingress`
Body:
```json
{
  "html": "<html>...</html>",
  "sourceUrl": "https://chatgpt.com/c/...",
  "saveMode": "full" | "up_to_here" | "only_this",
  "targetTurnIndex": 5,
  "accessLevel": "cip" | "academic" | "public"
}
```
Headers:
`X-The-Transcripts-Ingress-Secret: <secret>`
Response:
```json
{
  "message": "Data received and processed.",
  "conversationId": "<publicId>",
  "conversationUrl": "https://.../conversation/<publicId>",
  "messages": [ { "role": "user|ai", "content": "...", "meta": {...} }, ... ],
  "parseStatus": "ok | parse_error"
}
```

Implementation notes:
- The ingress route performs in-place updates keyed by `(conversationId, order)` to preserve message IDs and retain any annotations; `accessLevel` is persisted on create/update.
- The status endpoint canonicalizes the `sourceUrl` (`protocol + hostname + pathname`) to match storage.

### Check if a conversation exists
GET `/api/conversations/lookup?sourceUrl=<encoded_url>`
Response (if found):
```json
{
  "found": true,
  "publicId": "<publicId>",
  "conversationUrl": "https://.../conversation/<publicId>"
}
```
Response (if not found):
```json
{
  "found": false
}
```

### Create and parse conversation (from UI)
POST `/api/conversations`
Body (either `transcript` or `url`):
```
```

### Status: saved turn indices for a source URL
GET `/api/ingress/status?sourceUrl=<encoded_url>`

Response:
```json
{
  "found": true,
  "savedOrders": [0,1,2,3]
}
```
Notes:
- A turn is considered saved if it has non-empty `content` or relevant `meta` (e.g., `imageUrl` or `rawHtml`).
- CORS is enabled; both Netlify dev proxy (`:8886`) and Next dev (`:3008`/`:3000`) are supported.

### Extension Dev Notes
- Content scripts never fetch directly (CSP). All network calls go via background messaging.
- Ensure host permissions include your dev API (e.g., `http://localhost:8886/*`).
- Load `browser-polyfill.js` before background/content code (Firefox MV3 supports listing background scripts). If timing issues reappear, consider `run_at: "document_start"` for content.
- Canonical URL: both frontend and backend use `protocol + hostname + pathname`. Keep implementations in sync.
- Debug: set `debug=true` in extension storage to see logs for canonical URL, `savedOrders`, and AI indices.
 - UI implementation: per-turn capsule is Shadow DOM-based and shared via `extensions/common/src/ui/capsule-core.ts`, used by both the extension and the sandbox. Inspect via `#shadow-root (open)` in DevTools.
 - Developer settings (popup): an "Interaction Mode" control can render thumbs or specific feedback alongside the capsule.

## Troubleshooting
- Open the browser console (page) and the extension background console.
- Look for logs prefixed with `Chat Commons:` (content script) and `Chat Commons(bg):` (background).
- Common messages:
  - `Refreshing status dots…` → status query triggered
  - `Saved orders from server [..]` → server state received
  - `Turn status { index, status }` → dot rendered state
  - `Auto-save successful.` / `Sync Failed` → global save lifecycle
  - Background: `status fetched`, `sendToCaptures ok` or error details
