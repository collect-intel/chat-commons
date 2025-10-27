import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { cookies } from "next/headers";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const [{ id }, cookieStore] = await Promise.all([context.params, cookies()]);
    let sessionId = cookieStore.get("sessionId")?.value;
    if (!sessionId) {
      const session = await prisma.session.create({ data: {} });
      cookieStore.set("sessionId", session.id, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      });
      sessionId = session.id;
    }

    const { text } = await request.json();
    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return NextResponse.json({ error: "Comment text required" }, { status: 400 });
    }

    const created = await prisma.annotation.create({
      data: {
        sessionId,
        messageId: id,
        data: { type: "comment", text } as any,
      },
    });

    return NextResponse.json({ id: created.id });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const [{ id }, cookieStore] = await Promise.all([context.params, cookies()]);
    const sessionId = cookieStore.get("sessionId")?.value;
    if (!sessionId) {
      return NextResponse.json({ error: "No session" }, { status: 401 });
    }

    const { annotationId } = await request.json();
    if (!annotationId) {
      return NextResponse.json({ error: "annotationId required" }, { status: 400 });
    }

    await prisma.annotation.deleteMany({ where: { id: annotationId, sessionId, messageId: id } });

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
