import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { getSession } from "@/app/lib/session";
import yaml from 'js-yaml';

// Find a capture by either its publicId or its original (potentially non-unique) captureId
async function findCapture(captureId: string) {
  let capture = await prisma.capture.findUnique({
    where: { publicId: captureId },
    include: { messages: { orderBy: { order: 'asc' } } },
  });
  if (capture) return capture;

  capture = await prisma.capture.findFirst({
    where: { captureId: captureId },
    include: { messages: { orderBy: { order: 'asc' } } },
  });
  return capture;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ captureId: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { captureId } = await params;
    if (!captureId) {
      return NextResponse.json(
        { error: "captureId is required" },
        { status: 400 }
      );
    }

    const capture = await findCapture(captureId);

    if (!capture || capture.messages.length < 2) {
      return NextResponse.json({ error: "Capture not found or is incomplete" }, { status: 404 });
    }

    // The conversation context is all messages EXCEPT the last one.
    const conversationContext = capture.messages.slice(0, -1);
    if (conversationContext.length === 0) {
      return NextResponse.json({ error: "Capture is too short to provide context for comparison" }, { status: 400 });
    }

    // The last message is the one we are comparing against.
    const lastMessage = capture.messages[capture.messages.length - 1];
    if (lastMessage.role !== 'ai') {
      return NextResponse.json({ error: "The last message in the capture must be from the AI to be used for comparison" }, { status: 400 });
    }

    const blueprint = {
      title: `Capture Comparison for ${capture.id}`,
      models: [
        "openai:gpt-4o-mini",
        "anthropic:claude-3-haiku-20240307",
        "openrouter:google/gemma-3-12b-it"
      ],
      prompts: [
        {
          id: capture.id,
          messages: conversationContext.map((msg: any) => ({
            role: msg.role === 'ai' ? 'assistant' : 'user',
            content: msg.content,
          })),
        },
      ],
    };

    const blueprintJson = JSON.stringify(blueprint);

    const wevalApiBaseUrl = process.env.WEVAL_API_BASE_URL || "https://weval.org";
    const wevalApiUrl = `${wevalApiBaseUrl}/api/v1/evaluations/run`;
    const wevalApiKey = process.env.WEVAL_API_KEY;

    if (!wevalApiKey) {
      console.error("WEVAL_API_KEY is not configured.");
      return NextResponse.json({ error: "Weval API integration is not configured correctly on the server." }, { status: 500 });
    }

    const wevalResponse = await fetch(wevalApiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${wevalApiKey}`,
        "Content-Type": "application/json",
      },
      body: blueprintJson,
    });

    if (!wevalResponse.ok) {
      const errorBody = await wevalResponse.text();
      console.error(`[Weval API Error] Status: ${wevalResponse.status}, Body: ${errorBody}`);
      return NextResponse.json(
        { error: `The Weval API returned an error.`, details: errorBody },
        { status: 502 }
      );
    }

    const wevalRunData = await wevalResponse.json();

    const newRun = await prisma.wevalRun.create({
      data: {
        wevalRunId: wevalRunData.runId,
        status: "pending",
        capture: { connect: { id: capture.id } },
        session: { connect: { id: session.id } },
      },
    });

    return NextResponse.json({
      message: "Comparison run initiated successfully.",
      runId: newRun.id, // Our local run ID for polling
    });

  } catch (error: any) {
    console.error("[Run Capture Compare Error]", error);
    return NextResponse.json(
      { error: "An unexpected error occurred.", details: error.message },
      { status: 500 }
    );
  }
}
