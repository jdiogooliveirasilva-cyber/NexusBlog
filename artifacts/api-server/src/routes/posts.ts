import { Router, Request, Response } from "express";
import { requireAuth, requireOwner, optionalAuth } from "../middleware/auth.js";
import { apiLimiter } from "../middleware/rateLimiter.js";
import * as postsService from "../services/posts.js";
import * as reactionsService from "../services/reactions.js";
import { db } from "@workspace/db";
import { logsTable } from "@workspace/db";
import { getSocketIO } from "../sockets/index.js";

const router = Router();

router.use(apiLimiter);

router.get("/", optionalAuth, async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query["page"] as string) || 1;
    const limit = Math.min(parseInt(req.query["limit"] as string) || 20, 50);
    const pinned =
      req.query["pinned"] !== undefined
        ? req.query["pinned"] === "true"
        : undefined;
    const search = req.query["search"] as string | undefined;

    const result = await postsService.listPosts(page, limit, {
      pinned,
      search,
      userId: req.user?.id,
    });
    res.json(result);
  } catch {
    res.status(500).json({ error: "Failed to list posts" });
  }
});

router.post(
  "/",
  requireAuth,
  requireOwner,
  async (req: Request, res: Response) => {
    try {
      const post = await postsService.createPost(req.user!.id, req.body);

      await db.insert(logsTable).values({
        action: "post.create",
        userId: req.user!.id,
        details: `Created post: ${post.title}`,
        ipAddress: req.ip,
      });

      const io = getSocketIO();
      io.emit("post:created", post);

      res.status(201).json(post);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to create post";
      res.status(400).json({ error: message });
    }
  },
);

router.get("/:id", optionalAuth, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params["id"]!);
    const post = await postsService.getPost(id, req.user?.id);
    if (!post) {
      res.status(404).json({ error: "Post not found" });
      return;
    }
    res.json(post);
  } catch {
    res.status(500).json({ error: "Failed to get post" });
  }
});

router.patch(
  "/:id",
  requireAuth,
  requireOwner,
  async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params["id"]!);
      const post = await postsService.updatePost(id, req.body);

      const io = getSocketIO();
      io.emit("post:updated", post);

      res.json(post);
    } catch {
      res.status(500).json({ error: "Failed to update post" });
    }
  },
);

router.delete(
  "/:id",
  requireAuth,
  requireOwner,
  async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params["id"]!);
      await postsService.deletePost(id);

      await db.insert(logsTable).values({
        action: "post.delete",
        userId: req.user!.id,
        details: `Deleted post ${id}`,
        ipAddress: req.ip,
      });

      const io = getSocketIO();
      io.emit("post:deleted", { id });

      res.json({ success: true, message: "Post deleted" });
    } catch {
      res.status(500).json({ error: "Failed to delete post" });
    }
  },
);

router.patch(
  "/:id/pin",
  requireAuth,
  requireOwner,
  async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params["id"]!);
      const post = await postsService.togglePin(id);
      if (!post) {
        res.status(404).json({ error: "Post not found" });
        return;
      }
      const io = getSocketIO();
      io.emit("post:updated", post);
      res.json(post);
    } catch {
      res.status(500).json({ error: "Failed to toggle pin" });
    }
  },
);

router.patch(
  "/:id/highlight",
  requireAuth,
  requireOwner,
  async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params["id"]!);
      const post = await postsService.toggleHighlight(id);
      if (!post) {
        res.status(404).json({ error: "Post not found" });
        return;
      }
      const io = getSocketIO();
      io.emit("post:updated", post);
      res.json(post);
    } catch {
      res.status(500).json({ error: "Failed to toggle highlight" });
    }
  },
);

router.post(
  "/:id/reactions",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const postId = parseInt(req.params["id"]!);
      const { emoji } = req.body;
      if (!emoji) {
        res.status(400).json({ error: "Emoji required" });
        return;
      }
      const summary = await reactionsService.addPostReaction(
        postId,
        req.user!.id,
        emoji,
      );

      const io = getSocketIO();
      io.emit("reaction:updated", { postId, summary });

      res.json(summary);
    } catch {
      res.status(500).json({ error: "Failed to add reaction" });
    }
  },
);

router.delete(
  "/:id/reactions",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const postId = parseInt(req.params["id"]!);
      const summary = await reactionsService.removePostReaction(
        postId,
        req.user!.id,
      );

      const io = getSocketIO();
      io.emit("reaction:updated", { postId, summary });

      res.json(summary);
    } catch {
      res.status(500).json({ error: "Failed to remove reaction" });
    }
  },
);

export default router;
