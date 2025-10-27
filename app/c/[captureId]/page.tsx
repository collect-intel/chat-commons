import { prisma } from '@/app/lib/prisma';
import CaptureControls from './CaptureControls';
import CaptureWaiter from './CaptureWaiter';

export default async function CapturePage({
  params
}: {
  params: Promise<{ captureId: string }>
}) {
  const rawId = (await params).captureId;

  const capture = await (prisma as any).capture.findFirst({
    where: {
      OR: [
        { captureId: rawId },
        { publicId: rawId },
      ],
    },
    select: {
      publicId: true,
      sourceUrl: true,
      meta: true,
      createdAt: true,
      messages: {
        select: { id: true, role: true, content: true, order: true, annotations: true },
        orderBy: { order: 'asc' },
      },
    },
  });

  const notFound = !capture;

        const getAIName = () => {
    const provider = (capture as any)?.meta?.provider as string | undefined ?? (() => {
            try {
        const u = new URL((capture as any)?.sourceUrl || '');
              if (u.hostname.includes('chatgpt.com')) return 'chatgpt';
              if (u.hostname.includes('claude.ai')) return 'claude';
            } catch {}
            return undefined;
          })();
          switch (provider) {
            case 'chatgpt': return 'ChatGPT';
            case 'claude': return 'Claude';
            default: return 'AI Assistant';
          }
        };

        const getAIWithModel = () => {
          const name = getAIName();
    const model = ((capture as any)?.meta?.modelSlug as string | undefined)?.trim();
          return model && model.length > 0 ? `${name} (${model})` : name;
        };

        return (
    <main className="min-h-screen" style={{ background: 'var(--background)' }}>
      <div className="container mx-auto px-4 py-8">
        {notFound ? (
          <div className="text-center">
            <div className="animate-spin rounded-full border-4 border-gray-300 border-t-pink-500 h-12 w-12 mx-auto mb-4"></div>
            <p className="text-lg" style={{ color: 'var(--text-secondary)' }}>Preparing your capture…</p>
            <CaptureWaiter captureId={rawId} />
          </div>
        ) : (
          <div className="max-w-5xl mx-auto">
            <div className="text-center py-2 mb-6">
              <span className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Saved {new Date((capture as any).createdAt).toLocaleDateString()}
              </span>
            </div>
            <div className="space-y-6">
              {(capture as any).messages.map((msg: any, index: number) => (
                <div key={msg.id} className="relative">
                  {index > 0 && (
                    <div className="absolute w-0.5 bg-gradient-to-b to-transparent" style={{ height: '24px', left: '44px', top: '-24px', backgroundColor: 'var(--border)' }}></div>
                  )}
                  <div
                    className="flex items-start gap-4 p-6 rounded-xl shadow-sm transition-all border"
                    style={{ 
                      background: msg.role === 'user' ? 'var(--user-message)' : 'var(--ai-message)',
                      borderColor: msg.role === 'user' ? 'var(--user-message-border)' : 'var(--ai-message-border)'
                    }}
                  >
                    <div
                      className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shadow-lg ${
                        msg.role === 'user' 
                          ? 'bg-gradient-to-br from-blue-500 to-blue-600' 
                          : 'bg-gradient-to-br from-pink-500 to-purple-600'
                      }`}
                    >
                      {msg.role === 'user' ? (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 017 13s.879.5 2.5.5c0-1 .5-4 1.25-4.5.5 1 .786 1.293 1.371 1.879A2.99 2.99 0 0113 13a2.99 2.99 0 01-.879 2.121z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="mb-2">
                        <span className="inline-block px-3 py-1 rounded-full text-xs font-medium"
                          style={{
                            background: msg.role === 'user' ? 'var(--accent-primary)' : 'var(--accent-secondary)',
                            color: 'white',
                            opacity: 0.9
                          }}>
                          {msg.role === 'user' ? 'Human' : getAIWithModel()}
                        </span>
                      </div>
                      <div
                        className="prose prose-pink max-w-none"
                        dangerouslySetInnerHTML={{ __html: msg.content }}
                      />
                      {msg.role === 'ai' && (
                        <div className="mt-6 pt-5 border-t rounded-lg p-4" style={{ 
                          borderColor: 'var(--border)', 
                          background: 'var(--surface-elevated)',
                          border: '1px solid var(--border)'
                        }}>
                          <div className="mb-4">
                            <h3 className="text-base font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
                              💭 Help improve AI systems
                            </h3>
                            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                              Rate this response and share your thoughts to help researchers build better AI
                            </p>
                          </div>
                          <CaptureControls messageId={msg.id} initialAnnotations={msg.annotations} />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        </div>
    </main>
  );
}
