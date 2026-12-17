import "dotenv/config";
import { createServer } from "http";
import next from "next";
import { initSocketServer } from "./socket/server";
import { startWebhookWorker } from "./lib/webhook-worker";
import { logger } from "./lib/logger";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOST || "0.0.0.0";
const port = Number(process.env.PORT || 3000);

// Keep the app URL in sync for absolute links in webhooks / emails.
if (!process.env.APP_URL) {
  process.env.APP_URL = `http://localhost:${port}`;
}

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    const server = createServer((req, res) => {
      // Socket.IO owns its own path; do not proxy it into Next.js.
      if (req.url?.startsWith("/socket.io")) return;
      void handle(req, res);
    });

    initSocketServer(server);
    startWebhookWorker();

    server.listen(port, hostname, () => {
      logger.info(
        "server",
        `TaskHub ready on http://${hostname === "0.0.0.0" ? "localhost" : hostname}:${port} (${dev ? "development" : "production"})`
      );
    });

    const shutdown = (signal: string) => {
      logger.info("server", `${signal} received, shutting down…`);
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 10_000).unref();
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  })
  .catch((error) => {
    logger.error("server", "Failed to start Next.js", error);
    process.exit(1);
  });
