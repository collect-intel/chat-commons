# Capture Page: Feature Ideas & Future Directions

This document brainstorms features and future directions for the capture sharing page, aiming to expand its utility beyond simple sharing and feedback into a robust platform for collective AI analysis, evaluation, and improvement.

---

### 1. Cross-Model & Temporal Analysis

-   **Multi-Model Parallel Answers**: Display answers to the same user prompt from a panel of different models (e.g., GPT-4, Claude 3, Gemini, Llama 3) in a side-by-side view with a diffing mode.
-   **"Judge" Model Ranking**: Use a meta-model to rank and justify the best answer among the parallel responses, showing a consensus or dissent heatmap.
-   **Self-Consistency Runs**: For a given model, run the same prompt with N different seeds to measure output variability and assign a "consistency score."
-   **Time Travel & Drift Detection**: Re-run prompts on a weekly or monthly basis to track how model answers change over time. Provide a timeline view and alerts for significant drifts in behavior.
-   **Model Fingerprinting**: Capture and display detailed provenance for each response, including model name, version, and provider. Offer a "reproducibility badge" for captures with complete information.

### 2. Counterfactuals & Robustness Testing

-   **Prompt Perturbations**: Allow users to test model robustness by applying systematic variations to the original prompt:
    -   **Wording**: Synonyms, paraphrasing.
    -   **Tone**: Formal, casual, critical, humorous.
    -   **Audience**: For a child, an expert, a non-native speaker.
    -   **Language**: Translate and back-translate.
-   **Context Toggles**: Re-run prompts with different contexts enabled/disabled, such as RAG (Retrieval-Augmented Generation), requiring citations, or forbidding external knowledge.
-   **Adversarial Probes**: Provide a library of red-teaming templates to test for safety, bias, jailbreaks, and other vulnerabilities.
-   **Robustness Matrix**: Visualize test results in a grid where rows are prompt variants and columns are different models, with cells indicating pass/fail status.

### 3. Fact-Checking & Evidence Grounding

-   **Automated Claim Extraction & Verification**: Automatically identify factual claims in a response and perform a web search to find supporting or conflicting evidence, assigning a "cite coverage score."
-   **Evidence Attachment**: Allow users to attach URLs, documents, or screenshots as evidence, with a verdict (e.g., Correct, Partially Correct, Incorrect, Disputed).
-   **Evidence Wishlist**: For a dubious claim, let users specify "What kind of evidence would convince you?" to guide collective fact-checking.
-   **Hallucination Meter**: Integrate with external verifiers or use model-based checks to provide a score indicating the likelihood of hallucinated content.

### 4. Richer Evaluation & Feedback UX

-   **Span-Level Highlighting & Annotation**: Allow users to highlight specific spans of text and apply reason tags (e.g., `accurate`, `biased`, `creative`, `hallucination`, `good-writing`, `unsafe`). Attach hearts or flags to individual spans.
-   **Quick Rating Axes**: Simple sliders or smileys for key dimensions like Helpfulness, Truthfulness, and Safety. Add sliders for user's own Confidence in their rating and the perceived Impact of the issue.
-   **"Propose a Better Answer"**: A text box where users can submit a superior response, ideally with citations or explanations, displayed side-by-side with the original.
-   **Persona-Based Evaluation**: Guide users to evaluate the response from a specific perspective (e.g., "Review this as a doctor," "Does this work for a 10-year-old?").

### 5. Collections, Curation & Discovery

-   **Casebooks**: Allow users to curate collections of captures into "casebooks" that illustrate a specific phenomenon, model behavior, or research topic, complete with narrative descriptions and learning goals.
-   **Similarity Clustering**: Automatically group captures that demonstrate similar failure modes or address similar topics to create "phenomenon pages" (e.g., a page dedicated to "ESL misgrading").
-   **Trending & Discovery Dashboard**: Surface trending captures by topic, provider, or language. Show live heatmaps of reported issues.
-   **Saved Searches & Alerts**: Let users save complex search queries and receive notifications when new matching captures are created.

### 6. Escalation, Governance & Action

-   **One-Click "Report to Provider"**: Generate a pre-filled issue template (with capture content, IDs, and context) that users can easily copy or send to the relevant AI provider. Track the public status of the issue (Open → Acknowledged → Mitigated → Resolved).
-   **"Turn into Eval"**: A button to automatically convert a capture into a test case in a platform like Weval.org, tracking the model's pass/fail rate on that test over time.
-   **Behavioral Policy Proposals**: For identified failure patterns, allow users to attach short, normative policy statements (e.g., "The model should not give medical advice") and run lightweight polls to gauge community agreement.
-   **Inter-Annotator Agreement**: For captures with multiple critiques, display an "annotator reliability" badge based on the level of agreement, highlighting high-quality evaluations.

### 7. Learning & Public Understanding

-   **Lesson Builder**: An interface to embed a capture within a mini-module, complete with guiding questions, context, and takeaways for educational purposes.
-   **Interactive Quizzes**: Create simple quizzes from captures, like "Spot the bias" or "Which of these three responses is best?" with an explanation reveal.
-   **Translation & Accessibility Transforms**: On-demand translation of captures, side-by-side bilingual views, and reading-level adjustments.
-   **Text-to-Speech**: Make captures accessible via audio playback.

### 8. Privacy, Permanence & Control

-   **Smart Redaction Assistant**: A tool that suggests potential PII (Personally Identifiable Information) for redaction before a capture is made public, with a selective blur/blackout tool.
-   **Access Levels**: Granular controls for capture visibility (Public, Unlisted, Private) and options for expiring links.
-   **Immutable Archival (IPFS)**: An option to pin a capture to IPFS for a permanent, verifiable, and censorship-resistant record.
-   **Consent & Context Notes**: For captures in sensitive domains (e.g., mental health, legal advice), add a feature for creators to include consent notes or contextual disclaimers.

### 9. Social Features & Incentives

-   **Reputation System**: Award points or badges for high-signal annotations, well-curated casebooks, and provider-acknowledged bug reports. Display contributor leaderboards.
-   **Bounties & Grants**: A system for posting bounties on reproducible failures or robust fixes. Offer micro-grants for creating high-quality casebooks on important topics.
-   **Follow/Subscribe**: Allow users to follow a specific capture, a collection, or even a provider to get notifications on new activity, status changes, or fixes.

### 10. Sharing & Embeds

-   **Rich Social Cards**: Generate compelling preview cards for Twitter, Discord, etc., showing the prompt, first lines of the response, and live reaction counts.
-   **Lightweight Embeddable Widget**: A small, embeddable widget for blogs or documentation that displays a capture with its live feedback data.
-   **QR Codes**: Generate QR codes for captures to easily share in presentations, lectures, or classrooms.

### 11. Research, Operations & Tooling

-   **Data Export**: Allow researchers to export individual captures or collections in standard formats like JSONL or Parquet.
-   **API & Webhooks**: Provide an API for programmatic access and webhooks for events (e.g., new capture, new annotation) to integrate with other tools.
-   **Labeling Sprints**: A UI for organizing and managing "labeling sprints," where a group can work through a queue of captures to annotate them for a specific research purpose.
-   **Cost-Aware Operations**: For features involving model re-runs, provide cost estimates and tools for managing batch jobs efficiently, using caching and deduplication.

---

### Prioritization Sketch

#### Quick Wins (Low-Lift, High-Impact)

1.  **Span-Level Highlighting & Tagging**: The foundation for richer feedback.
2.  **"Propose a Better Answer"**: Immediately captures constructive, actionable data.
3.  **Quick Rating Axes (Helpful/True/Safe)**: Simple to implement, provides structured data quickly.
4.  **Data Export (JSONL/Markdown)**: Critical for engaging the research community.
5.  **User-Defined Tags & Follow Capture**: Easy way to start organizing and retaining user engagement.
6.  **Improved Social Share Card**: Drives traffic and provides better context on social platforms.

#### Deeper Bets (High-Impact, More Effort)

1.  **A/B Cross-Model Reruns with Diffing**: Core value proposition for comparative analysis.
2.  **"Turn into Eval" Pipeline**: Closes the loop from discovery to systematic testing.
3.  **Counterfactual Generator**: Powerful tool for deep robustness analysis.
4.  **Provider Issue Templates & Resolution Tracking**: Creates a valuable feedback channel to providers.
5.  **Casebooks & Curation Tools**: Empowers the community to create high-value, narrative-driven resources.
6.  **Similarity Clustering & Phenomenon Pages**: Surfaces patterns and insights automatically from the data.
