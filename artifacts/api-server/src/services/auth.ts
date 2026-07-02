import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import {
  usersTable,
  sessionsTable,
  logsTable,
  settingsTable,
} from "@workspace/db";
import { eq, and, gt } from "drizzle-orm";
import { signAccessToken, generateRefreshToken } from "../lib/token.js";
import { config } from "../config/index.js";

export async function registerUser(
  username: string,
  email: string,
  password: string,
  ipAddress?: string,
) {
  // Check registration allowed
  const [settings] = await db.select().from(settingsTable).limit(1);
  if (settings && !settings.allowRegistration) {
    throw new Error("Registration is currently disabled");
  }

  const existing = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (existing.length > 0) throw new Error("Email already in use");

  const existingUsername = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.username, username))
    .limit(1);

  if (existingUsername.length > 0) throw new Error("Username already taken");

  const passwordHash = await bcrypt.hash(password, 12);

  // First user becomes owner
  const userCount = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .limit(1);
  const role = userCount.length === 0 ? "owner" : "member";

  const [user] = await db
    .insert(usersTable)
    .values({ username, email, passwordHash, role: role as "owner" | "member" })
    .returning();

  await db.insert(logsTable).values({
    action: "user.register",
    userId: user.id,
    ipAddress,
    details: `New ${role} registered: ${username}`,
  });

  const { accessToken, refreshToken } = await createTokens(user.id, role, ipAddress);

  return { user, accessToken, refreshToken };
}

export async function loginUser(
  email: string,
  password: string,
  ipAddress?: string,
  userAgent?: string,
) {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email))
    .limit(1);

  if (!user) throw new Error("Invalid credentials");

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new Error("Invalid credentials");

  if (user.isBanned) {
    if (user.banExpiresAt && user.banExpiresAt < new Date()) {
      await db
        .update(usersTable)
        .set({ isBanned: false, banReason: null, banExpiresAt: null })
        .where(eq(usersTable.id, user.id));
    } else {
      throw new Error(`Account banned: ${user.banReason || "No reason provided"}`);
    }
  }

  await db
    .update(usersTable)
    .set({ lastSeenAt: new Date() })
    .where(eq(usersTable.id, user.id));

  await db.insert(logsTable).values({
    action: "user.login",
    userId: user.id,
    ipAddress,
    details: `Login from ${userAgent?.slice(0, 100) || "unknown"}`,
  });

  const { accessToken, refreshToken } = await createTokens(user.id, user.role, ipAddress, userAgent);

  return { user, accessToken, refreshToken };
}

async function createTokens(
  userId: number,
  role: string,
  ipAddress?: string,
  userAgent?: string,
) {
  const accessToken = signAccessToken({ userId, role });
  const refreshToken = generateRefreshToken();

  const expiresAt = new Date(Date.now() + config.refreshTokenExpiresIn);

  await db.insert(sessionsTable).values({
    userId,
    refreshToken,
    ipAddress: ipAddress || null,
    userAgent: userAgent || null,
    expiresAt,
  });

  return { accessToken, refreshToken };
}

export async function refreshUserToken(token: string) {
  const [session] = await db
    .select()
    .from(sessionsTable)
    .where(
      and(
        eq(sessionsTable.refreshToken, token),
        eq(sessionsTable.isRevoked, false),
        gt(sessionsTable.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (!session) throw new Error("Invalid or expired refresh token");

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, session.userId))
    .limit(1);

  if (!user || user.isBanned) throw new Error("User not found or banned");

  // Revoke old session
  await db
    .update(sessionsTable)
    .set({ isRevoked: true })
    .where(eq(sessionsTable.id, session.id));

  const { accessToken, refreshToken } = await createTokens(user.id, user.role);

  return { user, accessToken, refreshToken };
}

export async function logoutUser(refreshToken: string) {
  await db
    .update(sessionsTable)
    .set({ isRevoked: true })
    .where(eq(sessionsTable.refreshToken, refreshToken));
}

export async function revokeAllUserSessions(userId: number) {
  await db
    .update(sessionsTable)
    .set({ isRevoked: true })
    .where(eq(sessionsTable.userId, userId));
}
