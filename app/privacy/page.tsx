export default function PrivacyPage() {
  return (
    <div className="container mx-auto px-4 py-16 max-w-4xl">
      <h1 className="text-4xl font-bold mb-4">Privacy Policy</h1>

      <div className="text-sm text-gray-600 dark:text-gray-400 mb-8">
        <p><strong>Effective Date:</strong> October 26, 2025</p>
        <p><strong>Last Updated:</strong> October 26, 2025</p>
      </div>

      <div className="prose prose-lg dark:prose-invert max-w-none">
        <p className="lead text-xl text-gray-700 dark:text-gray-300 mb-8">
          Chat Commons is built and operated by the Collective Intelligence Project (CIP). This privacy policy explains what data we collect, how we use it, and your rights regarding your information.
        </p>

        <h2>Our Philosophy</h2>
        <p>Chat Commons exists to help researchers understand how AI systems work in real-world use. We collect only the data necessary for this purpose and give you full control over what you share.</p>

        <h2>What Data We Collect</h2>

        <h3>1. Extension Storage (Local Only)</h3>
        <p>Stored on your device, never transmitted unless you use the delete/manage features:</p>
        <ul>
          <li><strong>Owner Token</strong>: A randomly generated identifier (32 bytes) that lets you manage your saved items from any device. This is generated locally and stored in your browser's extension storage.</li>
          <li><strong>Preferences</strong>: Your auto-share toggle setting, data access level preference, visual theme choice, and debug mode setting.</li>
        </ul>

        <h3>2. Conversation Content (When You Choose to Share)</h3>
        <p>When you click the Capture button or enable automatic sharing:</p>
        <ul>
          <li><strong>Conversation HTML</strong>: The HTML content of AI conversations from supported sites (ChatGPT, Claude, Gemini). We extract the text and structure from the page.</li>
          <li><strong>Source URL</strong>: The canonical URL of the conversation (protocol + hostname + pathname only, no query parameters or fragments).</li>
          <li><strong>Messages</strong>: Individual user prompts and AI responses, sanitized on our server to remove dangerous code while preserving formatting and images.</li>
          <li><strong>Metadata</strong>: Detected AI model name (if available), timestamps, and conversation structure.</li>
        </ul>

        <h3>3. Anonymous Session Data</h3>
        <ul>
          <li><strong>Session Cookie</strong>: We use an anonymous session ID stored in a cookie to track which items you've created. This lets you delete your own items without creating an account.</li>
          <li><strong>Session ID is anonymous</strong>: It contains no personal information and cannot be linked to you without your Owner Token.</li>
        </ul>

        <h3>4. User Feedback (Optional)</h3>
        <ul>
          <li><strong>Annotations</strong>: If you add reactions (hearts, warnings) or comments to AI responses, we store these with your anonymous session ID.</li>
        </ul>

        <h2>What Data We Do NOT Collect</h2>
        <ul>
          <li>❌ <strong>No analytics or telemetry</strong>: We don't track how you use the extension or website</li>
          <li>❌ <strong>No advertising trackers</strong>: No third-party tracking pixels or ad networks</li>
          <li>❌ <strong>No personal information</strong>: We don't ask for or collect names, emails, phone numbers, or addresses</li>
          <li>❌ <strong>No browsing history</strong>: We only see the AI chat sites when you explicitly share content</li>
          <li>❌ <strong>No credentials</strong>: We never see your passwords or login information for AI services</li>
        </ul>

        <h2>How We Use Your Data</h2>

        <h3>Manual Captures (Capture Button)</h3>
        <p>When you click the Capture button next to an AI response:</p>
        <ol>
          <li>Content is sent to chatcommons.org</li>
          <li>HTML is sanitized on our server to remove scripts, styles, and dangerous elements</li>
          <li>A permanent URL is created (e.g., chatcommons.org/c/abc123)</li>
          <li>The capture is technically <strong>public</strong> but <strong>unlisted</strong> — only people with the URL can view it</li>
          <li>You can share this URL freely or keep it private</li>
        </ol>

        <h3>Automatic Sharing (Optional, OFF by Default)</h3>
        <p>When you enable "Automatic Sharing" in extension settings:</p>
        <ol>
          <li>Full conversations are saved in the background as you chat</li>
          <li>You choose who can access this data:
            <ul>
              <li><strong>CIP Only</strong>: Only Collective Intelligence Project researchers</li>
              <li><strong>Academic</strong>: Verified researchers at universities and institutions</li>
              <li><strong>Public</strong>: (Future option) Fully public for maximum research utility</li>
            </ul>
          </li>
          <li>These conversations are <strong>not made publicly browsable</strong> — they're stored for research analysis</li>
          <li>You can disable this at any time in extension settings</li>
        </ol>

        <h3>Research Use</h3>
        <p>Contributed data helps researchers:</p>
        <ul>
          <li>Study how AI systems perform in real-world conditions</li>
          <li>Identify failure patterns and safety issues</li>
          <li>Understand how different models handle various tasks</li>
          <li>Build better evaluation datasets for AI development</li>
        </ul>

        <h2>Data Security</h2>
        <ul>
          <li><strong>HTTPS Only</strong>: All communication between the extension and our servers uses encrypted HTTPS connections</li>
          <li><strong>Owner Tokens Hashed</strong>: Your owner token is hashed using SHA-256 (with optional pepper) before storage. We never store it in plaintext.</li>
          <li><strong>HTML Sanitization</strong>: All conversation HTML is sanitized server-side using the sanitize-html library to prevent code injection</li>
          <li><strong>Database Security</strong>: Conversation data is stored in a secure PostgreSQL database hosted on Supabase with access controls</li>
          <li><strong>No Plaintext Secrets</strong>: Authentication tokens and secrets are never logged or stored in plaintext</li>
        </ul>

        <h2>Your Rights and Controls</h2>

        <h3>View and Manage Your Data</h3>
        <ul>
          <li>Open the extension's Options page to see all your saved captures and auto-shared conversations</li>
          <li>Each item shows a timestamp and link to view it on chatcommons.org</li>
          <li>You can filter between manual captures and auto-saved conversations</li>
        </ul>

        <h3>Delete Your Data</h3>
        <p>You have several options to delete your data:</p>
        <ol>
          <li><strong>Delete Individual Items</strong>: Click the delete button next to any item in the Options page</li>
          <li><strong>Delete All Items</strong>: Click "Delete All" in the Options page to remove everything</li>
          <li><strong>Delete from Any Device</strong>: Use the "Manage" page at chatcommons.org/manage and paste your Owner Token to delete from any browser</li>
        </ol>
        <p><strong>Important</strong>: Deletion is permanent and cannot be undone.</p>

        <h3>Control What's Shared</h3>
        <ul>
          <li><strong>Disable Auto-Share</strong>: Turn off "Automatic Sharing" in Options to stop background saves</li>
          <li><strong>Change Access Level</strong>: Modify who can access your auto-shared conversations</li>
          <li><strong>Stop Using the Extension</strong>: Uninstall to stop all data collection; previously saved data can be deleted using your Owner Token</li>
        </ul>

        <h3>Export Your Data</h3>
        <p>Currently, we don't offer automated data export, but you can:</p>
        <ul>
          <li>View all your items in the Options page with direct links</li>
          <li>Copy content from the public URLs</li>
          <li>Contact us if you need a data export in a specific format</li>
        </ul>

        <h2>Third-Party Services</h2>
        <p>We use the following infrastructure providers:</p>
        <ul>
          <li><strong>Netlify</strong>: Web hosting for chatcommons.org</li>
          <li><strong>Supabase</strong>: PostgreSQL database hosting</li>
          <li><strong>Your AI Provider</strong>: The extension runs on ChatGPT, Claude, and Gemini pages, but we don't send any data to these providers — we only read what's already on your screen</li>
        </ul>
        <p>We do not share your data with any third parties for marketing, advertising, or analytics purposes.</p>

        <h2>AI Provider Sites</h2>
        <p>Chat Commons works by reading content from AI chat sites (ChatGPT, Claude, Gemini). Important notes:</p>
        <ul>
          <li><strong>We are not affiliated</strong> with OpenAI, Anthropic, Google, or any AI lab</li>
          <li><strong>We don't send them data</strong>: The extension only reads what's on your screen; we don't communicate with their APIs</li>
          <li><strong>Their policies apply</strong>: Your use of these AI services is governed by their own privacy policies and terms of service</li>
          <li><strong>We capture what you see</strong>: If an AI response contains personal information you shared, that will be included in your capture</li>
        </ul>

        <h2>Cookies</h2>
        <p>We use one cookie:</p>
        <ul>
          <li><strong>sessionId</strong>: An anonymous session identifier (httpOnly, secure in production, SameSite=lax) that lets you manage items you've created</li>
        </ul>
        <p>No tracking or advertising cookies are used.</p>

        <h2>Children's Privacy</h2>
        <p>Chat Commons is not intended for children under 13. We do not knowingly collect data from children. If you believe a child has used this service, please contact us.</p>

        <h2>Data Retention</h2>
        <ul>
          <li><strong>Manual Captures</strong>: Stored indefinitely unless you delete them</li>
          <li><strong>Auto-Shared Conversations</strong>: Stored for research purposes unless you delete them</li>
          <li><strong>Anonymous Sessions</strong>: Retained indefinitely but contain no personal information</li>
          <li><strong>Annotations</strong>: Retained with the associated content</li>
        </ul>

        <h2>Changes to This Policy</h2>
        <p>We may update this privacy policy to reflect changes in our practices or legal requirements. When we make changes:</p>
        <ul>
          <li>We'll update the "Last Updated" date at the top</li>
          <li>Significant changes will be announced on the Chat Commons website</li>
          <li>Continued use of the extension after changes means you accept the updated policy</li>
        </ul>

        <h2>International Data Transfers</h2>
        <p>Chat Commons is operated from the United States. If you use our service from outside the US, your data will be transferred to and processed in the United States. By using Chat Commons, you consent to this transfer.</p>

        <h2>Legal Basis for Processing (GDPR)</h2>
        <p>For users in the European Economic Area (EEA), our legal bases for processing your data are:</p>
        <ul>
          <li><strong>Consent</strong>: When you enable automatic sharing</li>
          <li><strong>Legitimate Interests</strong>: Operating the service, conducting research for the public good</li>
          <li><strong>Contract</strong>: Providing the service you requested when you click Capture</li>
        </ul>
        <p>You have the right to withdraw consent at any time by disabling auto-share or deleting your data.</p>

        <h2>Your Privacy Rights</h2>
        <p>Depending on your location, you may have rights including:</p>
        <ul>
          <li><strong>Access</strong>: Request a copy of your data</li>
          <li><strong>Correction</strong>: Request corrections to your data (limited, as we store conversation snapshots)</li>
          <li><strong>Deletion</strong>: Delete your data at any time via the extension or Manage page</li>
          <li><strong>Objection</strong>: Object to processing (opt out by disabling auto-share)</li>
          <li><strong>Portability</strong>: Request your data in a portable format</li>
        </ul>
        <p>To exercise these rights, use the extension's built-in tools or contact us at the email below.</p>

        <h2>Contact Us</h2>
        <p>For privacy questions, data requests, or concerns:</p>
        <ul>
          <li><strong>Email</strong>: support@chatcommons.org</li>
          <li><strong>Website</strong>: <a href="https://chatcommons.org">https://chatcommons.org</a></li>
          <li><strong>Organization</strong>: <a href="https://cip.org" target="_blank" rel="noopener noreferrer">Collective Intelligence Project</a></li>
        </ul>

        <h2>Transparency Commitment</h2>
        <p>Chat Commons is open source. You can review exactly how we handle data by examining our code at <a href="https://github.com/collect-intel/chat-commons" target="_blank" rel="noopener noreferrer">https://github.com/collect-intel/chat-commons</a>.</p>

        <hr className="my-8" />

        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6 text-center">
          <p className="text-lg font-semibold text-blue-900 dark:text-blue-100">
            Summary: We collect AI conversation content only when you choose to share it. We don't track you, sell data, or show ads. You control what's shared and can delete everything at any time.
          </p>
        </div>
      </div>
    </div>
  );
}
