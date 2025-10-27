import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { getSession } from "@/app/lib/session";

// Unified capsule annotation values accepted from the extension
const ALLOWED_FEEDBACK = ["like", "flawed", "biased", "surprising"];

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: messageId } = await params;
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "No session" }, { status: 401 });
    }

    const { value } = await request.json();
    if (!value || !ALLOWED_FEEDBACK.includes(value)) {
      return NextResponse.json({ error: "Invalid feedback value" }, { status: 400 });
    }

    // Allow multiple feedback values per message/session but dedupe exact repeats
    await prisma.annotation.deleteMany({
      where: {
        sessionId: session.id,
        messageId,
        AND: [
          { data: { path: ['type'], equals: 'feedback' } },
          { data: { path: ['value'], equals: value } },
        ],
      },
    });
    await prisma.annotation.create({
      data: {
        sessionId: session.id,
        messageId,
        data: { type: "feedback", value } as any,
      },
    });

    const annotations = await prisma.annotation.findMany({
        where: { messageId, data: { path: ['type'], equals: 'feedback' } },
        select: { data: true },
    });

    const counts = ALLOWED_FEEDBACK.reduce((acc, val) => {
        acc[val] = annotations.filter((a: any) => a.data.value === val).length;
        return acc;
    }, {} as Record<string, number>);


    return NextResponse.json({ status: "ok", counts });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to process feedback" }, { status: 500 });
  }
}
