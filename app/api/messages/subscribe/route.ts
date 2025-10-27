import { NextResponse } from 'next/server';
import emitter from '@/app/lib/event-emitter';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const messageIdsParam = searchParams.get('messageIds');

  if (!messageIdsParam) {
    return NextResponse.json({ error: 'messageIds parameter is required' }, { status: 400 });
  }

  const messageIds = messageIdsParam.split(',');

  const stream = new ReadableStream({
    start(controller) {
      const handleUpdate = (data: { messageId: string; annotations?: any[]; counts?: Record<string, number> }) => {
        if (messageIds.includes(data.messageId)) {
          controller.enqueue(`data: ${JSON.stringify(data)}\n\n`);
        }
      };

      emitter.on('annotation:update', handleUpdate);

      // Send a connection confirmation message
      controller.enqueue('event: connection\ndata: established\n\n');
      
      // Periodically send a keep-alive message every 15 seconds to prevent connection timeouts
      const keepAliveInterval = setInterval(() => {
        controller.enqueue(': keep-alive\n\n');
      }, 15000);

      request.signal.addEventListener('abort', () => {
        emitter.off('annotation:update', handleUpdate);
        clearInterval(keepAliveInterval);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
    },
  });
}
