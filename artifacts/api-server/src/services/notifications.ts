import { db } from "@workspace/db";
import { notificationsTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

export async function listNotifications(userId: number, unreadOnly?: boolean) {
  const conditions = [eq(notificationsTable.userId, userId)];
  if (unreadOnly) conditions.push(eq(notificationsTable.isRead, false));

  const notifications = await db
    .select()
    .from(notificationsTable)
    .leftJoin(usersTable, eq(notificationsTable.actorId, usersTable.id))
    .where(and(...conditions))
    .orderBy(notificationsTable.createdAt)
    .limit(50);

  return notifications.map((row) => ({
    ...row.notifications,
    actor: row.users
      ? {
          id: row.users.id,
          username: row.users.username,
          avatarUrl: row.users.avatarUrl,
          role: row.users.role,
          email: row.users.email,
          bio: row.users.bio,
          isBanned: row.users.isBanned,
          banReason: row.users.banReason,
          banExpiresAt: row.users.banExpiresAt?.toISOString() || null,
          createdAt: row.users.createdAt.toISOString(),
          lastSeenAt: row.users.lastSeenAt?.toISOString() || null,
        }
      : null,
    createdAt: row.notifications.createdAt.toISOString(),
  }));
}

export async function markRead(id: number, userId: number) {
  const [notification] = await db
    .update(notificationsTable)
    .set({ isRead: true })
    .where(
      and(eq(notificationsTable.id, id), eq(notificationsTable.userId, userId)),
    )
    .returning();

  return notification;
}

export async function markAllRead(userId: number) {
  await db
    .update(notificationsTable)
    .set({ isRead: true })
    .where(eq(notificationsTable.userId, userId));
}
