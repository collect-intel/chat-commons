import { getModelResponse } from "@/app/lib/llm-service";
import { META_PROMPT_TEMPLATE } from "@/app/lib/prompt-constants";
import { prisma } from "@/app/lib/prisma";
// Local minimal type for evaluation output. Replace with shared type when finalized.
type WevalEvaluation = {
  id?: string;
  data?: any;
  items?: any[];
  dataset?: { data: Array<{ id: string; conversation: any[]; ideal_completion: any[] }> };
  providers?: Array<{ name: string; role: "user" | "model" }>;
};
import { Conversation, Message, Annotation, Prisma } from '@prisma/client';

// Helper to extract the JSON content from the LLM's response
function parseJsonFromLlvmResponse(response: string): any {
  const jsonRegex = /<JSON>([\s\S]*?)<\/JSON>/;
  const match = response.match(jsonRegex);
  if (match && match[1]) {
    try {
      return JSON.parse(match[1]);
    } catch (error) {
      console.error("Failed to parse JSON from LLM response:", error);
      throw new Error("Invalid JSON format in LLM response");
    }
  }
  throw new Error("No JSON block found in LLM response");
}

export async function generateWevalBlueprint(
  conversationId: string,
  sessionId: string
): Promise<any> {
  const conversation = await prisma.conversation.findUnique({
    where: { publicId: conversationId },
    include: {
      messages: {
        orderBy: { order: "asc" },
        include: {
          annotations: {
            where: {
              sessionId: sessionId,
            },
          },
        },
      },
    },
  });

  if (!conversation) {
    throw new Error("Conversation not found or access denied.");
  }

  let formattedConversation = "";
  for (let i = 0; i < conversation.messages.length; i++) {
    const message = conversation.messages[i];
    if (message.role === "ai" && i > 0) {
      const userPrompt = conversation.messages[i - 1];
      if (userPrompt.role !== "user") continue;

      const userReaction = message.annotations.find(
        (a: any) => (a.data as Prisma.JsonObject)?.type === "reaction"
        // @ts-ignore
      )?.data?.value as "like" | "dislike" | undefined;

      const userComment = message.annotations.find(
        (a: any) => (a.data as Prisma.JsonObject)?.type === "comment"
        // @ts-ignore
      )?.data?.text as string | undefined;

      if (userReaction || userComment) {
        formattedConversation += `---\nUSER: ${userPrompt.content}\nAI: ${message.content}`;
        if (userReaction === "like") {
          formattedConversation += ` [USER LIKED THIS]`;
        } else if (userReaction === "dislike") {
          formattedConversation += ` [USER DISLIKED THIS]`;
        }

        if (userComment) {
          formattedConversation += `\n[USER COMMENTED: "${userComment}"]`;
        }
        formattedConversation += `\n`;
      }
    }
  }
  if (!formattedConversation.trim()) {
    throw new Error(
      "No feedback found in this conversation to generate an evaluation."
    );
  }
  formattedConversation += "---";

  const fullPrompt = `${META_PROMPT_TEMPLATE}\n\n**Conversation with Feedback:**\n${formattedConversation}`;

  const llmResponse = await getModelResponse({
    modelId: "openrouter:google/gemini-2.5-flash-lite",
    prompt: fullPrompt,
    temperature: 0.1,
    useCache: false,
    timeout: 30000,
  });

  if (!llmResponse) {
    throw new Error("LLM returned an empty response.");
  }

  const blueprintJson = parseJsonFromLlvmResponse(llmResponse);
  return blueprintJson;
}

export const buildEvaluation = async (
  conversation: Conversation & { messages: Message[], annotations: Annotation[] }
): Promise<WevalEvaluation> => {
  // This function is not fully implemented in the original file,
  // so it's left as a placeholder.
  // In a real scenario, this would process the conversation and annotations
  // to build a comprehensive evaluation.
  console.log("Building evaluation for conversation:", conversation.id);
  return {
    id: conversation.id,
    data: { summary: "Evaluation not yet implemented" },
    items: [],
  };
};

const getAnnotationValue = (
  annotations: Annotation[],
  messageId: string,
  key: string
) => {
  const annotation = annotations.find(
    (a) => a.messageId === messageId && (a.data as Prisma.JsonObject)?.[key]
  );
  return annotation ? (annotation.data as Prisma.JsonObject)?.[key] : undefined;
};

const getReaction = (
  annotations: Annotation[],
  messageId: string
): "like" | "dislike" | undefined => {
  const reaction = getAnnotationValue(annotations, messageId, 'reaction');
  if (typeof reaction === 'object' && reaction !== null && 'value' in reaction) {
    return (reaction as { value: "like" | "dislike" }).value;
  }
  return undefined;
};
