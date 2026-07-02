import { Router, Request, Response } from "express";
import { requireAuth } from "../middleware/auth.js";
import * as notificationsService from "../services/notifications.js";

const router = Router();

router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const unreadOnly = req.query["unreadOnly"] === "true";
    const notifications = await notificationsService.listNotifications(
      req.user!.id,
      unreadOnly,
    );
    res.json(notifications);
  } catch {
    res.status(500).json({ error: "Failed to list notifications" });
  }
});

router.patch("/read-all", requireAuth, async (req: Request, res: Response) => {
  try {
    await notificationsService.markAllRead(req.user!.id);
    res.json({ success: true, message: "All marked read" });
  } catch {
    res.status(500).json({ error: "Failed to mark notifications" });
  }
});

router.patch("/:id/read", requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params["id"]!);
    const notification = await notificationsService.markRead(id, req.user!.id);
    if (!notification) {
      res.status(404).json({ error: "Notification not found" });
      return;
    }
    res.json({
      ...notification,
      createdAt: notification.createdAt.toISOString(),
      actor: null,
    });
  } catch {
    res.status(500).json({ error: "Failed to mark notification" });
  }
});

export default router;
