import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { Prisma } from "@prisma/client";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ runId: string }> }
) {
  try {
    const { runId } = await params;

    const localRun = await prisma.wevalRun.findUnique({
      where: { id: runId },
    });

    if (!localRun) {
      return NextResponse.json({ error: "Run not found" }, { status: 404 });
    }

    // Fetch the latest status from the Weval API
    const wevalApiBaseUrl = process.env.WEVAL_API_BASE_URL || "https://weval.org";
    const wevalApiUrl = `${wevalApiBaseUrl}/api/v1/evaluations/status/${localRun.wevalRunId}`;
    
    console.log(`[Weval Status] Polling Weval API at: ${wevalApiUrl}`);

    let wevalResponse;
    try {
        wevalResponse = await fetch(wevalApiUrl);
    } catch (error: any) {
        console.warn(`[Weval Status Fetch Error] Could not connect to Weval API for run ${localRun.wevalRunId}. Error: ${error.message}`);
        return NextResponse.json({
            status: localRun.status,
            message: "Could not connect to the Weval service to get the latest status. Please try again later.",
            lastUpdated: localRun.updatedAt,
            error: 'connection_failed',
        });
    }


    if (!wevalResponse.ok) {
      // If Weval API fails, return our last known status with an error indicator
      console.warn(`Failed to fetch status from Weval API for run ${localRun.wevalRunId}. Status: ${wevalResponse.status}`);
      return NextResponse.json({
        status: localRun.status,
        message: "Could not fetch latest status from Weval; returning last known status.",
        lastUpdated: localRun.updatedAt,
        error: 'api_error',
      });
    }
    
    const wevalStatus = await wevalResponse.json();

    // If the status is different from our last known status, update our DB
    if (wevalStatus.status !== localRun.status) {
      let finalPayload: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput | undefined = undefined;

      // If the run is complete, fetch the full result from the /result endpoint
      if (wevalStatus.status === 'completed') {
        const resultUrl = `${wevalApiBaseUrl}/api/v1/evaluations/result/${localRun.wevalRunId}`;
        console.log(`[Weval Status] Run completed. Fetching final result from: ${resultUrl}`);
        const resultResponse = await fetch(resultUrl);

        if (resultResponse.ok) {
          const resultData = await resultResponse.json();
          finalPayload = resultData.result as Prisma.InputJsonValue;
        } else {
          console.error(`[Weval Status] Failed to fetch result for completed run ${localRun.wevalRunId}. Status: ${resultResponse.status}`);
          // If result fetch fails, we should still update the status to completed
        }
      }

      const updatedRun = await prisma.wevalRun.update({
        where: { id: runId },
        data: {
          status: wevalStatus.status,
          resultPayload: finalPayload, // This will be null until the final result is fetched
        },
      });

      return NextResponse.json({
        status: updatedRun.status,
        message: wevalStatus.message,
        lastUpdated: updatedRun.updatedAt,
        payload: updatedRun.resultPayload,
      });
    }

    // If status has not changed, just return the current state from our DB
    return NextResponse.json({
      status: localRun.status,
      message: "Status unchanged.",
      lastUpdated: localRun.updatedAt,
      payload: localRun.resultPayload,
    });

  } catch (error: any) {
    console.error("[Get Weval Status Error]", error);
    return NextResponse.json(
      { error: "An unexpected error occurred.", details: error.message },
      { status: 500 }
    );
  }
}
