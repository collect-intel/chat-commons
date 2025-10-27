import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { cookies } from "next/headers";

function buildReactionData(value: "like" | "dislike") {
  return { type: "reaction", value } as const;
}

async function getCounts(messageId: string) {
  const annotations = await prisma.annotation.findMany({
    where: { messageId },
    select: { data: true },
  });
  const likes = annotations.filter((a: any) => a?.data?.type === "reaction" && a?.data?.value === "like").length;
  const dislikes = annotations.filter((a: any) => a?.data?.type === "reaction" && a?.data?.value === "dislike").length;
  return { likes, dislikes };
}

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

    const { value } = await request.json();
    if (value !== "like" && value !== "dislike") {
      return NextResponse.json({ error: "Invalid reaction" }, { status: 400 });
    }

    await prisma.annotation.deleteMany({ where: { sessionId, messageId: id } });

    await prisma.annotation.create({
      data: {
        sessionId,
        messageId: id,
        data: buildReactionData(value) as any,
      },
    });

    const counts = await getCounts(id);
    return NextResponse.json({ ...counts, userReaction: value });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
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

    await prisma.annotation.deleteMany({ where: { sessionId, messageId: id } });

    const counts = await getCounts(id);
    return NextResponse.json({ ...counts, userReaction: undefined });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
