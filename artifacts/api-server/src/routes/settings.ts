import { Router, Request, Response } from "express";
import { requireAuth, requireOwner } from "../middleware/auth.js";
import * as settingsService from "../services/settings.js";
import { getSocketIO } from "../sockets/index.js";

const router = Router();

router.get("/", async (req: Request, res: Response) => {
  try {
    const settings = await settingsService.getSettings();
    res.json(settings);
  } catch {
    res.status(500).json({ error: "Failed to get settings" });
  }
});

router.patch(
  "/",
  requireAuth,
  requireOwner,
  async (req: Request, res: Response) => {
    try {
      const settings = await settingsService.updateSettings(req.body);
      const io = getSocketIO();
      io.emit("settings:updated", settings);
      res.json(settings);
    } catch {
      res.status(500).json({ error: "Failed to update settings" });
    }
  },
);

export default router;
