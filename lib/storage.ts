import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { AppError } from "@/lib/errors";
import { ALLOWED_DOCUMENT_TYPES, ALLOWED_IMAGE_TYPES } from "@/lib/constants";

const STORAGE_ROOT = path.resolve(
  process.cwd(),
  process.env.STORAGE_ROOT || "storage"
);

export const MAX_UPLOAD_BYTES =
  Number(process.env.MAX_UPLOAD_MB || 25) * 1024 * 1024;

export type UploadCategory = "uploads" | "avatars" | "wallpapers";

const EXTENSION_BY_MIME: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
  "application/pdf": ".pdf",
  "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "application/vnd.ms-excel": ".xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
  "application/vnd.ms-powerpoint": ".ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": ".pptx",
  "application/zip": ".zip",
  "application/x-zip-compressed": ".zip",
  "text/plain": ".txt",
  "text/csv": ".csv",
  "application/json": ".json",
  "application/octet-stream": ".bin",
};

const MIME_BY_EXTENSION: Record<string, string> = Object.entries(EXTENSION_BY_MIME).reduce(
  (acc, [mime, ext]) => {
    if (!acc[ext]) acc[ext] = mime;
    return acc;
  },
  {} as Record<string, string>
);

const DOCUMENT_EXTENSIONS = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".zip",
  ".txt",
  ".csv",
  ".json",
]);

const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"]);

export async function ensureStorageDirs() {
  await Promise.all([
    fs.mkdir(path.join(STORAGE_ROOT, "uploads"), { recursive: true }),
    fs.mkdir(path.join(STORAGE_ROOT, "avatars"), { recursive: true }),
    fs.mkdir(path.join(STORAGE_ROOT, "wallpapers"), { recursive: true }),
  ]);
}

export function getStorageRoot() {
  return STORAGE_ROOT;
}

/** Reject anything that escapes the storage root. */
export function resolveStoragePath(relativePath: string) {
  const normalized = relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
  const absolute = path.resolve(STORAGE_ROOT, normalized);
  const rootWithSep = STORAGE_ROOT.endsWith(path.sep) ? STORAGE_ROOT : STORAGE_ROOT + path.sep;
  if (absolute !== STORAGE_ROOT && !absolute.startsWith(rootWithSep)) {
    throw new AppError("Path file tidak valid.", 400, "INVALID_PATH");
  }
  return absolute;
}

function sniff(buffer: Buffer, ext: string): boolean {
  if (buffer.length < 4) return false;
  const hex = buffer.subarray(0, 8).toString("hex").toLowerCase();

  if (ext === ".png") return hex.startsWith("89504e47");
  if (ext === ".jpg" || ext === ".jpeg") return hex.startsWith("ffd8ff");
  if (ext === ".gif") return hex.startsWith("47494638");
  if (ext === ".webp") return buffer.subarray(0, 4).toString() === "RIFF" && buffer.subarray(8, 12).toString() === "WEBP";
  if (ext === ".avif") return buffer.subarray(4, 8).toString() === "ftyp";
  if (ext === ".pdf") return buffer.subarray(0, 4).toString() === "%PDF";
  if ([".docx", ".xlsx", ".pptx", ".zip"].includes(ext)) return hex.startsWith("504b0304");
  if ([".doc", ".xls", ".ppt"].includes(ext)) return hex.startsWith("d0cf11e0");
  if ([".txt", ".csv", ".json"].includes(ext)) return true;
  return false;
}

export type SavedFile = {
  originalName: string;
  storedName: string;
  storagePath: string;
  mimeType: string;
  extension: string;
  size: number;
  absolutePath: string;
  isImage: boolean;
};

export async function saveUpload(
  file: File,
  options: {
    category: UploadCategory;
    allowed?: "image" | "document" | "any";
    maxBytes?: number;
  }
): Promise<SavedFile> {
  if (!file || typeof file === "string") {
    throw new AppError("File tidak ditemukan.", 400, "FILE_REQUIRED");
  }

  const maxBytes = options.maxBytes ?? MAX_UPLOAD_BYTES;
  if (file.size <= 0) throw new AppError("File kosong.", 400, "EMPTY_FILE");
  if (file.size > maxBytes) {
    throw new AppError(
      `Ukuran file melebihi batas ${Math.round(maxBytes / 1024 / 1024)} MB.`,
      413,
      "FILE_TOO_LARGE"
    );
  }

  const originalName = (file.name || "file").replace(/[\u0000-\u001f]/g, "").slice(0, 255);
  const rawExt = path.extname(originalName).toLowerCase();
  const declaredMime = (file.type || MIME_BY_EXTENSION[rawExt] || "application/octet-stream").toLowerCase();

  const allowedMimes =
    options.allowed === "image"
      ? ALLOWED_IMAGE_TYPES
      : options.allowed === "document"
        ? ALLOWED_DOCUMENT_TYPES
        : [...ALLOWED_IMAGE_TYPES, ...ALLOWED_DOCUMENT_TYPES];

  if (!allowedMimes.includes(declaredMime)) {
    throw new AppError("Tipe file tidak diizinkan.", 415, "MIME_NOT_ALLOWED");
  }

  const ext = rawExt || EXTENSION_BY_MIME[declaredMime] || "";
  const isImage = IMAGE_EXTENSIONS.has(ext);

  if (options.allowed === "image" && !isImage) {
    throw new AppError("Hanya file gambar yang diizinkan.", 415, "IMAGE_REQUIRED");
  }
  if (options.allowed === "document" && !DOCUMENT_EXTENSIONS.has(ext)) {
    throw new AppError("Hanya file dokumen yang diizinkan.", 415, "DOCUMENT_REQUIRED");
  }
  if (!isImage && !DOCUMENT_EXTENSIONS.has(ext)) {
    throw new AppError("Ekstensi file tidak diizinkan.", 415, "EXT_NOT_ALLOWED");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!sniff(buffer, ext)) {
    throw new AppError("Isi file tidak sesuai dengan tipe yang dinyatakan.", 415, "INVALID_FILE_CONTENT");
  }

  const now = new Date();
  const subDir =
    options.category === "uploads"
      ? path.join("uploads", String(now.getFullYear()), String(now.getMonth() + 1).padStart(2, "0"))
      : options.category;

  const storedName = `${Date.now()}-${randomUUID()}${ext}`;
  const relativePath = `${subDir.replace(/\\/g, "/")}/${storedName}`;
  const absolutePath = resolveStoragePath(relativePath);

  await fs.mkdir(path.dirname(absolutePath), { recursive: true });
  await fs.writeFile(absolutePath, buffer, { flag: "wx" });

  return {
    originalName,
    storedName,
    storagePath: relativePath,
    mimeType: declaredMime,
    extension: ext.replace(".", "").toUpperCase(),
    size: buffer.length,
    absolutePath,
    isImage,
  };
}

export async function deleteStoredFile(relativePath: string) {
  try {
    await fs.unlink(resolveStoragePath(relativePath));
  } catch {
    // File may already be gone; deleting metadata is still valid.
  }
}

export async function fileExists(relativePath: string) {
  try {
    await fs.access(resolveStoragePath(relativePath));
    return true;
  } catch {
    return false;
  }
}

export function isImageMime(mime: string) {
  return mime.startsWith("image/");
}

export function buildAttachmentUrl(id: string, inline = false) {
  return `/api/attachments/${id}${inline ? "?mode=inline" : ""}`;
}
