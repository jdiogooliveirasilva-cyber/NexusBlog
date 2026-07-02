import { Router, Request, Response } from "express";
import { requireAuth, requireOwner } from "../middleware/auth.js";
import * as adminService from "../services/admin.js";
import { getOnlineUserIds } from "../sockets/index.js";

const router = Router();

router.use(requireAuth, requireOwner);

router.get("/stats", async (req: Request, res: Response) => {
  try {
    const onlineIds = getOnlineUserIds();
    const stats = await adminService.getStats(onlineIds);
    res.json(stats);
  } catch {
    res.status(500).json({ error: "Failed to get stats" });
  }
});

router.get("/logs", async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query["page"] as string) || 1;
    const limit = Math.min(parseInt(req.query["limit"] as string) || 50, 200);
    const action = req.query["action"] as string | undefined;
    const result = await adminService.getLogs(page, limit, action);
    res.json(result);
  } catch {
    res.status(500).json({ error: "Failed to get logs" });
  }
});

router.get("/online-users", async (req: Request, res: Response) => {
  try {
    const onlineIds = getOnlineUserIds();
    const users = await adminService.getOnlineUsers(onlineIds);
    res.json(users);
  } catch {
    res.status(500).json({ error: "Failed to get online users" });
  }
});

export default router;
