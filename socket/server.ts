import type { Server as HttpServer } from "http";
import { Server, type Socket } from "socket.io";
import { getUserFromToken, SESSION_COOKIE } from "@/lib/auth/session";
import { canJoinTaskRoom } from "@/modules/tasks/access";
import {
  markDeliveredForUser,
  markReadForUser,
} from "@/modules/chat/service";
import { logger } from "@/lib/logger";
import { setIO } from "@/lib/realtime";

type PresenceUser = { id: string; name: string; avatarPath: string | null };
type PresenceEntry = { user: PresenceUser; sockets: Set<string> };

const presence = new Map<string, Map<string, PresenceEntry>>();

function parseCookies(header?: string) {
  const result: Record<string, string> = {};
  if (!header) return result;
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) result[key] = decodeURIComponent(value);
  }
  return result;
}

function presenceList(taskId: string) {
  const room = presence.get(taskId);
  if (!room) return [];
  return [...room.values()].map((entry) => entry.user);
}

function broadcastPresence(io: Server, taskId: string) {
  io.to(`task:${taskId}`).emit("presence:update", {
    taskId,
    users: presenceList(taskId),
  });
}

function addPresence(io: Server, taskId: string, socket: Socket) {
  const user = socket.data.user;
  let room = presence.get(taskId);
  if (!room) {
    room = new Map();
    presence.set(taskId, room);
  }
  const existing = room.get(user.id);
  if (existing) {
    existing.sockets.add(socket.id);
  } else {
    room.set(user.id, {
      user: { id: user.id, name: user.name, avatarPath: user.avatarPath },
      sockets: new Set([socket.id]),
    });
  }
  broadcastPresence(io, taskId);
}

function removePresence(io: Server, taskId: string, socket: Socket) {
  const room = presence.get(taskId);
  if (!room) return;
  const entry = room.get(socket.data.user.id);
  if (!entry) return;
  entry.sockets.delete(socket.id);
  if (entry.sockets.size === 0) room.delete(socket.data.user.id);
  if (room.size === 0) presence.delete(taskId);
  else broadcastPresence(io, taskId);
}

export function initSocketServer(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    path: "/socket.io",
    serveClient: false,
    pingInterval: 25_000,
    pingTimeout: 20_000,
    maxHttpBufferSize: 1_000_000,
    cors: {
      origin: process.env.APP_URL ? [process.env.APP_URL] : true,
      credentials: true,
    },
  });

  setIO(io);

  io.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers.cookie);
      const token = cookies[SESSION_COOKIE];
      if (!token) return next(new Error("UNAUTHORIZED"));
      const user = await getUserFromToken(token);
      if (!user) return next(new Error("UNAUTHORIZED"));
      socket.data.user = user;
      socket.data.userId = user.id;
      next();
    } catch (error) {
      logger.error("socket", "Authentication failed", error);
      next(new Error("UNAUTHORIZED"));
    }
  });

  io.on("connection", (socket) => {
    const user = socket.data.user as {
      id: string;
      name: string;
      avatarPath: string | null;
    };
    socket.join(`user:${user.id}`);
    logger.debug("socket", `connected ${user.name} (${socket.id})`);

    socket.on(
      "task:join",
      async (
        payload: { taskId?: string },
        ack?: (response: { ok: boolean; error?: string; presence?: PresenceUser[] }) => void
      ) => {
        try {
          const taskId = payload?.taskId;
          if (!taskId) return ack?.({ ok: false, error: "taskId wajib" });
          const allowed = await canJoinTaskRoom(user.id, taskId);
          if (!allowed) return ack?.({ ok: false, error: "FORBIDDEN" });

          await socket.join(`task:${taskId}`);
          addPresence(io, taskId, socket);
          await markDeliveredForUser(user.id, taskId);
          ack?.({ ok: true, presence: presenceList(taskId) });
        } catch (error) {
          logger.error("socket", "join failed", error);
          ack?.({ ok: false, error: "JOIN_FAILED" });
        }
      }
    );

    socket.on("task:leave", (payload: { taskId?: string }) => {
      const taskId = payload?.taskId;
      if (!taskId) return;
      socket.leave(`task:${taskId}`);
      removePresence(io, taskId, socket);
    });

    socket.on(
      "typing",
      (payload: { taskId?: string; isTyping?: boolean }) => {
        const taskId = payload?.taskId;
        if (!taskId || !socket.rooms.has(`task:${taskId}`)) return;
        socket.to(`task:${taskId}`).emit("typing:update", {
          taskId,
          userId: user.id,
          name: user.name,
          isTyping: Boolean(payload.isTyping),
        });
      }
    );

    socket.on(
      "messages:read",
      async (payload: { taskId?: string; lastMessageId?: string }) => {
        try {
          if (!payload?.taskId) return;
          if (!socket.rooms.has(`task:${payload.taskId}`)) return;
          await markReadForUser(user.id, payload.taskId, payload.lastMessageId);
        } catch (error) {
          logger.error("socket", "read receipt failed", error);
        }
      }
    );

    socket.on("disconnect", () => {
      for (const room of socket.rooms) {
        if (room.startsWith("task:")) {
          removePresence(io, room.slice(5), socket);
        }
      }
      logger.debug("socket", `disconnected ${user.name} (${socket.id})`);
    });
  });

  logger.info("socket", "Socket.IO server initialized on /socket.io");
  return io;
}
