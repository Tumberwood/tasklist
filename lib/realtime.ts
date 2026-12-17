import type { Server } from "socket.io";

type GlobalWithIO = typeof globalThis & { __taskhubIO?: Server };

export function setIO(io: Server) {
  (globalThis as GlobalWithIO).__taskhubIO = io;
}

export function getIO(): Server | null {
  return (globalThis as GlobalWithIO).__taskhubIO ?? null;
}

export function taskRoom(taskId: string) {
  return `task:${taskId}`;
}

export function userRoom(userId: string) {
  return `user:${userId}`;
}

/** Broadcast to everyone currently joined to a task room. */
export function emitToTask(taskId: string, event: string, payload: unknown) {
  getIO()?.to(taskRoom(taskId)).emit(event, payload);
}

export function emitToUser(userId: string, event: string, payload: unknown) {
  getIO()?.to(userRoom(userId)).emit(event, payload);
}

export function emitToUsers(userIds: string[], event: string, payload: unknown) {
  const io = getIO();
  if (!io) return;
  for (const id of userIds) io.to(userRoom(id)).emit(event, payload);
}
