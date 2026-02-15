import { io as socketClient } from "socket.io-client";

type NotificationPayload = {
  id: string;
  type: "message" | "visit";
  title: string;
  body: string;
  clientName?: string | null;
  listingTitle?: string | null;
  href?: string;
  createdAt: string;
};

const socketUrl =
  process.env.SOCKET_URL ??
  process.env.NEXT_PUBLIC_SOCKET_URL ??
  "http://localhost:3001";

export function emitNotification(userId: string, notification: NotificationPayload) {
  const socket = socketClient(socketUrl, { transports: ["websocket"] });
  socket.emit("notifyUser", { userId, notification });
  socket.disconnect();
}
