"use client";

import * as React from "react";
import { toast } from "sonner";
import { AlertCircle, ImagePlus, Paperclip, Pencil, Send, Smile, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { api, errorMessage } from "@/lib/client/api";
import { MAX_TASK_ATTACHMENT_BYTES } from "@/lib/constants";
import { formatBytes } from "@/lib/utils";
import type { ChatMessage, MessageAttachment } from "@/lib/client/types";

const EMOJIS = ["😀", "😄", "😅", "🙂", "😉", "😍", "🤔", "😎", "😢", "😡", "👍", "👎", "🙏", "👏", "🎉", "❤️", "🔥", "✅", "📌", "⚠️"];

export function ChatComposer({
  taskId,
  canSend,
  canUpload,
  replyTo,
  editing,
  onCancelReply,
  onCancelEdit,
  onSend,
  onUpdate,
  setTyping,
}: {
  taskId: string;
  canSend: boolean;
  canUpload: boolean;
  replyTo: ChatMessage | null;
  editing: ChatMessage | null;
  onCancelReply: () => void;
  onCancelEdit: () => void;
  onSend: (payload: { body: string; attachmentIds: string[] }) => Promise<boolean>;
  onUpdate: (payload: { body: string }) => Promise<boolean>;
  setTyping: (typing: boolean) => void;
}) {
  const [value, setValue] = React.useState("");
  const [attachments, setAttachments] = React.useState<MessageAttachment[]>([]);
  const [uploading, setUploading] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const typingTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [oversizedFiles, setOversizedFiles] = React.useState<{ name: string; size: number }[]>([]);

  React.useEffect(() => {
    if (editing) {
      setValue(editing.body ?? "");
      textareaRef.current?.focus();
    }
  }, [editing]);

  React.useEffect(() => {
    if (replyTo) textareaRef.current?.focus();
  }, [replyTo]);

  React.useEffect(() => {
    return () => {
      if (typingTimer.current) clearTimeout(typingTimer.current);
    };
  }, []);

  const emitTyping = (next: string) => {
    setValue(next);
    if (editing) return;
    if (next.length > 0) setTyping(true);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => setTyping(false), 1600);
  };

  const upload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!canUpload) {
      toast.error("Anda tidak memiliki izin upload attachment.");
      return;
    }
    const selected = Array.from(files);
    const rejected = selected.filter((file) => file.size > MAX_TASK_ATTACHMENT_BYTES);
    const list = selected
      .filter((file) => file.size <= MAX_TASK_ATTACHMENT_BYTES)
      .slice(0, 10);

    if (rejected.length > 0) {
      setOversizedFiles(rejected.map((file) => ({ name: file.name, size: file.size })));
    }
    if (list.length === 0) return;

    setUploading(true);
    try {
      const formData = new FormData();
      for (const file of list) formData.append("files", file);
      const result = await api.upload<{ attachments: MessageAttachment[] }>(
        `/api/tasks/${taskId}/attachments`,
        formData
      );
      setAttachments((current) => [...current, ...result.attachments]);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (sending || uploading) return;
    if (editing) {
      if (!value.trim()) return;
      setSending(true);
      const ok = await onUpdate({ body: value.trim() });
      setSending(false);
      if (ok) {
        setValue("");
        onCancelEdit();
      }
      return;
    }

    if (!value.trim() && attachments.length === 0) return;

    setSending(true);
    const ok = await onSend({
      body: value.trim(),
      attachmentIds: attachments.map((attachment) => attachment.id),
    });
    setSending(false);
    if (ok) {
      setValue("");
      setAttachments([]);
      onCancelReply();
      setTyping(false);
    }
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submit();
    }
  };

  if (!canSend) {
    return (
      <div className="border-t bg-card/80 px-3 py-3 text-center text-[12px] text-muted-foreground backdrop-blur">
        Anda tidak memiliki izin untuk mengirim pesan di ruang ini.
      </div>
    );
  }

  return (
    <div className="border-t bg-card/85 px-3 py-2.5 backdrop-blur-md">
      {replyTo ? (
        <div className="mb-2 flex items-start gap-2 rounded-lg border-l-2 border-primary bg-primary/[0.06] px-2.5 py-1.5 motion-safe:animate-slide-in">
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] font-semibold text-primary">
              Membalas {replyTo.sender?.name ?? "Sistem"}
            </p>
            <p className="line-clamp-1 text-[11px] text-muted-foreground">
              {replyTo.body || `${replyTo.attachments.length} lampiran`}
            </p>
          </div>
          <button onClick={onCancelReply} className="rounded p-0.5 text-muted-foreground hover:text-foreground">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {editing ? (
        <div className="mb-2 flex items-start gap-2 rounded-lg border-l-2 border-amber-500 bg-amber-50 px-2.5 py-1.5 motion-safe:animate-slide-in dark:bg-amber-950/40">
          <Pencil className="mt-0.5 h-3 w-3 shrink-0 text-amber-600" />
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">Mengedit pesan</p>
            <p className="line-clamp-1 text-[11px] text-muted-foreground">{editing.body}</p>
          </div>
          <button
            onClick={() => {
              onCancelEdit();
              setValue("");
            }}
            className="rounded p-0.5 text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {attachments.length > 0 ? (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {attachments.map((attachment) => (
            <div
              key={attachment.id}
              className="flex items-center gap-2 rounded-lg border bg-muted/40 px-2 py-1 text-[11px] motion-safe:animate-pop-in"
            >
              {attachment.mimeType.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/attachments/${attachment.id}?mode=inline`}
                  alt={attachment.originalName}
                  className="h-6 w-6 rounded object-cover"
                />
              ) : (
                <Paperclip className="h-3 w-3 text-muted-foreground" />
              )}
              <span className="max-w-[160px] truncate">{attachment.originalName}</span>
              <span className="text-[9.5px] text-muted-foreground">{formatBytes(attachment.size)}</span>
              <button
                onClick={() =>
                  setAttachments((current) => current.filter((item) => item.id !== attachment.id))
                }
                className="rounded p-0.5 text-muted-foreground hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex items-end gap-1.5">
        <input
          ref={fileRef}
          type="file"
          multiple
          className="hidden"
          accept="image/png,image/jpeg,image/webp,image/gif,image/avif,application/pdf,text/plain,text/csv,application/json,application/zip,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
          onChange={(event) => {
            void upload(event.target.files);
            event.target.value = "";
          }}
        />
        <span className="flex items-center">
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={() => fileRef.current?.click()}
            loading={uploading}
            disabled={!canUpload}
            title="Lampirkan file"
            aria-label="Lampirkan file"
          >
            {uploading ? null : <Paperclip className="h-4 w-4" />}
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={() => fileRef.current?.click()}
            disabled={!canUpload}
            className="hidden sm:inline-flex"
            title="Lampirkan gambar"
            aria-label="Lampirkan gambar"
          >
            <ImagePlus className="h-4 w-4" />
          </Button>
        </span>

        <Popover>
          <PopoverTrigger asChild>
            <Button type="button" size="icon-sm" variant="ghost" title="Emoji" aria-label="Emoji">
              <Smile className="h-4 w-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[248px] p-1.5" side="top" align="start">
            <div className="grid grid-cols-7 gap-0.5">
              {EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => {
                    setValue((current) => current + emoji);
                    textareaRef.current?.focus();
                  }}
                  className="rounded p-1 text-[17px] leading-none hover:bg-accent"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        <textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => emitTyping(event.target.value)}
          onKeyDown={onKeyDown}
          rows={1}
          placeholder={editing ? "Edit pesan…" : "Tulis pesan… (Enter untuk kirim)"}
          className="max-h-[140px] min-h-[38px] flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2 text-[13px] shadow-sm outline-none transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-muted-foreground focus:border-ring focus:bg-card focus:ring-2 focus:ring-ring/25 scrollbar-thin"
        />

        <Button
          type="button"
          size="icon"
          className="h-[38px] w-[38px] rounded-xl transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-95"
          onClick={() => void submit()}
          loading={sending}
          disabled={(!value.trim() && attachments.length === 0 && !editing) || uploading}
          aria-label="Kirim pesan"
        >
          {sending ? null : editing ? <Pencil className="h-4 w-4" /> : <Send className="h-4 w-4" />}
        </Button>
      </div>

      <Dialog
        open={oversizedFiles.length > 0}
        onOpenChange={(open) => { if (!open) setOversizedFiles([]); }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5 shrink-0" /> Ukuran file terlalu besar
            </DialogTitle>
            <DialogDescription>
              Setiap lampiran maksimal 2 MB. File berikut tidak dikirim:
            </DialogDescription>
          </DialogHeader>
          <ul className="space-y-1.5 rounded-lg bg-muted/50 p-3 text-[12px]">
            {oversizedFiles.map((file) => (
              <li key={`${file.name}-${file.size}`} className="flex items-center justify-between gap-3">
                <span className="min-w-0 truncate font-medium">{file.name}</span>
                <span className="shrink-0 text-destructive">{formatBytes(file.size)}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-end">
            <Button onClick={() => setOversizedFiles([])}>Mengerti</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
