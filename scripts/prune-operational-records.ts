import { db } from "../src/lib/db";

const BATCH_SIZE = 1_000;
const MAX_BATCHES = 10;

async function prune() {
  // Les deux seuils conservent largement les fenêtres de quota (15 min et 1 h).
  const cutoff = new Date(Date.now() - 24 * 60 * 60_000);
  let attempts = 0;
  let tickets = 0;
  let commentAttempts = 0;
  for (let batch = 0; batch < MAX_BATCHES; batch++) {
    const [result] = await db.$queryRaw<{ attempts: number; tickets: number; comment_attempts: number }[]>`
      WITH old_attempts AS (
        SELECT id FROM "LoginAttempt" WHERE "createdAt" < ${cutoff}
        ORDER BY "createdAt" LIMIT ${BATCH_SIZE} FOR UPDATE SKIP LOCKED
      ), removed_attempts AS (
        DELETE FROM "LoginAttempt" WHERE id IN (SELECT id FROM old_attempts) RETURNING id
      ), old_comments AS (
        SELECT id FROM "VisitorCommentAttempt" WHERE "createdAt" < ${cutoff}
        ORDER BY "createdAt" LIMIT ${BATCH_SIZE} FOR UPDATE SKIP LOCKED
      ), removed_comments AS (
        DELETE FROM "VisitorCommentAttempt" WHERE id IN (SELECT id FROM old_comments) RETURNING id
      ), old_uploads AS (
        SELECT id FROM "MediaUpload" WHERE "expiresAt" < ${cutoff}
        ORDER BY "expiresAt" LIMIT ${BATCH_SIZE} FOR UPDATE SKIP LOCKED
      ), removed_uploads AS (
        DELETE FROM "MediaUpload" WHERE id IN (SELECT id FROM old_uploads) RETURNING id
      ) SELECT (SELECT count(*)::int FROM removed_attempts) AS attempts,
               (SELECT count(*)::int FROM removed_uploads) AS tickets,
               (SELECT count(*)::int FROM removed_comments) AS comment_attempts
    `;
    if (!result) throw new Error("Résultat de purge absent");
    attempts += result.attempts;
    tickets += result.tickets;
    commentAttempts += result.comment_attempts;
    if (result.attempts < BATCH_SIZE && result.tickets < BATCH_SIZE && result.comment_attempts < BATCH_SIZE) break;
  }
  console.info(JSON.stringify({ operation: "prune-operational-records", attempts, tickets, commentAttempts }));
}
prune().catch(() => {
  console.error("Purge des données techniques interrompue.");
  process.exitCode = 1;
}).finally(() => db.$disconnect());
