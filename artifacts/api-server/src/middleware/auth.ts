import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../lib/token.js";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        role: string;
        username: string;
        email: string;
        isBanned: boolean;
      };
    }
  }
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const token = authHeader.slice(7);
    const payload = verifyAccessToken(token);

    const [user] = await db
      .select({
        id: usersTable.id,
        role: usersTable.role,
        username: usersTable.username,
        email: usersTable.email,
        isBanned: usersTable.isBanned,
        banExpiresAt: usersTable.banExpiresAt,
      })
      .from(usersTable)
      .where(eq(usersTable.id, payload.userId))
      .limit(1);

    if (!user) {
      res.status(401).json({ error: "User not found" });
      return;
    }

    // Check if ban expired
    if (user.isBanned && user.banExpiresAt && user.banExpiresAt < new Date()) {
      await db
        .update(usersTable)
        .set({ isBanned: false, banReason: null, banExpiresAt: null })
        .where(eq(usersTable.id, user.id));
      user.isBanned = false;
    }

    if (user.isBanned) {
      res.status(403).json({ error: "Your account has been banned" });
      return;
    }

    req.user = {
      id: user.id,
      role: user.role,
      username: user.username,
      email: user.email,
      isBanned: user.isBanned,
    };

    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

export function requireOwner(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  if (req.user.role !== "owner") {
    res.status(403).json({ error: "Forbidden: owner role required" });
    return;
  }
  next();
}

export function optionalAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    next();
    return;
  }
  requireAuth(req, res, next);
}
