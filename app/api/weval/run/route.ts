import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/app/lib/prisma";
import { generateWevalBlueprint } from "@/app/lib/weval-service";

export async function POST(req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get("sessionId")?.value;

    if (!sessionId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { conversationId } = await req.json();
    if (!conversationId) {
      return NextResponse.json(
        { error: "conversationId is required" },
        { status: 400 }
      );
    }

    // 1. Generate the blueprint
    let blueprint;
    try {
      blueprint = await generateWevalBlueprint(conversationId, sessionId);
    } catch (error: any) {
      console.error("[Weval Blueprint Generation Error]", error);
      // This catches errors from the LLM, like malformed JSON
      return NextResponse.json(
        { error: `Failed to generate the evaluation blueprint. The AI model may have returned an invalid format. Details: ${error.message}` },
        { status: 502 } // Bad Gateway, since we failed to talk to the LLM correctly
      );
    }
    
    const blueprintYaml = JSON.stringify(blueprint);

    // 2. Submit to Weval API
    const wevalApiBaseUrl = process.env.WEVAL_API_BASE_URL || "https://weval.org";
    const wevalApiUrl = `${wevalApiBaseUrl}/api/v1/evaluations/run`;
    const wevalApiKey = process.env.WEVAL_API_KEY;

    console.log(`[Weval Run] Submitting to Weval API at: ${wevalApiUrl}`);
    console.log(`[Weval Run] Blueprint Payload:\n---\n${blueprintYaml}\n---`);

    if (!wevalApiKey) {
      // This is a server configuration error, so it's a 500
      console.error("WEVAL_API_KEY is not configured.");
      return NextResponse.json({ error: "Weval API integration is not configured correctly on the server." }, { status: 500 });
    }

    let wevalResponse;
    try {
      wevalResponse = await fetch(wevalApiUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${wevalApiKey}`,
          "Content-Type": "application/yaml",
        },
        body: blueprintYaml,
      });
    } catch (error: any) {
        console.error("[Weval API Connection Error]", error);
        return NextResponse.json(
            { error: `Could not connect to the Weval API at ${wevalApiBaseUrl}. Please ensure the service is running and accessible.` },
            { status: 503 } // Service Unavailable
        );
    }


    if (!wevalResponse.ok) {
      const errorBody = await wevalResponse.text();
      console.error(`[Weval API Error] Status: ${wevalResponse.status}, Body: ${errorBody}`);
      return NextResponse.json(
        { error: `The Weval API returned an error. Status: ${wevalResponse.status}. Details: ${errorBody}` },
        { status: 502 } // Bad Gateway
      );
    }

    const wevalRunData = await wevalResponse.json();

    // 3. Save the run to our database
    const newRun = await prisma.wevalRun.create({
      data: {
        wevalRunId: wevalRunData.runId,
        status: "pending",
        conversation: { connect: { publicId: conversationId } },
        session: { connect: { id: sessionId } },
      },
    });

    return NextResponse.json({
      message: "Evaluation run initiated successfully.",
      runId: newRun.id,
      wevalRunId: wevalRunData.runId,
      statusUrl: wevalRunData.statusUrl,
    });
  } catch (error: any) {
    console.error("[Run Weval Eval Error]", error);
    return NextResponse.json(
      { error: "An unexpected error occurred.", details: error.message },
      { status: 500 }
    );
  }
}
