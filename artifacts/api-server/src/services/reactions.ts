import { db } from "@workspace/db";
import { reactionsTable, notificationsTable, postsTable, commentsTable } from "@workspace/db";
import { eq, and, count } from "drizzle-orm";

async function buildSummary(
  reactions: typeof reactionsTable.$inferSelect[],
  userId?: number,
) {
  const byEmoji: Record<string, number> = {};
  for (const r of reactions) {
    byEmoji[r.emoji] = (byEmoji[r.emoji] || 0) + 1;
  }
  const userReaction = userId
    ? reactions.find((r) => r.userId === userId)?.emoji || null
    : null;
  return { total: reactions.length, byEmoji, userReaction };
}

export async function addPostReaction(
  postId: number,
  userId: number,
  emoji: string,
) {
  // Upsert: remove existing reaction if different emoji, or skip if same
  const existing = await db
    .select()
    .from(reactionsTable)
    .where(and(eq(reactionsTable.postId, postId), eq(reactionsTable.userId, userId)))
    .limit(1);

  if (existing.length > 0) {
    if (existing[0].emoji === emoji) {
      // Same — remove (toggle off)
      await db.delete(reactionsTable).where(eq(reactionsTable.id, existing[0].id));
    } else {
      await db
        .update(reactionsTable)
        .set({ emoji })
        .where(eq(reactionsTable.id, existing[0].id));
    }
  } else {
    await db.insert(reactionsTable).values({ postId, userId, emoji });

    // Notify post author
    const [post] = await db.select().from(postsTable).where(eq(postsTable.id, postId)).limit(1);
    if (post && post.authorId !== userId) {
      await db.insert(notificationsTable).values({
        type: "reaction",
        message: `Someone reacted to your post with ${emoji}`,
        userId: post.authorId,
        actorId: userId,
        postId,
      });
    }
  }

  const reactions = await db
    .select()
    .from(reactionsTable)
    .where(eq(reactionsTable.postId, postId));

  return buildSummary(reactions, userId);
}

export async function removePostReaction(postId: number, userId: number) {
  await db
    .delete(reactionsTable)
    .where(and(eq(reactionsTable.postId, postId), eq(reactionsTable.userId, userId)));

  const reactions = await db
    .select()
    .from(reactionsTable)
    .where(eq(reactionsTable.postId, postId));

  return buildSummary(reactions);
}

export async function addCommentReaction(
  commentId: number,
  userId: number,
  emoji: string,
) {
  const existing = await db
    .select()
    .from(reactionsTable)
    .where(and(eq(reactionsTable.commentId, commentId), eq(reactionsTable.userId, userId)))
    .limit(1);

  if (existing.length > 0) {
    if (existing[0].emoji === emoji) {
      await db.delete(reactionsTable).where(eq(reactionsTable.id, existing[0].id));
    } else {
      await db.update(reactionsTable).set({ emoji }).where(eq(reactionsTable.id, existing[0].id));
    }
  } else {
    await db.insert(reactionsTable).values({ commentId, userId, emoji });
  }

  const reactions = await db
    .select()
    .from(reactionsTable)
    .where(eq(reactionsTable.commentId, commentId));

  return buildSummary(reactions, userId);
}

export async function removeCommentReaction(commentId: number, userId: number) {
  await db
    .delete(reactionsTable)
    .where(and(eq(reactionsTable.commentId, commentId), eq(reactionsTable.userId, userId)));

  const reactions = await db
    .select()
    .from(reactionsTable)
    .where(eq(reactionsTable.commentId, commentId));

  return buildSummary(reactions);
}
