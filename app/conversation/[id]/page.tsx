import { prisma } from "@/app/lib/prisma";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import DeleteButton from "./DeleteButton";
// Read-only: remove feedback/annotation controls from conversation surface
import MessageImage from "@/app/components/MessageImage";
import ReparseButton from "./ReparseButton";
import CreateEvalButton from "./CreateEvalButton";
import { Prisma } from "@prisma/client";

const conversationWithDetails = Prisma.validator<Prisma.ConversationDefaultArgs>()({
  include: {
    messages: {
      orderBy: { order: "asc" },
      include: { annotations: true },
    },
  },
});
type ConversationWithDetails = Prisma.ConversationGetPayload<
  typeof conversationWithDetails
>;
type MessageWithAnnotations = ConversationWithDetails['messages'][0];

// This function processes messages to group consecutive empty ones for collapsing.
function groupEmptyMessages(messages: MessageWithAnnotations[], threshold = 1): (MessageWithAnnotations | { type: 'group'; count: number })[] {
  const processedMessages: (MessageWithAnnotations | { type: 'group'; count: number })[] = [];
  let i = 0;
  while (i < messages.length) {
    const message = messages[i];
    const isEmpty = !message.content && !(message.meta as any)?.imageUrl && !(message.meta as any)?.rawHtml;

    if (isEmpty) {
      let count = 0;
      let j = i;
      // Count consecutive empty messages, regardless of role
      while (j < messages.length) {
        const nextMessage = messages[j];
        const nextIsEmpty = !nextMessage.content && !(nextMessage.meta as any)?.imageUrl && !(nextMessage.meta as any)?.rawHtml;
        if (nextIsEmpty) {
          count++;
          j++;
        } else {
          break;
        }
      }

      if (count > threshold) {
        processedMessages.push({ type: 'group', count });
        i += count; // Skip the messages we've grouped
      } else {
        // If below threshold, just push them individually
        for(let k = 0; k < count; k++) {
          processedMessages.push(messages[i + k]);
        }
        i += count;
      }
    } else {
      processedMessages.push(message);
      i++;
    }
  }
  return processedMessages;
}

async function getConversation(
  id: string
): Promise<ConversationWithDetails | null> {
  const conversation = await prisma.conversation.findUnique({
    where: { publicId: id },
    include: {
      messages: {
        orderBy: {
          order: "asc",
        },
        include: {
          annotations: true,
        },
      },
    },
  });

  return conversation;
}

// A helper type for meta data on a message
type MessageMeta = {
  imageUrl?: string;
  rawHtml?: string;
  modelSlug?: string;
};

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ id:string }>;
}) {
  const { id } = await params;
  const cookieStore = await cookies();
  const sessionId = cookieStore.get("sessionId")?.value;
  const conversation = await getConversation(id);

  if (!conversation) {
    notFound();
  }

  const isOwner = sessionId === conversation.sessionId;
  const processedMessages = groupEmptyMessages(conversation.messages);

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--background)' }}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <header className="text-center py-12">
          <h1 className="conversation-title mb-3">Conversation</h1>
          <p className="conversation-subtitle mb-6">ID: {conversation.publicId}</p>
          <div className="flex justify-center items-center gap-4">
            {isOwner && sessionId && (
              <DeleteButton
                conversationId={conversation.publicId}
                sessionId={sessionId}
              />
            )}
            <CreateEvalButton conversationId={conversation.publicId} />
          </div>
        </header>
        
        <main className="max-w-4xl mx-auto">
          <div className="space-y-8">
            {processedMessages.map((messageOrGroup, index) => {
              if ('type' in messageOrGroup && messageOrGroup.type === 'group') {
                return (
                  <div key={`group-${index}`} className="flex justify-center my-4">
                    <div className="relative text-center px-4 py-2 rounded-full text-xs border"
                         style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
                      {messageOrGroup.count}  messages omitted
                    </div>
                  </div>
                );
              }

              const message = messageOrGroup as MessageWithAnnotations;
              const meta = message.meta as MessageMeta | null;
              // Read-only: do not derive interactive annotation state

              const isUser = message.role === "user";

              return (
                <div key={message.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-6`}>
                  <div className={`max-w-[85%] sm:max-w-[80%] lg:max-w-[75%] ${isUser ? 'ml-4 sm:ml-12' : 'mr-4 sm:mr-12'}`}>
                    {/* Message bubble */}
                    <div
                      className={`relative p-4 sm:p-6 rounded-2xl shadow-sm hover:shadow-md transition-all duration-200 ${
                        isUser
                          ? 'rounded-br-md'
                          : 'rounded-bl-md border-l-4'
                      }`}
                      style={{
                        backgroundColor: isUser ? 'var(--user-message)' : 'var(--ai-message)',
                        borderColor: isUser ? 'var(--user-message-border)' : 'var(--ai-message-border)',
                        borderLeftColor: !isUser ? 'var(--accent-primary)' : undefined,
                      }}
                    >
                      {/* Role indicator */}
                      <div className={`flex items-center gap-2 mb-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
                        <div 
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                            isUser 
                              ? 'text-white' 
                              : 'text-white'
                          }`}
                          style={{
                            backgroundColor: isUser ? 'var(--accent-primary)' : 'var(--accent-success)'
                          }}
                        >
                          {isUser ? 'U' : 'AI'}
                        </div>
                        <span className="message-meta font-medium capitalize">
                          {message.role}
                        </span>
                        {meta?.modelSlug && (
                          <span className="ml-2 text-xs font-mono px-2 py-1 rounded" style={{
                            backgroundColor: 'var(--surface-elevated)',
                            color: 'var(--text-secondary)',
                            border: '1px solid var(--border)'
                          }}>
                            {meta.modelSlug}
                          </span>
                        )}
                      </div>

                      {/* Message content */}
                      <div className="message-content">
                        {message.content ? (
                          <div 
                            className="whitespace-pre-wrap prose prose-sm max-w-none"
                            style={{ color: 'var(--text-primary)' }}
                            dangerouslySetInnerHTML={{ __html: message.content }} 
                          />
                        ) : meta?.imageUrl ? (
                          <MessageImage src={meta.imageUrl} />
                        ) : meta?.rawHtml ? (
                          <div 
                            className="opacity-70 prose prose-sm max-w-none" 
                            style={{ color: 'var(--text-secondary)' }}
                            dangerouslySetInnerHTML={{ __html: meta.rawHtml }} 
                          />
                        ) : (
                          <p className="text-sm italic" style={{ color: 'var(--text-muted)' }}>
                            [Empty message]
                          </p>
                        )}
                      </div>

                      {/* Read-only: feedback UI removed on conversation surface */}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </main>

        {/* Debug view - only in development */}
        {process.env.NODE_ENV === 'development' && (
          <div className="max-w-6xl mx-auto mt-12 mb-8">
            <details className="rounded-lg border" style={{ 
              backgroundColor: 'var(--surface)', 
              borderColor: 'var(--border)' 
            }}>
              <summary className="px-4 py-3 cursor-pointer font-medium text-sm" style={{ 
                color: 'var(--text-secondary)',
                backgroundColor: 'var(--surface-elevated)'
              }}>
                🐛 Debug View (Development Only)
              </summary>
              <div className="p-4 space-y-6">
                {/* Conversation metadata */}
                <div>
                  <h3 className="text-lg font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                    Conversation Metadata
                  </h3>
                  <div className="rounded-md p-4" style={{ 
                    backgroundColor: 'var(--surface-elevated)',
                    borderLeft: '4px solid var(--accent-primary)'
                  }}>
                    <pre className="text-xs overflow-x-auto" style={{ color: 'var(--text-secondary)' }}>
                      {JSON.stringify({
                        id: conversation.id,
                        publicId: conversation.publicId,
                        sessionId: conversation.sessionId,
                        isPublic: conversation.isPublic,
                        createdAt: conversation.createdAt,
                        updatedAt: conversation.updatedAt,
                        originalTranscript: conversation.originalTranscript,
                        sourceUrl: conversation.sourceUrl,
                        ingressHtml: conversation.ingressHtml ? `${conversation.ingressHtml.length} characters` : null,
                      }, null, 2)}
                    </pre>
                  </div>
                </div>

                {/* Raw Ingress HTML - the complete page HTML sent via browser extension */}
                {conversation.ingressHtml && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                      🌐 Complete Page HTML from Browser Extension
                      <span className="text-sm font-normal px-2 py-1 rounded" style={{ 
                        backgroundColor: 'var(--accent-warning)', 
                        color: 'white' 
                      }}>
                        {conversation.ingressHtml.length.toLocaleString()} characters
                      </span>
                    </h3>
                    <div className="rounded-md p-4" style={{ 
                      backgroundColor: 'var(--surface-elevated)',
                      borderLeft: '4px solid var(--accent-warning)'
                    }}>
                      <p className="text-sm mb-3" style={{ color: 'var(--text-secondary)' }}>
                        This is the complete HTML document that was captured by the browser extension from{' '}
                        {conversation.sourceUrl ? (
                          <a 
                            href={conversation.sourceUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="underline hover:no-underline"
                            style={{ color: 'var(--accent-primary)' }}
                          >
                            {conversation.sourceUrl}
                          </a>
                        ) : (
                          'the source page'
                        )}
                      </p>
                      <details className="mb-3">
                        <summary className="cursor-pointer text-sm font-medium mb-3 px-3 py-2 rounded border" style={{ 
                          color: 'var(--text-primary)',
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border)'
                        }}>
                          📄 View Complete Raw HTML ({conversation.ingressHtml.length.toLocaleString()} chars)
                        </summary>
                        <textarea 
                          readOnly
                          value={conversation.ingressHtml}
                          className="w-full h-96 p-3 text-xs font-mono border rounded mt-2"
                          style={{
                            backgroundColor: 'var(--surface)',
                            borderColor: 'var(--border)',
                            color: 'var(--text-primary)'
                          }}
                          placeholder="Raw HTML content..."
                        />
                      </details>
                      
                      {/* HTML Preview */}
                      <details>
                        <summary className="cursor-pointer text-sm font-medium mb-3 px-3 py-2 rounded border" style={{ 
                          color: 'var(--text-primary)',
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border)'
                        }}>
                          🖼️ Rendered HTML Preview (CAUTION: May execute scripts)
                        </summary>
                        <div className="border rounded p-4 mt-2 bg-white">
                          <iframe
                            srcDoc={conversation.ingressHtml}
                            className="w-full h-96 border-0"
                            sandbox="allow-same-origin"
                            title="HTML Preview"
                          />
                        </div>
                      </details>
                      <div className="mt-6">
                        <h4 className="text-sm font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                          Debug Actions
                        </h4>
                        <ReparseButton conversationId={conversation.publicId} />
                      </div>
                    </div>
                  </div>
                )}

                {/* Messages debug */}
                <div>
                  <h3 className="text-lg font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                    Messages Debug ({conversation.messages.length} messages)
                  </h3>
                  <div className="space-y-4">
                    {conversation.messages.map((message, index) => (
                      <div 
                        key={message.id}
                        className="rounded-md p-4 border-l-4"
                        style={{ 
                          backgroundColor: 'var(--surface-elevated)',
                          borderLeftColor: message.role === 'user' ? 'var(--accent-primary)' : 'var(--accent-success)'
                        }}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                            Message #{index + 1} ({message.role})
                          </span>
                          <span className="text-xs px-2 py-1 rounded" style={{ 
                            backgroundColor: 'var(--border)',
                            color: 'var(--text-muted)'
                          }}>
                            Order: {message.order}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          {/* Message metadata */}
                          <div>
                            <h4 className="text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                              Metadata
                            </h4>
                            <pre className="text-xs overflow-x-auto p-2 rounded" style={{ 
                              backgroundColor: 'var(--surface)',
                              color: 'var(--text-secondary)',
                              border: '1px solid var(--border)'
                            }}>
                              {JSON.stringify({
                                id: message.id,
                                role: message.role,
                                order: message.order,
                                createdAt: message.createdAt,
                                updatedAt: message.updatedAt,
                                meta: message.meta,
                                annotationsCount: message.annotations?.length || 0
                              }, null, 2)}
                            </pre>
                          </div>

                          {/* Message content */}
                          <div>
                            <h4 className="text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                              Content ({message.content?.length || 0} characters)
                            </h4>
                            <textarea 
                              readOnly
                              value={message.content || 'No content'}
                              className="w-full h-32 p-2 text-xs font-mono border rounded resize-none"
                              style={{
                                backgroundColor: 'var(--surface)',
                                borderColor: 'var(--border)',
                                color: 'var(--text-primary)'
                              }}
                            />
                          </div>
                        </div>

                        {/* Annotations */}
                        {message.annotations && message.annotations.length > 0 && (
                          <div className="mt-4">
                            <h4 className="text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                              Annotations ({message.annotations.length})
                            </h4>
                            <pre className="text-xs overflow-x-auto p-2 rounded" style={{ 
                              backgroundColor: 'var(--surface)',
                              color: 'var(--text-secondary)',
                              border: '1px solid var(--border)'
                            }}>
                              {JSON.stringify(message.annotations, null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </details>
          </div>
        )}
      </div>
    </div>
  );
}
