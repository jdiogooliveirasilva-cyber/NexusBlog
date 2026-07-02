import { Router, Request, Response } from "express";
import { requireAuth, requireOwner } from "../middleware/auth.js";
import * as commentsService from "../services/comments.js";
import * as reactionsService from "../services/reactions.js";
import { getSocketIO } from "../sockets/index.js";

const router = Router();

router.patch("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params["id"]!);
    const comment = await commentsService.getComment(id);
    if (!comment) {
      res.status(404).json({ error: "Comment not found" });
      return;
    }

    // Only comment author or owner can edit
    if (comment.authorId !== req.user!.id && req.user!.role !== "owner") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const { content } = req.body;
    if (!content?.trim()) {
      res.status(400).json({ error: "Content is required" });
      return;
    }

    const updated = await commentsService.updateComment(id, content);

    const io = getSocketIO();
    io.emit("comment:updated", { postId: comment.postId, comment: updated });

    res.json(updated);
  } catch {
    res.status(500).json({ error: "Failed to update comment" });
  }
});

router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params["id"]!);
    const comment = await commentsService.getComment(id);
    if (!comment) {
      res.status(404).json({ error: "Comment not found" });
      return;
    }

    if (comment.authorId !== req.user!.id && req.user!.role !== "owner") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    await commentsService.deleteComment(id);

    const io = getSocketIO();
    io.emit("comment:deleted", { postId: comment.postId, commentId: id });

    res.json({ success: true, message: "Comment deleted" });
  } catch {
    res.status(500).json({ error: "Failed to delete comment" });
  }
});

router.post("/:id/reactions", requireAuth, async (req: Request, res: Response) => {
  try {
    const commentId = parseInt(req.params["id"]!);
    const { emoji } = req.body;
    if (!emoji) {
      res.status(400).json({ error: "Emoji required" });
      return;
    }
    const summary = await reactionsService.addCommentReaction(commentId, req.user!.id, emoji);
    res.json(summary);
  } catch {
    res.status(500).json({ error: "Failed to add reaction" });
  }
});

router.delete("/:id/reactions", requireAuth, async (req: Request, res: Response) => {
  try {
    const commentId = parseInt(req.params["id"]!);
    const summary = await reactionsService.removeCommentReaction(commentId, req.user!.id);
    res.json(summary);
  } catch {
    res.status(500).json({ error: "Failed to remove reaction" });
  }
});

export default router;
