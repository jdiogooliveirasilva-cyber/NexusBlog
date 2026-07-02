import { Router, Request, Response } from "express";
import path from "path";
import { requireAuth } from "../middleware/auth.js";
import { uploadLimiter } from "../middleware/rateLimiter.js";
import { upload } from "../middleware/upload.js";
import { db } from "@workspace/db";
import { uploadsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { config } from "../config/index.js";

const router = Router();

router.post(
  "/",
  requireAuth,
  uploadLimiter,
  upload.single("file"),
  async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: "No file uploaded" });
        return;
      }

      const basePath = (process.env["BASE_PATH"] || "/api").replace(/\/$/, "");
      const url = `${basePath}/uploads/${req.file.filename}`;

      const [uploadRecord] = await db
        .insert(uploadsTable)
        .values({
          filename: req.file.filename,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          size: req.file.size,
          url,
          uploadedBy: req.user!.id,
        })
        .returning();

      res.status(201).json({
        ...uploadRecord,
        createdAt: uploadRecord.createdAt.toISOString(),
      });
    } catch {
      res.status(500).json({ error: "Upload failed" });
    }
  },
);

router.get("/list", requireAuth, async (req: Request, res: Response) => {
  try {
    const uploads = await db
      .select()
      .from(uploadsTable)
      .orderBy(uploadsTable.createdAt);

    res.json(
      uploads.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
      })),
    );
  } catch {
    res.status(500).json({ error: "Failed to list uploads" });
  }
});

export default router;
