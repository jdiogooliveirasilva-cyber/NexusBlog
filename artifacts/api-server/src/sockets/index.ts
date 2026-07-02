import { Server as SocketIOServer } from "socket.io";
import { verifyAccessToken } from "../lib/token.js";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

let io: SocketIOServer;
const onlineUsers = new Map<number, Set<string>>();

export function initSocketIO(server: SocketIOServer) {
  io = server;

  io.on("connection", async (socket) => {
    let userId: number | null = null;

    // Authenticate via token in handshake
    const token = socket.handshake.auth?.["token"] as string | undefined;
    if (token) {
      try {
        const payload = verifyAccessToken(token);
        const [user] = await db
          .select({ id: usersTable.id, isBanned: usersTable.isBanned })
          .from(usersTable)
          .where(eq(usersTable.id, payload.userId))
          .limit(1);

        if (user && !user.isBanned) {
          userId = user.id;
          socket.join(`user:${userId}`);

          if (!onlineUsers.has(userId)) {
            onlineUsers.set(userId, new Set());
          }
          onlineUsers.get(userId)!.add(socket.id);

          io.emit("user:online-count", { count: onlineUsers.size });
        }
      } catch {
        // Invalid token — allow connection as guest
      }
    }

    socket.on("disconnect", () => {
      if (userId) {
        const sockets = onlineUsers.get(userId);
        if (sockets) {
          sockets.delete(socket.id);
          if (sockets.size === 0) {
            onlineUsers.delete(userId);
          }
        }
        io.emit("user:online-count", { count: onlineUsers.size });
      }
    });
  });

  return io;
}

export function getSocketIO(): SocketIOServer {
  if (!io) throw new Error("SocketIO not initialized");
  return io;
}

export function getOnlineUserIds(): Set<number> {
  return new Set(onlineUsers.keys());
}
