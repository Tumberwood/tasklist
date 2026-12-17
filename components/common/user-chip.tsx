import { UserAvatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { UserLite } from "@/lib/client/types";

export function UserChip({
  user,
  subtitle,
  className,
  avatarClassName,
}: {
  user: UserLite;
  subtitle?: string | null;
  className?: string;
  avatarClassName?: string;
}) {
  return (
    <span className={cn("flex min-w-0 items-center gap-2", className)}>
      <UserAvatar user={user} className={cn("h-7 w-7", avatarClassName)} />
      <span className="min-w-0">
        <span className="block truncate text-[12.5px] font-medium leading-tight">{user.name}</span>
        {subtitle ? (
          <span className="block truncate text-[10.5px] text-muted-foreground">{subtitle}</span>
        ) : null}
      </span>
    </span>
  );
}

export function AvatarStack({ users, max = 4 }: { users: UserLite[]; max?: number }) {
  if (users.length === 0) return null;
  const visible = users.slice(0, max);
  const rest = users.length - visible.length;
  return (
    <div className="flex items-center">
      {visible.map((user, index) => (
        <UserAvatar
          key={user.id}
          user={user}
          className={cn("h-7 w-7 ring-2 ring-background", index > 0 && "-ml-2")}
        />
      ))}
      {rest > 0 ? (
        <span className="-ml-2 flex h-7 w-7 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground ring-2 ring-background">
          +{rest}
        </span>
      ) : null}
    </div>
  );
}
