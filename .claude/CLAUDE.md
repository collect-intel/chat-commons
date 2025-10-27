# Chat Commons - Project Context for Claude Code

## Project Identity
- **Name**: Chat Commons
- **Purpose**: Open archive for AI conversations - capture, preserve, study AI chat exchanges
- **Organization**: Collective Intelligence Project (CIP)
- **Related**: weval.org for evaluations

## Architecture Overview

### Stack
- **Frontend**: Next.js 15.5 (App Router), React 19, TypeScript (strict), Tailwind 4
- **Backend**: Next.js API routes, Prisma 6.16 ORM
- **Database**: PostgreSQL via Supabase (pooled + direct URLs)
- **Deployment**: Netlify (local dev proxy port 8886)
- **Browser Extensions**: Manifest V3 (Chrome + Firefox), shared TypeScript codebase

### Data Flow
```
Extension (HTML capture) → Background Script → API /api/ingress OR /api/captures/create
                                                ↓
                                        Server-side parser (cheerio)
                                                ↓
                                        HTML sanitization (sanitize-html)
                                                ↓
                                        Database (PostgreSQL/Prisma)
                                                ↓
                                        Render pages with dangerouslySetInnerHTML
```

## Core Concepts

### 1. Chat Commons (Primary UX)
- **Definition**: Single user prompt + AI response pair (exchange)
- **Visibility**: PUBLIC by default
- **ID Types**:
  - `captureId`: hash-based or provider ID (used in optimistic URLs)
  - `publicId`: canonical UUID (server assigns, URL redirects to this)
- **Creation**: Click capture icon next to AI response → opens `/c/{captureId}` immediately → saves in background → redirects to `/c/{publicId}`
- **Storage**: Messages array in Capture table
- **Use Case**: Share specific AI insights

### 2. Conversations (Background/Analytics)
- **Definition**: Full chat transcripts
- **Visibility**: PRIVATE (not surfaced to end users)
- **Creation**: Auto-ingress when extension's "Automatic Sharing" toggle is ON
- **Storage**: Conversation table with ordered Message records
- **Canonical Key**: `sourceUrl` (protocol + hostname + pathname)
- **Updates**: Additive/upsert by sourceUrl - multiple saves merge into single record
- **Use Case**: Reparsing, analytics, research datasets

### 3. Save Modes (Ingress)
- `full`: Save entire conversation
- `up_to_here`: Save turns 0 through targetTurnIndex
- `only_this`: Save single turn pair (user + AI)
- Unsaved turns stored as empty placeholders to preserve structure

### 4. Access Levels (Conversations only)
- `cip`: Collective Intelligence Project internal only
- `academic`: Verified researchers with data-use agreements
- `public`: Fully public for maximum research utility

## Database Schema (Prisma)

### Key Models
```prisma
Session { id, createdAt, meta? }  // Anonymous user tracking

Conversation {
  publicId (unique)
  sourceUrl (unique)  // Canonical: protocol+hostname+pathname
  sessionId
  ownerTokenHash?     // SHA-256 hashed owner token
  accessLevel         // cip|academic|public
  originalTranscript?
  rawTranscript?
  ingressHtml?        // Full page HTML from extension
  messages[]          // Ordered Message records
  annotations[]
}

Message {
  role                // user|ai
  content             // HTML (sanitized) or empty string
  order               // Turn index
  meta?               // { imageUrl?, rawHtml?, modelSlug? }
  conversationId?     // NULL for capture messages
  captureId?           // NULL for conversation messages
  @@unique([conversationId, order])  // Prevents duplicate turns
}

Capture {
  publicId (unique)
  captureId            // Content hash or provider ID
  sourceUrl
  messages            // JSON array: [{ role, content, order, meta }]
  meta?               // { idType, provider, modelSlug, composition }
  sessionId
  ownerTokenHash?
  @@unique([sourceUrl, captureId])
}

Annotation {
  data                // Flexible JSON: { type, value, comment? }
  sessionId
  conversationId?
  messageId?
  @@unique([sessionId, messageId, data])
}
```

## Content Pipeline

### HTML Extraction (Extension)
**Location**: `extensions/common/src/content.ts`

Two parallel extraction functions:
1. **`extractTurnText()`**: Uses `.innerText` → for hashing capture IDs (consistent)
2. **`extractTurnHtml()`**: Uses `.innerHTML` → for actual content storage (preserves images)

Site-specific selectors in `extensions/common/src/config/selectors.ts`:
- ChatGPT: `[data-message-author-role] .markdown`
- Claude: `.font-claude-response .standard-markdown`
- Gemini: `model-response message-content .markdown`

### HTML Sanitization (Server)
**Location**: `app/lib/sanitize-html-content.ts`

Powered by `sanitize-html` package:
- **Removes**: All classes, styles, data-* attributes, event handlers, dangerous tags (script/iframe/object)
- **Preserves**: Safe structure (p/div/h1-6/ul/ol/li), images (src+alt only), links (href, adds target="_blank"), formatting (strong/em/code/pre), tables

Applied in:
1. `app/lib/html-parsers/chatgpt-parser.ts` (ingress HTML)
2. `app/lib/html-parsers/claude-parser.ts` (ingress HTML)
3. `app/api/captures/create/route.ts` (capture creation from extension)

### Rendering
**Capture Page**: `app/c/[captureId]/page.tsx` - Uses `dangerouslySetInnerHTML` (safe due to sanitization)
  - Public URL: `/c/{captureId}` or `/c/{publicId}` (shorter, more shareable)
**Conversation Page**: `app/conversation/[id]/page.tsx` - Uses `dangerouslySetInnerHTML`

## Extension Architecture

### File Structure
```
extensions/
├── common/              # Shared codebase (source of truth)
│   ├── src/            # TypeScript source
│   │   ├── content.ts  # Main content script (~900 lines)
│   │   ├── ui/         # Capsule, capture link, debug view
│   │   ├── config/     # Site selectors, features, origin
│   │   ├── net/        # API communication
│   │   └── state/      # Storage helpers
│   ├── dist/           # Compiled JS (esbuild output)
│   ├── popup/          # Popup UI (HTML/CSS/JS)
│   └── options.*       # Options page
├── chrome/             # Chrome-specific (manifest, icons)
└── firefox/            # Firefox-specific (manifest, icons)
```

### Build Process
```bash
pnpm build:ext           # esbuild: src/content.ts → dist/content.js
pnpm build:extension     # Full build + sync to chrome/firefox
pnpm watch:common        # Watch mode for development
```

### Production Build
```bash
INGRESS_SECRET="prod_secret" pnpm build:extension
# Output: build/chrome/ and build/firefox/ (ready for stores)
```

### Security Model
- **Development**: `INGRESS_SECRET` hardcoded as "SUPER_SECRET_VALUE" in `extensions/*/background.js`
- **Production**: `scripts/inject-secret.js` replaces with real secret during build
- **Owner Tokens**: Generated per-install, stored in extension storage, SHA-256 hashed on server

## API Endpoints

### Extension APIs
- `POST /api/ingress` - Full page HTML ingestion (auto-share)
  - Headers: `X-The-Transcripts-Ingress-Secret`, `X-Owner-Token`
  - Body: `{ html, sourceUrl, saveMode, targetTurnIndex?, accessLevel }`
- `GET /api/ingress/status?sourceUrl=...` - Get saved turn indices
- `POST /api/captures/create` - Create capture from extension click
  - Headers: `X-Owner-Token`
  - Body: `{ captureId, sourceUrl, messages[], meta }`

### Owner Portal APIs
- `GET /api/owner/items?page=1&pageSize=25` - List owned captures/conversations with pagination (requires `X-Owner-Token`)
  - Returns: `{ captures: [], conversations: [], counts: { captures: N, conversations: M }, page, pageSize }`
- `POST /api/owner/delete-all` - Delete all owned items (requires `X-Owner-Token`)
- `DELETE /api/captures/{id}` - Delete capture (session or token auth)
- `DELETE /api/conversations/{id}` - Delete conversation (session or token auth)

### Public APIs
- `POST /api/conversations` - Create from URL or text paste
- `GET /api/conversations/lookup?sourceUrl=...` - Check existence
- `GET /api/messages/subscribe` - SSE for live updates
- `POST /api/messages/{id}/annotations` - Add reaction/feedback

## Transcript Sources

### Browser Extension
- **Method**: Content script extracts HTML with `document.documentElement.innerHTML`
- **Parser**: `app/lib/html-parsers/` (cheerio-based, server-side)
- **Supported**: ChatGPT, Claude, Gemini, Bard

### URL Scraping
- **ChatGPT**: Playwright headless browser (`app/lib/transcript-sources/providers/chatgpt.ts`)
- **Claude**: ScrapingBee proxy to bypass Cloudflare (`app/lib/transcript-sources/providers/claude.ts`)

### Pasted Text
- **Method**: LLM-based turn detection via OpenRouter (Google Gemini 2.5 Flash Lite)
- **Service**: `app/lib/llm-service.ts` (unified LLM client interface)

## Key Utilities

### Authentication & Sessions
- `app/lib/session.ts` - Cookie-based session management
- `app/lib/owner-token.ts` - SHA-256 hashing with optional pepper
- `app/lib/auth.ts` - Auth helpers

### Services
- `app/lib/weval-service.ts` - Evaluation service integration (weval.org)
- `app/lib/cache-service.ts` - Caching utilities
- `app/lib/event-emitter.ts` - Event system for live updates

### Configuration
- `app/config.ts` - App-level configuration
- `app/types/schemas.ts` - Zod validation schemas
- `app/types/shared.ts` - Shared TypeScript types

## Development Workflow

### Local Development
```bash
# Terminal 1: Next.js dev server
pnpm dev                    # http://localhost:3000

# OR with Netlify proxy
netlify dev                 # http://localhost:8886 → :3000

# Terminal 2: Extension development
pnpm watch:common           # Auto-rebuild on changes

# Terminal 3 (optional): Capsule sandbox
pnpm sandbox                # http://localhost:3000/sandbox.html
```

### Loading Extension Locally
**Chrome**: `chrome://extensions` → Developer mode → Load unpacked → `extensions/chrome`
**Firefox**: `about:debugging` → Load Temporary Add-on → `extensions/firefox/manifest.json`

**Note**: After code changes, reload extension via browser's extension management page

### Testing
```bash
pnpm test          # API tests (Jest)
pnpm test:ext      # Extension tests
pnpm typecheck     # Strict TypeScript check
```

## Environment Variables

### Required
```env
DATABASE_URL=postgresql://...              # Supabase pooled connection
DIRECT_URL=postgresql://...                # Supabase direct (for migrations)
INGRESS_SECRET=...                         # Extension auth secret
```

### Optional
```env
OPENROUTER_API_KEY=sk-or-...              # LLM for text parsing
SCRAPINGBEE_API_KEY=...                   # Claude URL scraping
WEVAL_API_BASE_URL=http://localhost:8888  # Evaluation service
WEVAL_API_KEY=...                         # Weval auth
ADMIN_KEY=...                             # Admin dashboard access
OWNER_TOKEN_PEPPER=...                    # Optional salt for token hashing
```

## Common Patterns & Conventions

### URL Canonicalization
**Format**: `protocol://hostname/pathname` (no query, no hash, no trailing slash)
**Locations**:
- Client: `extensions/common/src/config/selectors.ts` → `getCanonicalUrl()`
- Server: `app/api/ingress/route.ts` → `getCanonicalUrl()`

### Owner Token Flow
1. Extension generates token on first install (32 random bytes, base64url)
2. Stored in `chrome.storage.local` under key `ownerToken`
3. Included as `X-Owner-Token` header on API calls
4. Server hashes with SHA-256 (+ optional pepper) before storage
5. Never stored in plaintext on server

### Extension Options Page
Users can manage their saved items via the extension options page:
- **Unified list**: Shows both captures and auto-saved conversations in a single chronological list
- **View links**: Each item has a link to view the capture or conversation on chatcommons.org
- **Badges**: "1 turn" for manual captures, "auto-saved" for background conversations
- **Pagination**: Shows 25 items at a time with "Load More" button
- **Individual delete**: Each item can be deleted individually
- **Bulk delete**: "Delete All" button removes all owned items at once

### Message Metadata
```typescript
meta: {
  imageUrl?: string        // Single image URL (first found)
  rawHtml?: string         // Fallback if content extraction fails
  modelSlug?: string       // AI model identifier (e.g., "gpt-5")
}
```

### Extension Debug Mode
- **Enable via Options:** Set `debug: true` in extension storage (via options page)
- **Production Override:** Add `?___debug_cc___` to any supported site URL to force-enable debug mode
  - Example: `https://chatgpt.com/c/abc123?___debug_cc___`
  - Example: `https://claude.ai/chat/xyz789?___debug_cc___`
  - Useful for production debugging without changing extension settings
- Logs prefixed with `[Captures]` in page console when enabled
- Background logs: `Chat Commons(bg):`
- Debug view (green overlay, bottom-right) only shown when debug is enabled
- Default: disabled in production, can be enabled per-user via options or URL override

## Known Quirks & Gotchas

1. **Extension Content Security Policy**: Content scripts cannot make direct fetch() calls → all network requests via background script messaging
2. **Capture ID vs Public ID**: Chat Commons use optimistic `captureId` initially (hash-based), redirect to `publicId` after server assigns
3. **Empty Messages**: Placeholder turns (unsaved) have empty `content` but preserve `order` for structure
4. **Conversation vs Capture**: Conversations are private auto-captures; Chat Commons are public user-initiated saves
5. **Parser Selection**: Based on `sourceUrl` hostname in `app/lib/html-parsers/index.ts`
6. **CORS**: All owner/ingress APIs have open CORS headers for extension access

## Recent Changes (Latest Commit)

**Commit**: `85359ed` - "Preserve images and HTML content with server-side sanitization"
- Added `extractTurnHtml()` function to extension (preserves HTML)
- Added `sanitize-html` package for server-side cleaning
- Created `app/lib/sanitize-html-content.ts` utility
- Applied sanitization in parsers and capture create API
- Replaced ReactMarkdown with `dangerouslySetInnerHTML` on capture page
- Removed redundant image display code from conversation page
- Result: Images now preserved in content, all HTML sanitized before storage

## File Change Patterns

When modifying functionality:
- **Extension logic**: Edit `extensions/common/src/*.ts` → rebuild with `pnpm build:ext`
- **Server parsing**: Edit `app/lib/html-parsers/*.ts`
- **API routes**: Edit `app/api/**/*.ts`
- **Database schema**: Edit `prisma/schema.prisma` → `pnpm prisma generate && pnpm prisma db push`
- **Always** run `pnpm typecheck` before committing

## Testing Strategy

- **Unit tests**: `app/**/*.test.ts` (Jest)
- **Extension tests**: `extensions/common/test/**/*.test.ts` (Jest)
- **Manual QA**: Load extension → test on ChatGPT/Claude/Gemini → verify capture creation + auto-share
- **Sandbox**: `http://localhost:3000/sandbox.html` for capsule UI testing

## Deployment

### Web App (Netlify)
- Auto-deploy from `main` branch
- Environment variables set in Netlify dashboard
- Build command: `pnpm build`
- Production URL: `https://chatcommons.org`

### Browser Extensions (Automated)

**Production Build Process:**
```bash
# Set environment variables for production
export APP_ORIGIN="https://chatcommons.org"
export INGRESS_SECRET="your-production-secret-key"

# One-command release (bumps patch version + builds + validates + zips)
pnpm release:ext:patch

# Or build without version bump
pnpm release:ext
```

**What happens during build:**
1. TypeScript compiled to JavaScript
2. `scripts/inject-secret.js` performs transformations:
   - Replaces `SUPER_SECRET_VALUE` → your production `INGRESS_SECRET`
   - Replaces `http://localhost:8886` → `https://chatcommons.org` in all files
   - **Strips localhost permissions from manifests** (removes `http://localhost:*` from `host_permissions`)
3. Extension validated (`scripts/ext-validate.js`)
4. ZIPs created: `build/captures-chrome-vX.Y.Z.zip` and `build/captures-firefox-vX.Y.Z.zip`

**Important**: Source manifests (`extensions/*/manifest.json`) **keep localhost permissions** for local development. The build process automatically removes them for production - never edit source manifests manually before release!

**Verification (optional but recommended):**
```bash
./scripts/verify-production-build.sh
# Checks: no localhost in manifests, secrets injected, all files present
```

**Upload:**
- Chrome Web Store: Upload `build/captures-chrome-vX.Y.Z.zip`
- Firefox AMO: Upload `build/captures-firefox-vX.Y.Z.zip`

**Environment Variables Required:**
- `APP_ORIGIN`: Production domain (e.g., `https://chatcommons.org`)
- `INGRESS_SECRET`: Shared secret for extension authentication (must match server)

## Critical Files Reference

### Extension Core
- `extensions/common/src/content.ts` - Main content script
- `extensions/common/src/config/selectors.ts` - Site-specific DOM selectors
- `extensions/chrome/background.js` - Chrome service worker
- `extensions/firefox/background.js` - Firefox background script

### Server Core
- `app/lib/html-parsers/chatgpt-parser.ts` - ChatGPT HTML parser
- `app/lib/html-parsers/claude-parser.ts` - Claude HTML parser
- `app/lib/sanitize-html-content.ts` - HTML sanitization utility
- `app/api/ingress/route.ts` - Extension ingress endpoint
- `app/api/captures/create/route.ts` - Capture creation endpoint

### Configuration
- `prisma/schema.prisma` - Database schema
- `netlify.toml` - Netlify configuration
- `next.config.ts` - Next.js configuration
- `package.json` - Scripts and dependencies

## Idioms & Best Practices

1. **Extension stays dumb**: Extract raw HTML, let server parse/sanitize
2. **Server is smart**: All parsing, validation, sanitization server-side
3. **Security by default**: Sanitize all HTML before storage
4. **Idempotent ingress**: Same sourceUrl → upsert, not duplicate
5. **Optimistic UI**: Open capture page immediately, save in background
6. **Owner tokens = passwords**: Treat with same security care
7. **TypeScript strict mode**: No implicit any, full type coverage
8. **Test before commit**: `pnpm typecheck` must pass

