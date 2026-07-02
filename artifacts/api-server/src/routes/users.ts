import { Router, Request, Response } from "express";
import { requireAuth, requireOwner } from "../middleware/auth.js";
import * as usersService from "../services/users.js";
import { getSocketIO } from "../sockets/index.js";

const router = Router();

router.get("/", requireAuth, requireOwner, async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query["page"] as string) || 1;
    const limit = Math.min(parseInt(req.query["limit"] as string) || 30, 100);
    const search = req.query["search"] as string | undefined;
    const role = req.query["role"] as string | undefined;
    const bannedStr = req.query["banned"] as string | undefined;
    const banned =
      bannedStr !== undefined ? bannedStr === "true" : undefined;

    const result = await usersService.listUsers({ page, limit, search, role, banned });
    res.json(result);
  } catch {
    res.status(500).json({ error: "Failed to list users" });
  }
});

router.get("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params["id"]!);
    const user = await usersService.getUser(id);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json(user);
  } catch {
    res.status(500).json({ error: "Failed to get user" });
  }
});

router.patch("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params["id"]!);
    if (req.user!.id !== id && req.user!.role !== "owner") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    // Members cannot change their own role
    const data = { ...req.body };
    if (req.user!.role !== "owner") {
      delete data.role;
    }

    const user = await usersService.updateUser(id, data);
    res.json(user);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update user";
    res.status(400).json({ error: message });
  }
});

router.post("/:id/ban", requireAuth, requireOwner, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params["id"]!);
    const { reason, expiresAt } = req.body;
    if (!reason) {
      res.status(400).json({ error: "Ban reason required" });
      return;
    }

    await usersService.banUser(id, req.user!.id, reason, expiresAt, req.ip);

    const io = getSocketIO();
    io.to(`user:${id}`).emit("user:banned", { reason });
    io.emit("user:status-changed", { userId: id, isBanned: true });

    res.json({ success: true, message: "User banned" });
  } catch {
    res.status(500).json({ error: "Failed to ban user" });
  }
});

router.delete("/:id/ban", requireAuth, requireOwner, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params["id"]!);
    await usersService.unbanUser(id, req.user!.id, req.ip);

    const io = getSocketIO();
    io.emit("user:status-changed", { userId: id, isBanned: false });

    res.json({ success: true, message: "User unbanned" });
  } catch {
    res.status(500).json({ error: "Failed to unban user" });
  }
});

router.patch("/:id/role", requireAuth, requireOwner, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params["id"]!);
    const { role } = req.body;
    if (!["owner", "member"].includes(role)) {
      res.status(400).json({ error: "Invalid role" });
      return;
    }
    const user = await usersService.updateUser(id, { role });
    res.json(user);
  } catch {
    res.status(500).json({ error: "Failed to change role" });
  }
});

router.post("/:id/change-password", requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params["id"]!);
    if (req.user!.id !== id && req.user!.role !== "owner") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const { currentPassword, newPassword } = req.body;
    if (!newPassword) {
      res.status(400).json({ error: "New password required" });
      return;
    }

    await usersService.changePassword(id, newPassword, currentPassword, req.user!.id, req.user!.role);
    res.json({ success: true, message: "Password changed" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to change password";
    res.status(400).json({ error: message });
  }
});

export default router;
