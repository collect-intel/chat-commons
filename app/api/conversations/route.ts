import { NextResponse } from "next/server";
import { getModelResponse } from "@/app/lib/llm-service";
import { prisma } from "@/app/lib/prisma";
import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { extractFromUrl } from "@/app/lib/transcript-sources";
import type { Turn } from "@/app/lib/transcript-sources/types";
import { ConversationsBody, TurnSchema } from "@/app/types/schemas";

const SYSTEM_PROMPT = `You are a conversation analyzer. Your task is to analyze a text file that contains a conversation between a user and an AI assistant, where each non-empty line has been prefixed with "LINE{n}: ".

Your goal is to identify and mark the boundaries between user turns and AI turns in the conversation.

## Input Format
You will receive text where:
- Non-empty lines are prefixed with "LINE{n}: " (where n is sequential)
- Empty lines have no prefix
- The content represents a conversation transcript

**Important:** The input may be messy and degraded:
- Could be copied/pasted from a rendered web page (HTML converted to plain text)
- May have lost original formatting, indentation, or visual separators
- Structural elements like buttons, links, or UI components may appear as text
- Line breaks and spacing might be inconsistent or altered
- Some conversation markers might be incomplete or corrupted

## Output Format
Provide a simple list showing the line ranges for each conversational turn:

\`\`\`
user: L{start}-L{end}
ai: L{start}-L{end}
user: L{start}-L{end}
ai: L{start}-L{end}
...
\`\`\`

## Analysis Guidelines

1. **Primary: Look for explicit conversation markers:**
   - "ChatGPT said:" or similar AI indicators
   - "You said:" or "User:" or similar user indicators  
   - "Assistant:" or "AI:" markers
   - "Human:" or "Person:" markers
   - Any clear speaker attribution labels

2. **Structural delimiters and patterns:**
   - Horizontal rules or separators (---, ===, ___) 
   - Multiple consecutive empty lines indicating turn boundaries
   - Consistent indentation changes between speakers
   - Timestamp patterns that separate messages
   - Bullet points or numbering that indicate new speakers
   - Repeated formatting patterns (e.g., always 2 empty lines before user, 1 before AI)
   - Visual separators like asterisks (***) or other symbols

3. **Secondary: Look for conversation patterns if no explicit markers:**
   - User messages often start with questions, requests, or commands
   - AI responses typically contain explanations, code, or detailed helpful responses
   - Look for natural conversation flow and turn-taking

4. **Handle messy/degraded input:**
   - Expect web page artifacts like navigation elements, buttons, or UI text
   - Look for partial or corrupted conversation markers (e.g., "ChatGPT sa" instead of "ChatGPT said:")
   - Some formatting may be lost - rely more heavily on content patterns when structure is unclear
   - Ignore obviously non-conversational content (ads, menus, page headers/footers)
   - Multiple spaces or weird line breaks may indicate where formatting was lost

5. **Line range format:**
   - Use "L{number}" format for line references
   - Use "L{start}-L{end}" for ranges
   - Use "L{number}-___" if a turn continues to the end of the document

## Example Output:
\`\`\`
user: L1-L3
ai: L5-L12
user: L14-L15
ai: L17-L25
user: L27-L27
ai: L29-___
\`\`\`

Analyze the provided text and output only the line ranges in the specified format.`;

function preprocessTranscript(transcript: string): string {
  const lines = transcript.split("\n");
  const processedLines = lines.map((line, index) => {
    if (line.trim()) {
      return `LINE${index + 1}: ${line}`;
    }
    return line;
  });
  return processedLines.join("\n");
}

function parseLLMResponse(response: string) {
  const lines = response.trim().split("\n");
  const turnData = lines
    .map((line) => {
      const match = line.match(/(user|ai):\s*L(\d+)(?:-L?(\d+|___))?/);
      if (match) {
        const [, role, start, end] = match;
        return {
          role: role as "user" | "ai",
          start: parseInt(start, 10),
          end: end === "___" || !end ? -1 : parseInt(end, 10),
        };
      }
      return null;
    })
    .filter(Boolean);
  return turnData;
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const bodyParsed = ConversationsBody.safeParse(await request.json());
  if (!bodyParsed.success) {
    return NextResponse.json({ error: 'Invalid request body', details: bodyParsed.error.flatten() }, { status: 400 });
  }
  const { transcript, url } = bodyParsed.data;

  let messages: Turn[] = [];
  let rawTranscript = typeof transcript === "string" ? transcript : "";
  let parseStatus: "ok" | "llm_error" | "no_turns" | "url_error" = "ok";

  if (url && typeof url === "string") {
    console.log(`[API] Received URL submission: ${url}`);
    try {
      messages = await extractFromUrl(url);
      messages = (await Promise.all(messages.map(async (m) => TurnSchema.parseAsync(m)))) as Turn[];
      console.log(`[API] Extracted ${messages.length} messages from URL.`);
      if (messages.length === 0) {
        parseStatus = "url_error";
        console.warn('[API] URL extraction resulted in 0 messages.');
      }
      rawTranscript = messages.map(m => `${m.role}: ${m.content}`).join('\n\n---\n\n');
    } catch (e) {
      parseStatus = "url_error";
    }
  } else if (rawTranscript.trim()) {
    const processedTranscript = preprocessTranscript(rawTranscript.trim());

    let llmResponse: string | null = null;
    try {
      llmResponse = await getModelResponse({
        modelId: "openrouter:google/gemini-2.5-flash-lite",
        prompt: processedTranscript,
        systemPrompt: SYSTEM_PROMPT,
        useCache: false,
        timeout: 20000,
      });
    } catch (e) {
      parseStatus = "llm_error";
    }

    let turns: any[] = [];
    if (llmResponse) {
      try {
        turns = parseLLMResponse(llmResponse);
      } catch {
        parseStatus = "llm_error";
      }
    }

    const originalLines = rawTranscript.trim().split("\n");

    if (turns && turns.length > 0) {
      messages = turns.map((turn) => {
        const endLine = turn.end === -1 ? originalLines.length : turn.end;
        const content = originalLines.slice(turn.start - 1, endLine).join("\n");
        return {
          role: turn.role,
          content,
        };
      });
    }
  }

  if (messages.length === 0) {
    if (rawTranscript.trim()) {
      parseStatus = parseStatus === "ok" ? "no_turns" : parseStatus;
      console.log(`[API] No messages extracted, falling back to single message with status: ${parseStatus}`);
      messages = [{ role: "user", content: rawTranscript.trim() }];
    } else {
      console.error('[API] No transcript or URL provided, returning 400.');
      return NextResponse.json({ error: "Please paste a transcript or provide a URL." }, { status: 400 });
    }
  }

  try {
    const existingSessionId = cookieStore.get("sessionId")?.value;
    let sessionId = existingSessionId;
    if (!sessionId) {
      const session = await prisma.session.create({ data: {} });
      sessionId = session.id;
      cookieStore.set("sessionId", sessionId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      });
    }

    const conversation = await prisma.conversation.create({
      data: {
        originalTranscript: rawTranscript.trim(),
        sessionId: sessionId!,
        publicId: randomBytes(8).toString("hex"),
        messages: {
          create: messages.map((msg, index) => ({
            role: msg.role,
            content: msg.content,
            order: index,
            meta: msg.meta || undefined,
          })),
        },
      },
      include: {
        messages: true,
      },
    });

    return NextResponse.json({
      message: "Transcript received and processed.",
      conversationId: conversation.publicId,
      messages: conversation.messages,
      parseStatus,
    });
  } catch (error) {
    console.error("Error saving to database:", error);
    return NextResponse.json(
      { error: "Failed to save conversation." },
      { status: 500 }
    );
  }
}
