import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import * as authService from "../services/auth.js";
import { requireAuth } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimiter.js";
import { formatUser } from "../services/posts.js";

const router = Router();
const REFRESH_COOKIE = "refresh_token";

function cookieOptions(req: Request) {
  return {
    httpOnly: true,
    secure: process.env["NODE_ENV"] === "production",
    sameSite: "strict" as const,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

router.post("/register", authLimiter, async (req: Request, res: Response) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: "Password must be at least 8 characters" });
      return;
    }

    const { user, accessToken, refreshToken } = await authService.registerUser(
      username,
      email,
      password,
      req.ip,
    );

    res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions(req));
    res.status(201).json({ accessToken, user: formatUser(user) });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Registration failed";
    res.status(400).json({ error: message });
  }
});

router.post("/login", authLimiter, async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: "Email and password required" });
      return;
    }

    const { user, accessToken, refreshToken } = await authService.loginUser(
      email,
      password,
      req.ip,
      req.headers["user-agent"],
    );

    res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions(req));
    res.json({ accessToken, user: formatUser(user) });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Login failed";
    res.status(401).json({ error: message });
  }
});

router.post("/logout", async (req: Request, res: Response) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (token) await authService.logoutUser(token);
  res.clearCookie(REFRESH_COOKIE);
  res.json({ success: true, message: "Logged out" });
});

router.post("/refresh", async (req: Request, res: Response) => {
  try {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (!token) {
      res.status(401).json({ error: "No refresh token" });
      return;
    }

    const { user, accessToken, refreshToken } =
      await authService.refreshUserToken(token);

    res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions(req));
    res.json({ accessToken, user: formatUser(user) });
  } catch {
    res.status(401).json({ error: "Invalid refresh token" });
  }
});

router.get("/me", requireAuth, async (req: Request, res: Response) => {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, req.user!.id))
    .limit(1);

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(formatUser(user));
});

export default router;
