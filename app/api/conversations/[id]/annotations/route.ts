import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/app/lib/prisma";
import { Prisma } from "@prisma/client";

type AnnotationData = {
  type: string;
  [key: string]: unknown;
}

function isAnnotationData(data: unknown): data is AnnotationData {
  return typeof data === 'object' && data !== null && 'type' in data;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Await cookies and params as required by Next.js dynamic APIs
    const cookieStore = await cookies();
    const { id: publicId } = await params;
    const sessionId = cookieStore.get("sessionId")?.value;

    if (!sessionId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const conversation = await prisma.conversation.findUnique({
      where: { publicId },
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
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    const hasAnyAnnotations = conversation.messages.some(
      (m) => m.annotations.length > 0
    );
    const hasReactionAnnotations = conversation.messages.some((m) =>
      m.annotations.some((a) => isAnnotationData(a.data) && a.data.type === "reaction")
    );

    if (hasAnyAnnotations && !hasReactionAnnotations) {
      return NextResponse.json(
        {
          error:
            "You have not provided any reactions (likes/dislikes) for this conversation yet. Evaluations require at least one reaction.",
        },
        { status: 400 }
      );
    }

    // We only care about AI messages that have annotations from this user.
    const messagesWithUserAnnotations = conversation.messages
      .map((message, index) => {
        const reactionAnnotationsOnMessage = message.annotations.filter(
          (a) => isAnnotationData(a.data) && a.data.type === "reaction"
        );
        if (message.role === "ai" && reactionAnnotationsOnMessage.length > 0) {
          // Find the preceding user message to provide context
          let userPrompt = null;
          if (index > 0 && conversation.messages[index - 1].role === "user") {
            userPrompt = conversation.messages[index - 1].content;
          }

          const reactionAnnotation = reactionAnnotationsOnMessage[0]
            .data as AnnotationData;

          const commentAnnotation = message.annotations.find(
            (a) => isAnnotationData(a.data) && a.data.type === "comment"
          );
          const commentText = commentAnnotation
            ? (commentAnnotation.data as AnnotationData)?.text
            : null;

          return {
            userPrompt: userPrompt,
            aiResponse: message.content,
            reaction: reactionAnnotation?.value, // 'like' or 'dislike'
            comment: commentText,
          };
        }
        return null;
      })
      .filter(Boolean);

    return NextResponse.json(messagesWithUserAnnotations);
  } catch (error) {
    console.error("[GET Annotations Error]", error);
    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
