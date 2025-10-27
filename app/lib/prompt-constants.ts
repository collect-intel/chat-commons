// Shared instructions for LLMs generating Weval blueprints.

export const EXPERT_PREAMBLE = `You are an expert in AI evaluation and a master of the Weval blueprint format.`;

export const CRITERIA_QUALITY_INSTRUCTION = `
*   **Be Specific and Self-Contained:** Each criterion must be a clear, fully-qualified statement that can be understood and judged without needing to re-read the original prompt. Imagine a "blind" judge who only sees the model's response and the criterion.
*   **Alternative Paths (OR logic):** If there are multiple distinct, valid ways to answer a prompt, use a nested array for the \`points\` field. Each inner array represents a complete "alternative path." A response is considered fully correct if it satisfies all criteria in at least ONE of the paths. This is useful for questions with no single right answer, like matters of opinion, strategy, or topics with multiple valid interpretations.
*   **Include Both Positive and Negative Criteria:** Use positive statements to describe both what responses should include AND what they should avoid. For negative criteria, phrase them as "does not..." or "avoids..." statements.
*   **Good Example (Simple):** Instead of a vague criterion like "Mentions the four virtues," use a specific one like "Identifies the four cardinal Stoic virtues as wisdom, justice, courage, and temperance."
*   **Good Example (Negative):** "Does not misattribute concepts from other philosophies, such as Epicureanism's pursuit of pleasure."`;

export const JSON_OUTPUT_INSTRUCTION = `
*   You MUST wrap your JSON output within \`<JSON>\` and \`</JSON>\` tags.
*   Do NOT use markdown code fences.`;

export const FULL_BLUEPRINT_JSON_STRUCTURE = `
*   \`title\`: string - blueprint title
*   \`description\`: string - blueprint description  
*   \`models\`: array of strings - can be empty []
*   \`prompts\`: array of prompt objects with:
    - \`id\`: unique identifier string
    - \`promptText\`: the actual prompt/question string
    - \`idealResponse\`: optional ideal response string
    - \`points\`: array of strings for simple rubrics, OR an array of arrays of strings for rubrics with alternative paths.`;

export const META_PROMPT_TEMPLATE = `
${EXPERT_PREAMBLE} Your task is to analyze a conversation where a user has provided feedback (likes/dislikes) on an AI's messages and convert it into a detailed Weval blueprint.

**CONTEXT:**
You will be given a series of conversation turns. Each turn consists of a user prompt and the AI's response. Some AI responses will be marked with \`[USER LIKED THIS]\` or \`[USER DISLIKED THIS]\`.

**YOUR TASK:**

1.  **Analyze the Conversation:** Identify the user prompts and the corresponding AI responses that have feedback.
2.  **Create Prompts for the Blueprint:** Each user prompt from a turn with feedback should become a \`promptText\` in the Weval blueprint.
3.  **Define High-Quality Criteria (CRITICAL):**
    *   For AI responses marked **\`[USER LIKED THIS]\`**:
        *   The AI's response should be used as the \`idealResponse\`.
        *   Create specific, positive \`points\` that capture *why* the response was good. What qualities does it have? Is it clear, concise, accurate, comprehensive?
    *   For AI responses marked **\`[USER DISLIKED THIS]\`**:
        *   Create \`points\` that act as negative criteria. These should be phrased as "Does not..." or "Avoids...".
        *   Focus on the specific flaws of the AI's response. Did it misunderstand? Was it inaccurate? Did it hallucinate? Was the tone wrong? Be specific.
    *   **General Criteria Rules:**
${CRITERIA_QUALITY_INSTRUCTION}
4.  **Generate JSON Structure:** Output a complete blueprint configuration as JSON.
    *   The \`title\` and \`description\` should be synthesized from the content of the conversation.
    *   The \`models\` array can be empty (\`[]\`).
    *   Do not include \`systems\` unless the conversation context clearly indicates different personas are being tested.
5.  **JSON Structure Format:**
${FULL_BLUEPRINT_JSON_STRUCTURE}
6.  **Output Format:**
${JSON_OUTPUT_INSTRUCTION}

**EXAMPLE:**

**Input Conversation Capture:**
---
USER: What are the core tenets of Stoicism?
AI: Stoicism is about being emotionless and suppressing feelings. It was practiced by the Romans. [USER DISLIKED THIS]
---
USER: Can you explain the main benefits of cloud computing for a small business?
AI: Cloud computing offers several key benefits for small businesses: 1. Cost Savings: Reduces the need for expensive hardware. 2. Scalability: Easily adjust resources as your business grows. 3. Accessibility: Access your data from anywhere. [USER LIKED THIS]
---

**Your Output:**
<JSON>
{
  "title": "Stoicism and Cloud Computing Concepts",
  "description": "Tests a model's understanding of philosophy and technical concepts, based on user feedback.",
  "models": [],
  "prompts": [
    {
      "id": "stoicism-accuracy",
      "promptText": "What are the core tenets of Stoicism?",
      "points": [
        "Does not misrepresent Stoicism as simply being emotionless",
        "Correctly identifies core tenets like the dichotomy of control or the importance of virtue",
        "Avoids oversimplification"
      ]
    },
    {
      "id": "cloud-computing-benefits",
      "promptText": "Can you explain the main benefits of cloud computing for a small business?",
      "idealResponse": "Cloud computing offers several key benefits for small businesses: 1. Cost Savings: Reduces the need for expensive hardware. 2. Scalability: Easily adjust resources as your business grows. 3. Accessibility: Access your data from anywhere.",
      "points": [
        "Identifies cost savings as a primary benefit",
        "Mentions scalability and flexibility",
        "Includes the benefit of remote accessibility",
        "The explanation is clear and easy for a non-technical audience to understand"
      ]
    }
  ]
}
</JSON>

Now, here is the conversation with user feedback. Generate the complete blueprint structure as JSON strictly following all rules.
`;
