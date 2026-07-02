import { db } from "@workspace/db";
import {
  commentsTable,
  usersTable,
  reactionsTable,
  notificationsTable,
  postsTable,
} from "@workspace/db";
import { eq, and, isNull, count } from "drizzle-orm";
import { formatUser } from "./posts.js";

async function formatComment(
  comment: typeof commentsTable.$inferSelect,
  userId?: number,
) {
  const [author] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, comment.authorId))
    .limit(1);

  const reactions = await db
    .select()
    .from(reactionsTable)
    .where(eq(reactionsTable.commentId, comment.id));

  const userReaction = userId
    ? reactions.find((r) => r.userId === userId)?.emoji || null
    : null;

  const [{ repliesCount }] = await db
    .select({ repliesCount: count() })
    .from(commentsTable)
    .where(eq(commentsTable.parentId, comment.id));

  return {
    ...comment,
    author: author ? formatUser(author) : null,
    reactionsCount: reactions.length,
    repliesCount,
    userReaction,
    replies: [] as unknown[],
    createdAt: comment.createdAt.toISOString(),
    updatedAt: comment.updatedAt?.toISOString() || null,
    parentId: comment.parentId || null,
  };
}

export async function listComments(postId: number, userId?: number) {
  const topLevel = await db
    .select()
    .from(commentsTable)
    .where(
      and(eq(commentsTable.postId, postId), isNull(commentsTable.parentId)),
    )
    .orderBy(commentsTable.createdAt);

  const data = await Promise.all(
    topLevel.map(async (comment) => {
      const formatted = await formatComment(comment, userId);

      const replies = await db
        .select()
        .from(commentsTable)
        .where(eq(commentsTable.parentId, comment.id))
        .orderBy(commentsTable.createdAt);

      formatted.replies = await Promise.all(
        replies.map((r) => formatComment(r, userId)),
      );

      return formatted;
    }),
  );

  const [{ total }] = await db
    .select({ total: count() })
    .from(commentsTable)
    .where(eq(commentsTable.postId, postId));

  return { data, total, page: 1, limit: data.length };
}

export async function createComment(
  postId: number,
  authorId: number,
  content: string,
  parentId?: number | null,
) {
  const [comment] = await db
    .insert(commentsTable)
    .values({ content, postId, authorId, parentId: parentId || null })
    .returning();

  // Notify post author
  const [post] = await db
    .select()
    .from(postsTable)
    .where(eq(postsTable.id, postId))
    .limit(1);

  if (post && post.authorId !== authorId) {
    await db.insert(notificationsTable).values({
      type: "comment",
      message: "Someone commented on your post",
      userId: post.authorId,
      actorId: authorId,
      postId,
      commentId: comment.id,
    });
  }

  // Notify parent comment author on reply
  if (parentId) {
    const [parent] = await db
      .select()
      .from(commentsTable)
      .where(eq(commentsTable.id, parentId))
      .limit(1);
    if (parent && parent.authorId !== authorId) {
      await db.insert(notificationsTable).values({
        type: "reply",
        message: "Someone replied to your comment",
        userId: parent.authorId,
        actorId: authorId,
        postId,
        commentId: comment.id,
      });
    }
  }

  return formatComment(comment, authorId);
}

export async function updateComment(id: number, content: string) {
  const [comment] = await db
    .update(commentsTable)
    .set({ content, isEdited: true, updatedAt: new Date() })
    .where(eq(commentsTable.id, id))
    .returning();

  return formatComment(comment);
}

export async function deleteComment(id: number) {
  await db.delete(commentsTable).where(eq(commentsTable.id, id));
}

export async function getComment(id: number) {
  const [comment] = await db
    .select()
    .from(commentsTable)
    .where(eq(commentsTable.id, id))
    .limit(1);
  return comment || null;
}
