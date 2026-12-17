import prisma from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { notifyUsers, pushNotifications } from "@/modules/notifications/service";
import { processWebhookQueue, recoverStuckEvents } from "@/modules/webhooks/service";

const globalWorker = globalThis as unknown as {
  __taskhubWorker?: { timer: NodeJS.Timeout; running: boolean; intervalMs: number };
};

const INTERVAL_MS = Number(process.env.WEBHOOK_WORKER_INTERVAL_MS || 5000);

export function wakeWebhookWorker() {
  const worker = globalWorker.__taskhubWorker;
  if (!worker || worker.running) return;
  void tick();
}

async function tick() {
  const worker = globalWorker.__taskhubWorker;
  if (!worker || worker.running) return;
  worker.running = true;
  try {
    await processWebhookQueue(10);
  } catch (error) {
    logger.error("worker", "Webhook queue processing failed", error);
  } finally {
    worker.running = false;
  }
}

async function deadlineScan() {
  try {
    const soon = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const tasks = await prisma.taskHeader.findMany({
      where: {
        deletedAt: null,
        deadline: { lte: soon, gte: new Date() },
        status: { notIn: ["COMPLETED", "CANCELLED"] },
        OR: [
          { deadlineReminderAt: null },
          { deadlineReminderAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
        ],
      },
      include: {
        assignee: { select: { id: true } },
        reporter: { select: { id: true } },
        collaborators: { select: { userId: true } },
      },
      take: 50,
    });

    for (const task of tasks) {
      const targets = new Set<string>();
      if (task.assigneeId) targets.add(task.assigneeId);
      targets.add(task.reporterId);
      task.collaborators.forEach((c) => targets.add(c.userId));

      const notifications = await notifyUsers(prisma, {
        userIds: [...targets],
        type: "DEADLINE",
        title: "Deadline mendekat",
        body: `${task.transactionNumber} · ${task.title}`,
        taskId: task.id,
        link: `/tasks/${task.id}`,
      });
      pushNotifications(notifications);
      await prisma.taskHeader.update({
        where: { id: task.id },
        data: { deadlineReminderAt: new Date() },
      });
    }
  } catch (error) {
    logger.error("worker", "Deadline scan failed", error);
  }
}

export function startWebhookWorker() {
  if (process.env.WEBHOOK_WORKER_ENABLED === "false") return;
  if (globalWorker.__taskhubWorker) return;

  globalWorker.__taskhubWorker = {
    intervalMs: INTERVAL_MS,
    running: false,
    timer: setInterval(() => {
      void tick();
      if (Math.random() < 0.1) void deadlineScan();
    }, INTERVAL_MS),
  };

  void recoverStuckEvents();
  void deadlineScan();
  logger.info("worker", `Webhook worker started (every ${INTERVAL_MS}ms)`);
}

export function stopWebhookWorker() {
  const worker = globalWorker.__taskhubWorker;
  if (!worker) return;
  clearInterval(worker.timer);
  delete globalWorker.__taskhubWorker;
}
