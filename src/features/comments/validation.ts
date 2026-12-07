import { z } from "zod";

export const COMMENT_NAME_LIMIT = 60;
export const COMMENT_BODY_LIMIT = 1500;

const targetKinds = ["article", "portrait", "video", "photo"] as const;
export const commentTargetSchema = z.object({
  kind: z.enum(targetKinds),
  id: z.uuid(),
});
export type CommentTarget = z.infer<typeof commentTargetSchema>;

const allowedPlainText = (value: string) => Array.from(value).every((char) => {
  const code = char.charCodeAt(0);
  return code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127);
});
export const visitorCommentSchema = z.object({
  name: z.string().max(200).transform((value) => value.trim().replace(/\s+/gu, " "))
    .pipe(z.string().min(2).max(COMMENT_NAME_LIMIT).refine(allowedPlainText)),
  body: z.string().max(3000).trim().min(5).max(COMMENT_BODY_LIMIT).refine(allowedPlainText),
});

export const moderationSchema = z.object({
  id: z.uuid(),
  expected: z.enum(["PENDING", "APPROVED", "REJECTED"]),
  decision: z.enum(["APPROVED", "REJECTED"]),
}).refine(({ expected, decision }) => expected !== decision);
