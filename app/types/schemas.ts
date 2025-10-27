import { z } from 'zod';

export const AccessLevel = z.enum(['cip', 'academic', 'public']);
export const SaveMode = z.enum(['full', 'up_to_here', 'only_this']);

export const IngressBody = z.object({
  html: z.string().min(1).max(2_000_000),
  sourceUrl: z.string().url(),
  saveMode: SaveMode,
  targetTurnIndex: z.number().int().min(0).optional(),
  accessLevel: AccessLevel.optional(),
});

export const ConversationsBody = z
  .object({
    transcript: z.string().optional(),
    url: z.string().url().optional(),
  })
  .superRefine((val, ctx) => {
    const hasTranscript = Boolean(val.transcript);
    const hasUrl = Boolean(val.url);
    if (hasTranscript === hasUrl) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide either transcript or url, but not both',
        path: ['transcript'],
      });
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide either transcript or url, but not both',
        path: ['url'],
      });
    }
  });

export const TurnSchema = z.object({
  role: z.enum(['user', 'ai']),
  content: z.string(),
  meta: z.object({
    imgUrl: z.string().url().optional(),
    rawHtml: z.string().optional(),
  }).partial().optional(),
});


