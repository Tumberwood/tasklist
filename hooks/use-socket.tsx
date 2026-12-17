"use client";

import * as React from "react";
import { io, type Socket } from "socket.io-client";

const SocketContext = React.createContext<Socket | null>(null);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const [socket, setSocket] = React.useState<Socket | null>(null);

  React.useEffect(() => {
    const instance = io({
      path: "/socket.io",
      withCredentials: true,
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 800,
      reconnectionDelayMax: 5000,
    });
    setSocket(instance);
    return () => {
      instance.disconnect();
    };
  }, []);

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  return React.useContext(SocketContext);
}

/** Joins a task room while mounted and reports presence/typing. */
export function useTaskRoom(taskId: string | null) {
  const socket = useSocket();
  const [presence, setPresence] = React.useState<
    Array<{ id: string; name: string; avatarPath: string | null }>
  >([]);
  const [typingUsers, setTypingUsers] = React.useState<Record<string, string>>({});
  const [connected, setConnected] = React.useState(false);

  React.useEffect(() => {
    if (!socket || !taskId) return;

    const join = () => {
      socket.emit("task:join", { taskId }, (response: { ok: boolean; presence?: typeof presence }) => {
        if (response?.ok) {
          setConnected(true);
          if (response.presence) setPresence(response.presence);
        }
      });
    };

    join();
    socket.on("connect", join);

    const onPresence = (payload: { taskId: string; users: typeof presence }) => {
      if (payload.taskId === taskId) setPresence(payload.users);
    };
    const onTyping = (payload: {
      taskId: string;
      userId: string;
      name: string;
      isTyping: boolean;
    }) => {
      if (payload.taskId !== taskId) return;
      setTypingUsers((prev) => {
        const next = { ...prev };
        if (payload.isTyping) next[payload.userId] = payload.name;
        else delete next[payload.userId];
        return next;
      });
    };
    const onRevoked = (payload: { taskId: string }) => {
      if (payload.taskId === taskId) setConnected(false);
    };

    socket.on("presence:update", onPresence);
    socket.on("typing:update", onTyping);
    socket.on("room:revoked", onRevoked);

    return () => {
      socket.emit("task:leave", { taskId });
      socket.off("connect", join);
      socket.off("presence:update", onPresence);
      socket.off("typing:update", onTyping);
      socket.off("room:revoked", onRevoked);
      setPresence([]);
      setTypingUsers({});
      setConnected(false);
    };
  }, [socket, taskId]);

  const setTyping = React.useCallback(
    (isTyping: boolean) => {
      if (!socket || !taskId) return;
      socket.emit("typing", { taskId, isTyping });
    },
    [socket, taskId]
  );

  const sendRead = React.useCallback(
    (lastMessageId?: string) => {
      if (!socket || !taskId) return;
      socket.emit("messages:read", { taskId, lastMessageId });
    },
    [socket, taskId]
  );

  return { socket, presence, typingUsers, connected, setTyping, sendRead };
}
