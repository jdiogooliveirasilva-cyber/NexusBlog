import { createServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import app from "./app.js";
import { logger } from "./lib/logger.js";
import { initSocketIO } from "./sockets/index.js";
import { db } from "@workspace/db";
import { settingsTable } from "@workspace/db";

const rawPort = process.env["PORT"];
if (!rawPort) throw new Error("PORT environment variable is required");

const port = Number(rawPort);
if (Number.isNaN(port) || port <= 0) throw new Error(`Invalid PORT: "${rawPort}"`);

const allowedOrigins = (process.env["ALLOWED_ORIGINS"] || "")
  .split(",")
  .filter(Boolean);

const httpServer = createServer(app);

const io = new SocketIOServer(httpServer, {
  cors: {
    // When no explicit origins are configured, allow any origin (dev mode).
    // In production, set ALLOWED_ORIGINS.
    origin: allowedOrigins.length > 0 ? allowedOrigins : true,
    credentials: false,
  },
  path: "/api/socket.io",
});

initSocketIO(io);

// Seed default settings if not present
async function seedSettings() {
  try {
    const existing = await db.select().from(settingsTable).limit(1);
    if (existing.length === 0) {
      await db.insert(settingsTable).values({});
      logger.info("Default settings seeded");
    }
  } catch (err) {
    logger.warn({ err }, "Could not seed settings");
  }
}

httpServer.listen(port, async () => {
  logger.info({ port }, "Server listening");
  await seedSettings();
});
