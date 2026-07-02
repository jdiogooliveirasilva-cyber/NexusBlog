import { Router, Request, Response } from "express";
import { requireAuth, requireOwner, optionalAuth } from "../middleware/auth.js";
import { commentLimiter } from "../middleware/rateLimiter.js";
import * as commentsService from "../services/comments.js";
import * as reactionsService from "../services/reactions.js";
import { getSocketIO } from "../sockets/index.js";

const router = Router({ mergeParams: true });

// GET /posts/:postId/comments
router.get("/", optionalAuth, async (req: Request, res: Response) => {
  try {
    const postId = parseInt(req.params["postId"]!);
    const result = await commentsService.listComments(postId, req.user?.id);
    res.json(result);
  } catch {
    res.status(500).json({ error: "Failed to list comments" });
  }
});

// POST /posts/:postId/comments
router.post(
  "/",
  requireAuth,
  commentLimiter,
  async (req: Request, res: Response) => {
    try {
      const postId = parseInt(req.params["postId"]!);
      const { content, parentId } = req.body;
      if (!content?.trim()) {
        res.status(400).json({ error: "Content is required" });
        return;
      }

      const comment = await commentsService.createComment(
        postId,
        req.user!.id,
        content,
        parentId,
      );

      const io = getSocketIO();
      io.emit("comment:created", { postId, comment });

      res.status(201).json(comment);
    } catch {
      res.status(500).json({ error: "Failed to create comment" });
    }
  },
);

export default router;
