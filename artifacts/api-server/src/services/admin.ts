import { db } from "@workspace/db";
import {
  usersTable,
  postsTable,
  commentsTable,
  reactionsTable,
  uploadsTable,
  logsTable,
} from "@workspace/db";
import { eq, count, desc, ilike, inArray } from "drizzle-orm";
import { formatUser } from "./posts.js";

export async function getStats(onlineUserIds: Set<number>) {
  const [
    [{ totalUsers }],
    [{ totalPosts }],
    [{ totalComments }],
    [{ totalReactions }],
    [{ bannedUsers }],
    [{ totalUploads }],
  ] = await Promise.all([
    db.select({ totalUsers: count() }).from(usersTable),
    db.select({ totalPosts: count() }).from(postsTable),
    db.select({ totalComments: count() }).from(commentsTable),
    db.select({ totalReactions: count() }).from(reactionsTable),
    db
      .select({ bannedUsers: count() })
      .from(usersTable)
      .where(eq(usersTable.isBanned, true)),
    db.select({ totalUploads: count() }).from(uploadsTable),
  ]);

  return {
    totalUsers,
    onlineUsers: onlineUserIds.size,
    totalPosts,
    totalComments,
    totalReactions,
    bannedUsers,
    totalUploads,
    recentActivity: [
      { label: "Users", count: totalUsers },
      { label: "Posts", count: totalPosts },
      { label: "Comments", count: totalComments },
      { label: "Reactions", count: totalReactions },
    ],
  };
}

export async function getLogs(page: number, limit: number, action?: string) {
  const offset = (page - 1) * limit;
  const where = action ? ilike(logsTable.action, `%${action}%`) : undefined;

  const [{ total }] = await db
    .select({ total: count() })
    .from(logsTable)
    .where(where);

  const data = await db
    .select()
    .from(logsTable)
    .where(where)
    .orderBy(desc(logsTable.createdAt))
    .limit(limit)
    .offset(offset);

  return {
    data: data.map((log) => ({
      ...log,
      createdAt: log.createdAt.toISOString(),
    })),
    total,
    page,
    limit,
  };
}

export async function getOnlineUsers(onlineUserIds: Set<number>) {
  if (onlineUserIds.size === 0) return [];
  const ids = Array.from(onlineUserIds);
  const users = await db
    .select()
    .from(usersTable)
    .where(inArray(usersTable.id, ids))
    .limit(100);
  return users.map(formatUser);
}
