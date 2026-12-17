-- TaskHub minimal seed (MariaDB/MySQL)
-- Jalankan SETELAH import: deploy/taskhub_schema.sql
-- Membuat: permissions, role Super Administrator, departemen IT, 1 user admin, kategori default.
-- Login awal: admin / Admin123!  (WAJIB ganti password setelah login)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS=0;

-- Permissions
INSERT INTO permissions (id, `key`, name, `group`, description) VALUES
('perm_dashboard_view','dashboard.view','Lihat dashboard','Dashboard','Izin lihat dashboard'),
('perm_task_create','task.create','Buat task','Task','Izin buat task'),
('perm_task_read','task.read','Lihat task','Task','Izin lihat task'),
('perm_task_read_all','task.read.all','Lihat semua task','Task','Izin lihat semua task'),
('perm_task_update','task.update','Ubah task','Task','Izin ubah task'),
('perm_task_delete','task.delete','Hapus task','Task','Izin hapus task'),
('perm_task_assign','task.assign','Assign task','Task','Izin assign task'),
('perm_task_complete','task.complete','Selesaikan task','Task','Izin selesaikan task'),
('perm_task_reopen','task.reopen','Buka ulang task','Task','Izin buka ulang task'),
('perm_chat_send','chat.send','Kirim pesan','Chat','Izin kirim pesan'),
('perm_chat_delete','chat.delete','Hapus pesan','Chat','Izin hapus pesan'),
('perm_attachment_upload','attachment.upload','Upload attachment','Attachment','Izin upload attachment'),
('perm_attachment_download','attachment.download','Download attachment','Attachment','Izin download attachment'),
('perm_user_manage','user.manage','Kelola user','Administrasi','Izin kelola user'),
('perm_role_manage','role.manage','Kelola role','Administrasi','Izin kelola role'),
('perm_department_manage','department.manage','Kelola departemen','Administrasi','Izin kelola departemen'),
('perm_webhook_manage','webhook.manage','Kelola webhook','Administrasi','Izin kelola webhook'),
('perm_activity_view_all','activity.view.all','Lihat semua aktivitas','Aktivitas','Izin lihat semua aktivitas')
ON DUPLICATE KEY UPDATE name=VALUES(name), `group`=VALUES(`group`), description=VALUES(description);

-- Role: Super Administrator (full access)
INSERT INTO roles (id, name, slug, description, is_system, created_at, updated_at) VALUES
('role_super_admin','Super Administrator','super-administrator','Akses penuh ke seluruh sistem',1,NOW(3),NOW(3))
ON DUPLICATE KEY UPDATE name=VALUES(name), description=VALUES(description), is_system=VALUES(is_system), updated_at=NOW(3);

-- Grant all permissions to Super Administrator
INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES
('role_super_admin','perm_dashboard_view'),
('role_super_admin','perm_task_create'),
('role_super_admin','perm_task_read'),
('role_super_admin','perm_task_read_all'),
('role_super_admin','perm_task_update'),
('role_super_admin','perm_task_delete'),
('role_super_admin','perm_task_assign'),
('role_super_admin','perm_task_complete'),
('role_super_admin','perm_task_reopen'),
('role_super_admin','perm_chat_send'),
('role_super_admin','perm_chat_delete'),
('role_super_admin','perm_attachment_upload'),
('role_super_admin','perm_attachment_download'),
('role_super_admin','perm_user_manage'),
('role_super_admin','perm_role_manage'),
('role_super_admin','perm_department_manage'),
('role_super_admin','perm_webhook_manage'),
('role_super_admin','perm_activity_view_all');

-- Department
INSERT INTO departments (id, name, code, description, is_active, created_at, updated_at) VALUES
('dept_it','IT & Development','IT','Pengembangan aplikasi, infrastruktur, dan dukungan teknis',1,NOW(3),NOW(3))
ON DUPLICATE KEY UPDATE name=VALUES(name), description=VALUES(description), updated_at=NOW(3);

-- Position
INSERT INTO positions (id, name, level, description, department_id, created_at, updated_at) VALUES
('pos_director','Director',5,'Direktur / pimpinan', 'dept_it', NOW(3), NOW(3))
ON DUPLICATE KEY UPDATE name=VALUES(name), level=VALUES(level), updated_at=NOW(3);

-- Admin user (password: Admin123!)
INSERT INTO users (id, name, username, email, password_hash, avatar_path, phone, job_title, bio, status, role_id, department_id, position_id, last_login_at, created_at, updated_at, deleted_at, must_change_password)
VALUES ('user_admin','Administrator','admin','admin@taskhub.local','$2b$12$1lP1ls2Sfxlf7SOhZrYsJuiOP6GE81FZM3YuO304xKKPLcF7KJljm',NULL,NULL,'Super Administrator',NULL,'ACTIVE','role_super_admin','dept_it','pos_director',NULL,NOW(3),NOW(3),NULL,1)
ON DUPLICATE KEY UPDATE name=VALUES(name), email=VALUES(email), role_id=VALUES(role_id), status=VALUES(status), updated_at=NOW(3);

-- Default task categories
INSERT INTO task_categories (id, name, slug, description, color, is_active, department_id, created_at, updated_at) VALUES
('cat_general','General','general','Permintaan umum / tidak spesifik','#64748b',1,NULL,NOW(3),NOW(3)),
('cat_bug','Bug Fix','bug-fix','Perbaikan bug / error','#ef4444',1,NULL,NOW(3),NOW(3)),
('cat_feature','Feature Request','feature-request','Permintaan fitur baru','#6366f1',1,NULL,NOW(3),NOW(3)),
('cat_support','Support','support','Dukungan operasional / helpdesk','#0ea5e9',1,NULL,NOW(3),NOW(3)),
('cat_maintenance','Maintenance','maintenance','Pemeliharaan rutin','#f59e0b',1,NULL,NOW(3),NOW(3))
ON DUPLICATE KEY UPDATE name=VALUES(name), color=VALUES(color), updated_at=NOW(3);

SET FOREIGN_KEY_CHECKS=1;

-- Selesai. Login: admin / Admin123!
