import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable, bansTable, logsTable, sessionsTable } from "@workspace/db";
import { eq, ilike, and, or, count } from "drizzle-orm";
import { formatUser } from "./posts.js";

export async function listUsers(params: {
  page: number;
  limit: number;
  search?: string;
  role?: string;
  banned?: boolean;
}) {
  const offset = (params.page - 1) * params.limit;
  const conditions: ReturnType<typeof eq>[] = [];

  if (params.search) {
    conditions.push(
      or(
        ilike(usersTable.username, `%${params.search}%`),
        ilike(usersTable.email, `%${params.search}%`),
      ) as ReturnType<typeof eq>,
    );
  }
  if (params.role) {
    conditions.push(eq(usersTable.role, params.role as "owner" | "member") as ReturnType<typeof eq>);
  }
  if (params.banned !== undefined) {
    conditions.push(eq(usersTable.isBanned, params.banned) as ReturnType<typeof eq>);
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [{ total }] = await db
    .select({ total: count() })
    .from(usersTable)
    .where(where);

  const users = await db
    .select()
    .from(usersTable)
    .where(where)
    .limit(params.limit)
    .offset(offset)
    .orderBy(usersTable.createdAt);

  return {
    data: users.map(formatUser),
    total,
    page: params.page,
    limit: params.limit,
  };
}

export async function getUser(id: number) {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, id))
    .limit(1);

  return user ? formatUser(user) : null;
}

export async function updateUser(
  id: number,
  data: {
    username?: string;
    email?: string;
    bio?: string;
    avatarUrl?: string;
    role?: "owner" | "member";
  },
) {
  const [user] = await db
    .update(usersTable)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(usersTable.id, id))
    .returning();

  return formatUser(user);
}

export async function changePassword(
  id: number,
  newPassword: string,
  currentPassword?: string,
  requesterId?: number,
  requesterRole?: string,
) {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, id))
    .limit(1);

  if (!user) throw new Error("User not found");

  // Non-owners must provide current password
  if (requesterRole !== "owner" || requesterId === id) {
    if (!currentPassword) throw new Error("Current password required");
    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) throw new Error("Current password is incorrect");
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await db
    .update(usersTable)
    .set({ passwordHash, updatedAt: new Date() })
    .where(eq(usersTable.id, id));

  // Revoke all sessions
  await db
    .update(sessionsTable)
    .set({ isRevoked: true })
    .where(eq(sessionsTable.userId, id));
}

export async function banUser(
  userId: number,
  bannedBy: number,
  reason: string,
  expiresAt?: string | null,
  ipAddress?: string,
) {
  await db
    .update(usersTable)
    .set({
      isBanned: true,
      banReason: reason,
      banExpiresAt: expiresAt ? new Date(expiresAt) : null,
    })
    .where(eq(usersTable.id, userId));

  await db.insert(bansTable).values({
    userId,
    bannedBy,
    reason,
    expiresAt: expiresAt ? new Date(expiresAt) : null,
  });

  await db.insert(logsTable).values({
    action: "user.ban",
    userId: bannedBy,
    targetUserId: userId,
    ipAddress,
    details: reason,
  });

  // Revoke all sessions
  await db
    .update(sessionsTable)
    .set({ isRevoked: true })
    .where(eq(sessionsTable.userId, userId));
}

export async function unbanUser(
  userId: number,
  unbannedBy: number,
  ipAddress?: string,
) {
  await db
    .update(usersTable)
    .set({ isBanned: false, banReason: null, banExpiresAt: null })
    .where(eq(usersTable.id, userId));

  await db
    .update(bansTable)
    .set({ isActive: false })
    .where(and(eq(bansTable.userId, userId), eq(bansTable.isActive, true)));

  await db.insert(logsTable).values({
    action: "user.unban",
    userId: unbannedBy,
    targetUserId: userId,
    ipAddress,
  });
}
