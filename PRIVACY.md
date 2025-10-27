# Privacy Policy for Chat Commons

**Effective Date:** October 26, 2025
**Last Updated:** October 26, 2025

Chat Commons is built and operated by the Collective Intelligence Project (CIP). This privacy policy explains what data we collect, how we use it, and your rights regarding your information.

## Our Philosophy

Chat Commons exists to help researchers understand how AI systems work in real-world use. We collect only the data necessary for this purpose and give you full control over what you share.

## What Data We Collect

### 1. Extension Storage (Local Only)

Stored on your device, never transmitted unless you use the delete/manage features:

- **Owner Token**: A randomly generated identifier (32 bytes) that lets you manage your saved items from any device. This is generated locally and stored in your browser's extension storage.
- **Preferences**: Your auto-share toggle setting, data access level preference, visual theme choice, and debug mode setting.

### 2. Conversation Content (When You Choose to Share)

When you click the Capture button or enable automatic sharing:

- **Conversation HTML**: The HTML content of AI conversations from supported sites (ChatGPT, Claude, Gemini). We extract the text and structure from the page.
- **Source URL**: The canonical URL of the conversation (protocol + hostname + pathname only, no query parameters or fragments).
- **Messages**: Individual user prompts and AI responses, sanitized on our server to remove dangerous code while preserving formatting and images.
- **Metadata**: Detected AI model name (if available), timestamps, and conversation structure.

### 3. Anonymous Session Data

- **Session Cookie**: We use an anonymous session ID stored in a cookie to track which items you've created. This lets you delete your own items without creating an account.
- **Session ID is anonymous**: It contains no personal information and cannot be linked to you without your Owner Token.

### 4. User Feedback (Optional)

- **Annotations**: If you add reactions (hearts, warnings) or comments to AI responses, we store these with your anonymous session ID.

## What Data We Do NOT Collect

- ❌ **No analytics or telemetry**: We don't track how you use the extension or website
- ❌ **No advertising trackers**: No third-party tracking pixels or ad networks
- ❌ **No personal information**: We don't ask for or collect names, emails, phone numbers, or addresses
- ❌ **No browsing history**: We only see the AI chat sites when you explicitly share content
- ❌ **No credentials**: We never see your passwords or login information for AI services

## How We Use Your Data

### Manual Captures (Capture Button)
When you click the Capture button next to an AI response:
1. Content is sent to chatcommons.org
2. HTML is sanitized on our server to remove scripts, styles, and dangerous elements
3. A permanent URL is created (e.g., chatcommons.org/c/abc123)
4. The capture is technically **public** but **unlisted** — only people with the URL can view it
5. You can share this URL freely or keep it private

### Automatic Sharing (Optional, OFF by Default)
When you enable "Automatic Sharing" in extension settings:
1. Full conversations are saved in the background as you chat
2. You choose who can access this data:
   - **CIP Only**: Only Collective Intelligence Project researchers
   - **Academic**: Verified researchers at universities and institutions
   - **Public**: (Future option) Fully public for maximum research utility
3. These conversations are **not made publicly browsable** — they're stored for research analysis
4. You can disable this at any time in extension settings

### Research Use
Contributed data helps researchers:
- Study how AI systems perform in real-world conditions
- Identify failure patterns and safety issues
- Understand how different models handle various tasks
- Build better evaluation datasets for AI development

## Data Security

- **HTTPS Only**: All communication between the extension and our servers uses encrypted HTTPS connections
- **Owner Tokens Hashed**: Your owner token is hashed using SHA-256 (with optional pepper) before storage. We never store it in plaintext.
- **HTML Sanitization**: All conversation HTML is sanitized server-side using the `sanitize-html` library to prevent code injection
- **Database Security**: Conversation data is stored in a secure PostgreSQL database hosted on Supabase with access controls
- **No Plaintext Secrets**: Authentication tokens and secrets are never logged or stored in plaintext

## Your Rights and Controls

### View and Manage Your Data
- Open the extension's Options page to see all your saved captures and auto-shared conversations
- Each item shows a timestamp and link to view it on chatcommons.org
- You can filter between manual captures and auto-saved conversations

### Delete Your Data
You have several options to delete your data:

1. **Delete Individual Items**: Click the delete button next to any item in the Options page
2. **Delete All Items**: Click "Delete All" in the Options page to remove everything
3. **Delete from Any Device**: Use the "Manage" page at chatcommons.org/manage and paste your Owner Token to delete from any browser

**Important**: Deletion is permanent and cannot be undone.

### Control What's Shared
- **Disable Auto-Share**: Turn off "Automatic Sharing" in Options to stop background saves
- **Change Access Level**: Modify who can access your auto-shared conversations
- **Stop Using the Extension**: Uninstall to stop all data collection; previously saved data can be deleted using your Owner Token

### Export Your Data
Currently, we don't offer automated data export, but you can:
- View all your items in the Options page with direct links
- Copy content from the public URLs
- Contact us if you need a data export in a specific format

## Third-Party Services

We use the following infrastructure providers:

- **Netlify**: Web hosting for chatcommons.org
- **Supabase**: PostgreSQL database hosting
- **Your AI Provider**: The extension runs on ChatGPT, Claude, and Gemini pages, but we don't send any data to these providers — we only read what's already on your screen

We do not share your data with any third parties for marketing, advertising, or analytics purposes.

## AI Provider Sites

Chat Commons works by reading content from AI chat sites (ChatGPT, Claude, Gemini). Important notes:

- **We are not affiliated** with OpenAI, Anthropic, Google, or any AI lab
- **We don't send them data**: The extension only reads what's on your screen; we don't communicate with their APIs
- **Their policies apply**: Your use of these AI services is governed by their own privacy policies and terms of service
- **We capture what you see**: If an AI response contains personal information you shared, that will be included in your capture

## Cookies

We use one cookie:

- **sessionId**: An anonymous session identifier (httpOnly, secure in production, SameSite=lax) that lets you manage items you've created

No tracking or advertising cookies are used.

## Children's Privacy

Chat Commons is not intended for children under 13. We do not knowingly collect data from children. If you believe a child has used this service, please contact us.

## Data Retention

- **Manual Captures**: Stored indefinitely unless you delete them
- **Auto-Shared Conversations**: Stored for research purposes unless you delete them
- **Anonymous Sessions**: Retained indefinitely but contain no personal information
- **Annotations**: Retained with the associated content

## Changes to This Policy

We may update this privacy policy to reflect changes in our practices or legal requirements. When we make changes:
- We'll update the "Last Updated" date at the top
- Significant changes will be announced on the Chat Commons website
- Continued use of the extension after changes means you accept the updated policy

## International Data Transfers

Chat Commons is operated from the United States. If you use our service from outside the US, your data will be transferred to and processed in the United States. By using Chat Commons, you consent to this transfer.

## Legal Basis for Processing (GDPR)

For users in the European Economic Area (EEA), our legal bases for processing your data are:

- **Consent**: When you enable automatic sharing
- **Legitimate Interests**: Operating the service, conducting research for the public good
- **Contract**: Providing the service you requested when you click Capture

You have the right to withdraw consent at any time by disabling auto-share or deleting your data.

## Your Privacy Rights

Depending on your location, you may have rights including:

- **Access**: Request a copy of your data
- **Correction**: Request corrections to your data (limited, as we store conversation snapshots)
- **Deletion**: Delete your data at any time via the extension or Manage page
- **Objection**: Object to processing (opt out by disabling auto-share)
- **Portability**: Request your data in a portable format

To exercise these rights, use the extension's built-in tools or contact us at the email below.

## Contact Us

For privacy questions, data requests, or concerns:

**Email**: support@chatcommons.org
**Website**: https://chatcommons.org
**Organization**: Collective Intelligence Project (https://cip.org)

## Transparency Commitment

Chat Commons is open source. You can review exactly how we handle data by examining our code at https://github.com/collect-intel/chat-commons.

---

**Summary**: We collect AI conversation content only when you choose to share it. We don't track you, sell data, or show ads. You control what's shared and can delete everything at any time.
