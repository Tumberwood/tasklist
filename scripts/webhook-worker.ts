import "dotenv/config";
import { processWebhookQueue, recoverStuckEvents } from "../modules/webhooks/service";
import { logger } from "../lib/logger";

/**
 * Standalone webhook worker for aaPanel / PM2 deployments where you want the
 * queue processed by a dedicated process instead of the web process.
 * Usage: npm run worker
 */
async function loop() {
  await recoverStuckEvents().catch(() => undefined);
  for (;;) {
    try {
      await processWebhookQueue(20);
    } catch (error) {
      logger.error("worker", "Queue processing failed", error);
    }
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
}

loop();
