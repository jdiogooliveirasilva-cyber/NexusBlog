import { db } from "@workspace/db";
import {
  postsTable,
  usersTable,
  reactionsTable,
  commentsTable,
} from "@workspace/db";
import { eq, desc, asc, and, ilike, sql, count } from "drizzle-orm";

export function formatUser(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    isBanned: user.isBanned,
    banReason: user.banReason,
    banExpiresAt: user.banExpiresAt?.toISOString() || null,
    createdAt: user.createdAt.toISOString(),
    lastSeenAt: user.lastSeenAt?.toISOString() || null,
  };
}

async function getReactionSummary(postId: number, userId?: number) {
  const reactions = await db
    .select()
    .from(reactionsTable)
    .where(eq(reactionsTable.postId, postId));

  const byEmoji: Record<string, number> = {};
  for (const r of reactions) {
    byEmoji[r.emoji] = (byEmoji[r.emoji] || 0) + 1;
  }

  const userReaction = userId
    ? reactions.find((r) => r.userId === userId)?.emoji || null
    : null;

  return { total: reactions.length, byEmoji, userReaction };
}

export async function listPosts(
  page: number,
  limit: number,
  options: { pinned?: boolean; search?: string; userId?: number },
) {
  const offset = (page - 1) * limit;

  const conditions = [];
  if (options.pinned !== undefined) {
    conditions.push(eq(postsTable.isPinned, options.pinned));
  }
  if (options.search) {
    conditions.push(ilike(postsTable.title, `%${options.search}%`));
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [{ total }] = await db
    .select({ total: count() })
    .from(postsTable)
    .where(where);

  const posts = await db
    .select()
    .from(postsTable)
    .leftJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(where)
    .orderBy(desc(postsTable.isPinned), desc(postsTable.createdAt))
    .limit(limit)
    .offset(offset);

  const data = await Promise.all(
    posts.map(async (row) => {
      const commentsCount = await db
        .select({ count: count() })
        .from(commentsTable)
        .where(eq(commentsTable.postId, row.posts.id));

      const reactions = await db
        .select()
        .from(reactionsTable)
        .where(eq(reactionsTable.postId, row.posts.id));

      const userReaction = options.userId
        ? reactions.find((r) => r.userId === options.userId)?.emoji || null
        : null;

      return {
        ...row.posts,
        author: row.users ? formatUser(row.users) : null,
        reactionsCount: reactions.length,
        commentsCount: commentsCount[0].count,
        userReaction,
        createdAt: row.posts.createdAt.toISOString(),
        updatedAt: row.posts.updatedAt?.toISOString() || null,
      };
    }),
  );

  return { data, total, page, limit };
}

export async function getPost(id: number, userId?: number) {
  const [row] = await db
    .select()
    .from(postsTable)
    .leftJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(eq(postsTable.id, id))
    .limit(1);

  if (!row) return null;

  const [commentsCount] = await db
    .select({ count: count() })
    .from(commentsTable)
    .where(eq(commentsTable.postId, id));

  const reactionSummary = await getReactionSummary(id, userId);

  return {
    ...row.posts,
    author: row.users ? formatUser(row.users) : null,
    reactionsCount: reactionSummary.total,
    commentsCount: commentsCount.count,
    userReaction: reactionSummary.userReaction,
    reactionSummary,
    createdAt: row.posts.createdAt.toISOString(),
    updatedAt: row.posts.updatedAt?.toISOString() || null,
  };
}

export async function createPost(
  authorId: number,
  data: {
    title: string;
    content?: string;
    imageUrls?: string[];
    videoUrl?: string;
    linkUrl?: string;
  },
) {
  const [post] = await db
    .insert(postsTable)
    .values({
      title: data.title,
      content: data.content || null,
      imageUrls: data.imageUrls || [],
      videoUrl: data.videoUrl || null,
      linkUrl: data.linkUrl || null,
      authorId,
    })
    .returning();

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, authorId))
    .limit(1);

  return {
    ...post,
    author: user ? formatUser(user) : null,
    reactionsCount: 0,
    commentsCount: 0,
    userReaction: null,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt?.toISOString() || null,
  };
}

export async function updatePost(
  id: number,
  data: {
    title?: string;
    content?: string;
    imageUrls?: string[];
    videoUrl?: string;
    linkUrl?: string;
  },
) {
  const [post] = await db
    .update(postsTable)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(postsTable.id, id))
    .returning();

  return getPost(id);
}

export async function deletePost(id: number) {
  await db.delete(postsTable).where(eq(postsTable.id, id));
}

export async function togglePin(id: number) {
  const [post] = await db
    .select({ isPinned: postsTable.isPinned })
    .from(postsTable)
    .where(eq(postsTable.id, id))
    .limit(1);

  if (!post) return null;

  const [updated] = await db
    .update(postsTable)
    .set({ isPinned: !post.isPinned, updatedAt: new Date() })
    .where(eq(postsTable.id, id))
    .returning();

  return getPost(id);
}

export async function toggleHighlight(id: number) {
  const [post] = await db
    .select({ isHighlighted: postsTable.isHighlighted })
    .from(postsTable)
    .where(eq(postsTable.id, id))
    .limit(1);

  if (!post) return null;

  await db
    .update(postsTable)
    .set({ isHighlighted: !post.isHighlighted, updatedAt: new Date() })
    .where(eq(postsTable.id, id));

  return getPost(id);
}
