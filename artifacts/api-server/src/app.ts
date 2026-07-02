import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";
import { pinoHttp } from "pino-http";
import { logger } from "./lib/logger.js";
import { sanitizeInput } from "./middleware/sanitize.js";

import authRoutes from "./routes/auth.js";
import postsRoutes from "./routes/posts.js";
import commentsRoutes from "./routes/comments.js";
import commentActionsRoutes from "./routes/commentActions.js";
import usersRoutes from "./routes/users.js";
import notificationsRoutes from "./routes/notifications.js";
import uploadsRoutes from "./routes/uploads.js";
import adminRoutes from "./routes/admin.js";
import settingsRoutes from "./routes/settings.js";
import healthRoutes from "./routes/index.js";
import { config } from "./config/index.js";

const app = express();

// Security headers
app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: false,
  }),
);

// CORS
const allowedOrigins = (process.env["ALLOWED_ORIGINS"] || "")
  .split(",")
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        cb(null, true);
      } else {
        cb(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  }),
);

// Request logging
app.use(pinoHttp({ logger }));

// Body parsing
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(cookieParser());

// Input sanitization
app.use(sanitizeInput);

// Base path — must be declared before any use
const basePath = (process.env["BASE_PATH"] || "/api").replace(/\/$/, "");

// Serve uploaded files statically under /api/uploads
const uploadDir = path.resolve(config.uploadDir);
app.use(`${basePath}/uploads`, express.static(uploadDir));

// Routes
app.use(`${basePath}/healthz`, healthRoutes);
app.use(`${basePath}/auth`, authRoutes);
app.use(`${basePath}/posts`, postsRoutes);
app.use(`${basePath}/posts/:postId/comments`, commentsRoutes);
app.use(`${basePath}/comments`, commentActionsRoutes);
app.use(`${basePath}/users`, usersRoutes);
app.use(`${basePath}/notifications`, notificationsRoutes);
app.use(`${basePath}/uploads`, uploadsRoutes);
app.use(`${basePath}/admin`, adminRoutes);
app.use(`${basePath}/settings`, settingsRoutes);

// 404
app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Error handler
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    logger.error({ err }, "Unhandled error");
    res.status(500).json({ error: "Internal server error" });
  },
);

export default app;
