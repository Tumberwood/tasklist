import { TASK_PRIORITY_META, TASK_STATUS_META, type TaskPriorityValue, type TaskStatusValue } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function StatusBadge({
  status,
  className,
  dot = true,
}: {
  status: string;
  className?: string;
  dot?: boolean;
}) {
  const meta = TASK_STATUS_META[status as TaskStatusValue] ?? TASK_STATUS_META.OPEN;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium",
        meta.className,
        className
      )}
    >
      {dot ? <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} /> : null}
      {meta.label}
    </span>
  );
}

export function PriorityBadge({ priority, className }: { priority: string; className?: string }) {
  const meta = TASK_PRIORITY_META[priority as TaskPriorityValue] ?? TASK_PRIORITY_META.NORMAL;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium",
        meta.className,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-sm", meta.bar)} />
      {meta.label}
    </span>
  );
}

export function CategoryDot({ color, label, className }: { color: string; label?: string; className?: string }) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5 text-[11.5px] text-muted-foreground", className)}>
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      {label ? <span className="truncate">{label}</span> : null}
    </span>
  );
}
