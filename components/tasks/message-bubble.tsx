"use client";

import * as React from "react";
import {
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Pencil,
  Pin,
  Reply,
  SmilePlus,
  Trash2,
  X,
} from "lucide-react";
import { UserAvatar } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatBytes } from "@/lib/utils";
import { formatTime } from "@/lib/client/format";
import { bubbleStyleFor } from "@/components/chat/theme-style";
import type { ChatMessage, ChatThemeConfig } from "@/lib/client/types";
import { cn } from "@/lib/utils";

const QUICK_EMOJIS = ["👍", "❤️", "😂", "😮", "🙏", "🎉", "👏", "🔥"];

export function MessageBubble({
  message,
  mine,
  theme,
  canDelete,
  onReply,
  onEdit,
  onDelete,
  onPin,
  onReact,
  highlighted,
  entering = false,
}: {
  message: ChatMessage;
  mine: boolean;
  theme: ChatThemeConfig;
  canDelete: boolean;
  onReply: (message: ChatMessage) => void;
  onEdit: (message: ChatMessage) => void;
  onDelete: (message: ChatMessage) => void;
  onPin: (message: ChatMessage) => void;
  onReact: (message: ChatMessage, emoji: string) => void;
  highlighted?: boolean;
  entering?: boolean;
}) {
  const [previewIndex, setPreviewIndex] = React.useState<number | null>(null);
  const imageCount = message.attachments.filter((item) => item.mimeType.startsWith("image/")).length;

  React.useEffect(() => {
    if (previewIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setPreviewIndex((current) =>
          current === null ? null : (current - 1 + imageCount) % imageCount
        );
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setPreviewIndex((current) =>
          current === null ? null : (current + 1) % imageCount
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewIndex, imageCount]);

  if (message.type === "SYSTEM") {
    return (
      <div className="my-2 flex justify-center motion-safe:animate-fade-in">
        <span className="max-w-[80%] rounded-full bg-black/[0.06] px-3 py-1 text-center text-[10.5px] text-foreground/60 backdrop-blur-sm">
          {message.body}
        </span>
      </div>
    );
  }

  const style = bubbleStyleFor(theme, mine);
  const hasAttachments = message.attachments.length > 0;
  const images = message.attachments.filter((attachment) =>
    attachment.mimeType.startsWith("image/")
  );
  const files = message.attachments.filter(
    (attachment) => !attachment.mimeType.startsWith("image/")
  );
  const activeImage = previewIndex !== null ? images[previewIndex] : null;

  return (
    <div
      id={`message-${message.id}`}
      className={cn(
        "group flex w-full items-end gap-2 transition-colors",
        mine ? "flex-row-reverse" : "flex-row",
        highlighted && "rounded-lg bg-amber-200/30",
        entering && "motion-safe:animate-message-in"
      )}
    >
      {!mine ? (
        message.sender ? (
          <UserAvatar user={message.sender} className="mb-4 h-7 w-7 shrink-0" />
        ) : (
          <span className="mb-4 h-7 w-7 shrink-0 rounded-full bg-muted" />
        )
      ) : null}

      <div className={cn("flex min-w-0 max-w-[82%] flex-col sm:max-w-[74%]", mine ? "items-end" : "items-start")}>
        {!mine && message.sender ? (
          <span className="mb-0.5 ml-1 text-[10px] font-medium text-foreground/55">
            {message.sender.name}
          </span>
        ) : null}

        <div className="relative">
          <div className={cn("relative", message.isDeleted && "opacity-70")} style={style}>
            {message.replyTo ? (
              <div
                className="mb-1.5 rounded-md border-l-2 px-2 py-1 text-[11px]"
                style={{
                  borderColor: mine ? theme.selfTextColor : theme.bubbleSelfColor,
                  backgroundColor: mine ? "rgba(255,255,255,.14)" : "rgba(15,23,42,.05)",
                  opacity: 0.9,
                }}
              >
                <p className="font-semibold" style={{ opacity: 0.85 }}>
                  {message.replyTo.senderName}
                </p>
                <p className="line-clamp-2" style={{ opacity: 0.75 }}>
                  {message.replyTo.body}
                </p>
              </div>
            ) : null}

            {images.length > 0 ? (
              <div
                className={cn(
                  "mb-1.5 grid gap-1",
                  images.length === 1 ? "grid-cols-1" : "grid-cols-2"
                )}
              >
                {images.map((image, index) => (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => setPreviewIndex(index)}
                    aria-label={`Pratinjau ${image.originalName}`}
                    className="relative block overflow-hidden rounded-lg bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/attachments/${image.id}?mode=inline`}
                      alt={image.originalName}
                      className="max-h-[260px] w-full object-cover transition-transform duration-200 hover:scale-[1.02]"
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            ) : null}

            {files.length > 0 ? (
              <div className="mb-1.5 space-y-1">
                {files.map((file) => (
                  <a
                    key={file.id}
                    href={`/api/attachments/${file.id}`}
                    className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors"
                    style={{ backgroundColor: mine ? "rgba(255,255,255,.14)" : "rgba(15,23,42,.05)" }}
                  >
                    <FileText className="h-4 w-4 shrink-0 opacity-70" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11.5px] font-medium">{file.originalName}</span>
                      <span className="block text-[9.5px] opacity-60">{formatBytes(file.size)}</span>
                    </span>
                    <Download className="h-3.5 w-3.5 shrink-0 opacity-60" />
                  </a>
                ))}
              </div>
            ) : null}

            {message.isDeleted ? (
              <p className="text-[12px] italic opacity-70">Pesan telah dihapus</p>
            ) : message.body ? (
              <p className="whitespace-pre-wrap break-words leading-relaxed">{message.body}</p>
            ) : null}

            <div
              className={cn("mt-1 flex items-center justify-end gap-1 text-[9.5px]", mine ? "" : "opacity-55")}
              style={{ opacity: mine ? 0.75 : undefined }}
            >
              {message.isPinned ? <Pin className="h-2.5 w-2.5" /> : null}
              {message.isEdited ? <span className="italic">diedit</span> : null}
              <span>{formatTime(message.createdAt)}</span>
              {mine ? (
                message.status === "read" ? (
                  <CheckCheck className="h-3 w-3 text-sky-300" />
                ) : message.status === "delivered" ? (
                  <CheckCheck className="h-3 w-3" />
                ) : (
                  <Check className="h-3 w-3" />
                )
              ) : null}
            </div>
          </div>

          {!message.isDeleted ? (
            <div
              className={cn(
                "absolute -top-7 z-10 flex items-center gap-0.5 rounded-lg border bg-card p-0.5 opacity-0 shadow-float transition-[opacity,transform] duration-150 group-hover:translate-y-0 group-hover:opacity-100 focus-within:translate-y-0 focus-within:opacity-100 translate-y-1",
                mine ? "right-0" : "left-0"
              )}
            >
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                    title="Beri reaksi"
                  >
                    <SmilePlus className="h-3.5 w-3.5" />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-1" side="top" align={mine ? "end" : "start"}>
                  <div className="flex gap-0.5">
                    {QUICK_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        onClick={() => onReact(message, emoji)}
                        className="rounded-md p-1.5 text-[16px] leading-none hover:bg-accent"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
              <button
                onClick={() => onReply(message)}
                className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                title="Balas"
              >
                <Reply className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => onPin(message)}
                className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                title={message.isPinned ? "Lepas pin" : "Sematkan"}
              >
                <Pin className="h-3.5 w-3.5" />
              </button>
              {mine ? (
                <button
                  onClick={() => onEdit(message)}
                  className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                  title="Edit"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              ) : null}
              {mine || canDelete ? (
                <button
                  onClick={() => onDelete(message)}
                  className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  title="Hapus"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        {message.reactions.length > 0 ? (
          <div className={cn("-mt-1 flex flex-wrap gap-1", mine ? "justify-end" : "justify-start")}>
            {message.reactions.map((reaction) => (
              <button
                key={reaction.emoji}
                onClick={() => onReact(message, reaction.emoji)}
                title={reaction.users.join(", ")}
                className={cn(
                  "flex items-center gap-1 rounded-full border bg-card px-1.5 py-0.5 text-[10.5px] shadow-sm transition-[background-color,transform] hover:scale-105 hover:bg-accent active:scale-95",
                  reaction.reacted && "border-primary/40 bg-primary/10 text-primary"
                )}
              >
                <span>{reaction.emoji}</span>
                <span className="font-medium">{reaction.count}</span>
              </button>
            ))}
          </div>
        ) : null}

        {hasAttachments && !message.body ? (
          <span className="mt-1 text-[9px] text-foreground/40">{message.attachments.length} lampiran</span>
        ) : null}

        <Dialog
          open={activeImage !== null}
          onOpenChange={(open) => { if (!open) setPreviewIndex(null); }}
        >
          <DialogContent
            hideClose
            className="flex h-[92vh] max-w-[92vw] flex-col overflow-hidden border-0 bg-[#0b141a] p-0 text-white shadow-none sm:max-w-[960px]"
          >
            <DialogTitle className="sr-only">Pratinjau gambar</DialogTitle>
            <DialogDescription className="sr-only">
              {activeImage?.originalName ?? "Gambar lampiran"}
            </DialogDescription>

            <div className="flex shrink-0 items-center gap-3 border-b border-white/10 bg-[#111b21] px-4 py-3">
              {message.sender ? (
                <UserAvatar user={message.sender} className="h-9 w-9 shrink-0" />
              ) : (
                <span className="h-9 w-9 shrink-0 rounded-full bg-white/10" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium">{message.sender?.name ?? "Sistem"}</p>
                <p className="truncate text-[10.5px] text-white/55">
                  {activeImage?.originalName} · {formatTime(message.createdAt)}
                </p>
              </div>
              {images.length > 1 ? (
                <span className="shrink-0 rounded-full bg-white/10 px-2 py-1 text-[10.5px] tabular-nums">
                  {(previewIndex ?? 0) + 1} / {images.length}
                </span>
              ) : null}
              {activeImage ? (
                <a
                  href={`/api/attachments/${activeImage.id}`}
                  download={activeImage.originalName}
                  aria-label="Unduh gambar"
                  title="Unduh gambar"
                  className="rounded-full p-2 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <Download className="h-4 w-4" />
                </a>
              ) : null}
              <button
                onClick={() => setPreviewIndex(null)}
                aria-label="Tutup pratinjau"
                className="rounded-full p-2 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center bg-[#0b141a] p-3 sm:p-6">
              {activeImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/attachments/${activeImage.id}?mode=inline`}
                  alt={activeImage.originalName}
                  className="max-h-full max-w-full object-contain"
                />
              ) : null}
              {images.length > 1 ? (
                <>
                  <button
                    onClick={() =>
                      setPreviewIndex((current) =>
                        current === null ? null : (current - 1 + images.length) % images.length
                      )
                    }
                    aria-label="Gambar sebelumnya"
                    className="absolute left-2 rounded-full bg-black/45 p-2 text-white transition-colors hover:bg-black/70 sm:left-4"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() =>
                      setPreviewIndex((current) =>
                        current === null ? null : (current + 1) % images.length
                      )
                    }
                    aria-label="Gambar berikutnya"
                    className="absolute right-2 rounded-full bg-black/45 p-2 text-white transition-colors hover:bg-black/70 sm:right-4"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              ) : null}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
