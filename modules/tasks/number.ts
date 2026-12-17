import type { Prisma } from "@prisma/client";

/** Allocates TASK-YYYY-NNNNNN atomically using a per-year counter row. */
export async function nextTransactionNumber(tx: Prisma.TransactionClient) {
  const year = new Date().getFullYear();

  await tx.$executeRaw`
    INSERT INTO task_sequences (\`year\`, last_number, updated_at)
    VALUES (${year}, 1, NOW())
    ON DUPLICATE KEY UPDATE last_number = last_number + 1, updated_at = NOW()
  `;

  const rows = await tx.$queryRaw<Array<{ last_number: bigint | number }>>`
    SELECT last_number FROM task_sequences WHERE \`year\` = ${year}
  `;

  const value = Number(rows[0]?.last_number ?? 1);
  return `TASK-${year}-${String(value).padStart(6, "0")}`;
}
