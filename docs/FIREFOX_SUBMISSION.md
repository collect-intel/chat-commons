# Firefox Extension Submission Guide

**Extension Name**: Chat Commons
**Extension ID**: chat-commons@chatcommons.org
**Version**: 1.0.0

## Repository Structure

This is a monorepo containing:
1. **Browser extension** (Chrome + Firefox) ← **What you're reviewing**
2. Next.js web app (backend that extension talks to)

### Extension Code (What to Review)

```
extensions/
├── common/src/        # Shared TypeScript source
├── firefox/           # Firefox-specific (manifest, background.js, icons)
└── chrome/            # Chrome-specific (for comparison)

scripts/               # Build scripts
└── inject-secret.js   # Injects production values at build time

build/firefox/         # Production build output (generated)
```

### Web App Code (Ignore for Extension Review)

`app/`, `prisma/`, `public/`, `next.config.ts`, `netlify.toml` - these are for the backend server.

## Build Instructions

### Quick Start
```bash
pnpm install

APP_ORIGIN="https://chatcommons.org" \
INGRESS_SECRET="ChatCommons101" \
pnpm build:extension

pnpm ext:zip
# Output: build/captures-firefox-v1.0.0.zip
```

### Prerequisites
- Node.js v18+ (tested on v22 LTS)
- pnpm v10.15.1+

### What the Build Does

1. **TypeScript Compilation**: `extensions/common/src/` → `extensions/common/dist/`
2. **Secret Injection** (`scripts/inject-secret.js`):
   - Replaces `SUPER_SECRET_VALUE` → production `INGRESS_SECRET`
   - Replaces `http://localhost:8886` → production `APP_ORIGIN`
   - **Removes localhost from manifest `host_permissions`**
3. **Validation**: Checks secrets injected, no placeholders remain
4. **Packaging**: Creates versioned ZIP

### Why Source Has Localhost

Source manifests keep `localhost` permissions for local development (developers test against `localhost:8886`). The build script automatically removes these for production. This separation allows local testing while ensuring production builds are clean.

### Verification Commands

```bash
# Check extension ID
unzip -p build/captures-firefox-v1.0.0.zip manifest.json | grep "chat-commons@chatcommons.org"

# Check no localhost (should return 0)
unzip -p build/captures-firefox-v1.0.0.zip manifest.json | grep -c "localhost"

# Check production origin
unzip -p build/captures-firefox-v1.0.0.zip config/origin.js | grep "chatcommons.org"

# Check secret injected (should return 0)
unzip -p build/captures-firefox-v1.0.0.zip background.js | grep -c "SUPER_SECRET_VALUE"
```

## Security & Code Review Notes

### innerHTML Usage (Expected Warnings)

The linter will flag innerHTML usage in `content.js`. These are safe:

**Static UI Templates** (lines ~767, 769, 889, 1044, 1094, 1250):
- Hardcoded string literals for SVG icons, modals, menus
- No user input, no dynamic content
- Used only for extension's own UI

Example:
```typescript
capsuleButton.innerHTML = `
  <svg viewBox="0 0 24 24" class="capsule-icon">
    <path d="M12 5v14m-7-7h14" />
  </svg>
`;
```

**Line 641** uses `ANNOTATIONS.map()`:
- ANNOTATIONS is a hardcoded constant array (line 393)
- All labels/values are developer-controlled strings
- No user input in this array

**Reading Page Content** (lines 234, 245):
- Extension reads innerHTML from page to extract conversation content
- Content sent to server for sanitization
- Server uses `sanitize-html` library to strip dangerous elements

**Shadow DOM Isolation**:
- All custom UI uses Shadow DOM (`attachShadow({ mode: 'open' })`)
- Completely isolated from page context
- No XSS risk between page and extension

### Data Collection

**Declaration**: `"required": ["none"]`

This extension does not collect telemetry or analytics. Data transmission only occurs when:
- User explicitly clicks "Capture" button (core functionality)
- User enables "Auto-sharing" in options (OFF by default, requires manual opt-in)

This is the explicit purpose users install the extension for, not background data collection.

### Permissions Justification

**Required**:
- `storage`: User preferences and authentication token (local only)
- `activeTab`: Detect current site for UI injection
- `scripting`: Inject capture UI components

**Host Permissions**:
- `chatgpt.com`, `claude.ai`, `gemini.google.com`, `bard.google.com`
- Only AI chat sites where extension provides value
- No localhost in production build

### Security Measures

1. **Content Security**: HTML sanitized server-side with `sanitize-html` library
2. **Authentication**: Shared secret (`INGRESS_SECRET`) for server auth
3. **Owner Tokens**: Generated locally, SHA-256 hashed on server, never plaintext
4. **HTTPS Only**: All communication to chatcommons.org over HTTPS
5. **Shadow DOM**: UI isolated from page scripts

## Code Structure

**Background Script** (`background.js`):
- Handles API communication with chatcommons.org
- Manages owner token generation/storage
- Proxies fetch requests (content scripts have CSP restrictions)

**Content Script** (`content.js`):
- Injects capture UI (buttons, indicators, modals)
- Extracts conversation HTML from page DOM
- Sends messages to background script for network

**Popup/Options**:
- User settings (auto-share, access level)
- View/manage saved items
- Delete owned captures

## Data Flow

1. User clicks "Capture" button on AI response
2. Content script extracts HTML from page DOM
3. Background script sends to `https://chatcommons.org/api/captures/create`
4. Server parses, sanitizes, stores in PostgreSQL
5. User redirected to: `https://chatcommons.org/c/{id}`
