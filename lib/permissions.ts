export const PERMISSIONS = {
  DASHBOARD_VIEW: "dashboard.view",
  TASK_CREATE: "task.create",
  TASK_READ: "task.read",
  TASK_READ_ALL: "task.read.all",
  TASK_UPDATE: "task.update",
  TASK_DELETE: "task.delete",
  TASK_ASSIGN: "task.assign",
  TASK_COMPLETE: "task.complete",
  TASK_REOPEN: "task.reopen",
  CHAT_SEND: "chat.send",
  CHAT_DELETE: "chat.delete",
  ATTACHMENT_UPLOAD: "attachment.upload",
  ATTACHMENT_DOWNLOAD: "attachment.download",
  USER_MANAGE: "user.manage",
  ROLE_MANAGE: "role.manage",
  DEPARTMENT_MANAGE: "department.manage",
  WEBHOOK_MANAGE: "webhook.manage",
  ACTIVITY_VIEW_ALL: "activity.view.all",
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const PERMISSION_CATALOG: Array<{
  key: PermissionKey;
  name: string;
  group: string;
  description: string;
}> = [
  { key: "dashboard.view", name: "Lihat dashboard", group: "Dashboard", description: "Mengakses dashboard dan statistik" },
  { key: "task.create", name: "Buat task", group: "Task", description: "Membuat transaksi pekerjaan baru" },
  { key: "task.read", name: "Lihat task", group: "Task", description: "Melihat task yang terkait dengan pengguna" },
  { key: "task.read.all", name: "Lihat semua task", group: "Task", description: "Melihat seluruh task lintas departemen" },
  { key: "task.update", name: "Ubah task", group: "Task", description: "Mengubah detail task" },
  { key: "task.delete", name: "Hapus task", group: "Task", description: "Menghapus (soft delete) task" },
  { key: "task.assign", name: "Assign task", group: "Task", description: "Menugaskan atau mengganti assignee" },
  { key: "task.complete", name: "Selesaikan task", group: "Task", description: "Menandai task selesai" },
  { key: "task.reopen", name: "Buka ulang task", group: "Task", description: "Membuka kembali task yang selesai" },
  { key: "chat.send", name: "Kirim pesan", group: "Chat", description: "Mengirim pesan di ruang chat task" },
  { key: "chat.delete", name: "Hapus pesan", group: "Chat", description: "Menghapus pesan orang lain" },
  { key: "attachment.upload", name: "Upload attachment", group: "Attachment", description: "Mengunggah gambar dan dokumen" },
  { key: "attachment.download", name: "Download attachment", group: "Attachment", description: "Mengunduh attachment task" },
  { key: "user.manage", name: "Kelola user", group: "Administrasi", description: "Membuat dan mengelola pengguna" },
  { key: "role.manage", name: "Kelola role", group: "Administrasi", description: "Mengelola role dan permission" },
  { key: "department.manage", name: "Kelola departemen", group: "Administrasi", description: "Mengelola departemen, jabatan, kategori" },
  { key: "webhook.manage", name: "Kelola webhook", group: "Administrasi", description: "Mengelola konfigurasi webhook" },
  { key: "activity.view.all", name: "Lihat semua aktivitas", group: "Aktivitas", description: "Melihat activity history seluruh task" },
];

export const PERMISSION_KEYS = PERMISSION_CATALOG.map((p) => p.key);

export function hasPermission(userPermissions: string[], permission: string) {
  return userPermissions.includes(permission);
}

export function hasAnyPermission(userPermissions: string[], permissions: string[]) {
  return permissions.some((p) => userPermissions.includes(p));
}
