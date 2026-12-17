import { format, formatDistanceToNow } from "date-fns";
import { id as localeId } from "date-fns/locale";

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return format(date, "dd MMM yyyy", { locale: localeId });
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return format(date, "dd MMM yyyy, HH:mm", { locale: localeId });
}

export function formatTime(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  return format(date, "HH:mm");
}

export function formatRelative(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return formatDistanceToNow(date, { addSuffix: true, locale: localeId });
}

export function formatDayLabel(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  return format(date, "EEEE, dd MMM yyyy", { locale: localeId });
}

export function isSameDay(a: string | Date, b: string | Date) {
  const da = typeof a === "string" ? new Date(a) : a;
  const db = typeof b === "string" ? new Date(b) : b;
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  );
}

export function dueMeta(deadline: string | null, status: string) {
  if (!deadline) return { label: "Tanpa deadline", tone: "text-muted-foreground", overdue: false };
  const done = status === "COMPLETED" || status === "CANCELLED";
  const date = new Date(deadline);
  const diff = date.getTime() - Date.now();
  const overdue = !done && diff < 0;

  if (overdue) {
    return {
      label: `Terlambat ${formatDistanceToNow(date, { locale: localeId })}`,
      tone: "text-red-600 dark:text-red-400",
      overdue: true,
    };
  }
  if (done) {
    return { label: formatDate(date), tone: "text-muted-foreground", overdue: false };
  }
  if (diff < 24 * 60 * 60 * 1000) {
    return {
      label: `Hari ini · ${format(date, "HH:mm")}`,
      tone: "text-amber-600 dark:text-amber-400",
      overdue: false,
    };
  }
  if (diff < 3 * 24 * 60 * 60 * 1000) {
    return {
      label: formatDistanceToNow(date, { addSuffix: true, locale: localeId }),
      tone: "text-amber-600 dark:text-amber-400",
      overdue: false,
    };
  }
  return { label: formatDate(date), tone: "text-muted-foreground", overdue: false };
}

export function toDateInput(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return format(date, "yyyy-MM-dd");
}
