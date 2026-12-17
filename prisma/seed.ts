import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const PERMISSIONS = [
  ["dashboard.view", "Lihat dashboard", "Dashboard"],
  ["task.create", "Buat task", "Task"],
  ["task.read", "Lihat task", "Task"],
  ["task.read.all", "Lihat semua task", "Task"],
  ["task.update", "Ubah task", "Task"],
  ["task.delete", "Hapus task", "Task"],
  ["task.assign", "Assign task", "Task"],
  ["task.complete", "Selesaikan task", "Task"],
  ["task.reopen", "Buka ulang task", "Task"],
  ["chat.send", "Kirim pesan", "Chat"],
  ["chat.delete", "Hapus pesan", "Chat"],
  ["attachment.upload", "Upload attachment", "Attachment"],
  ["attachment.download", "Download attachment", "Attachment"],
  ["user.manage", "Kelola user", "Administrasi"],
  ["role.manage", "Kelola role", "Administrasi"],
  ["department.manage", "Kelola departemen", "Administrasi"],
  ["webhook.manage", "Kelola webhook", "Administrasi"],
  ["activity.view.all", "Lihat semua aktivitas", "Aktivitas"],
] as const;

const STAFF_PERMISSIONS = [
  "dashboard.view",
  "task.create",
  "task.read",
  "task.update",
  "task.complete",
  "task.reopen",
  "chat.send",
  "attachment.upload",
  "attachment.download",
];

const SUPERVISOR_PERMISSIONS = [
  ...STAFF_PERMISSIONS,
  "task.assign",
  "task.delete",
  "chat.delete",
  "activity.view.all",
];

const MANAGER_PERMISSIONS = [
  ...SUPERVISOR_PERMISSIONS,
  "task.read.all",
  "user.manage",
];

const ADMIN_PERMISSIONS = [
  ...MANAGER_PERMISSIONS,
  "role.manage",
  "department.manage",
  "webhook.manage",
];

const ROLES = [
  { name: "Super Administrator", slug: "super-administrator", description: "Akses penuh terhadap seluruh sistem", isSystem: true, permissions: PERMISSIONS.map((p) => p[0]) },
  { name: "Administrator", slug: "administrator", description: "Administrator operasional", isSystem: true, permissions: ADMIN_PERMISSIONS },
  { name: "Manager", slug: "manager", description: "Manajer departemen dan lintas tim", isSystem: true, permissions: MANAGER_PERMISSIONS },
  { name: "Supervisor", slug: "supervisor", description: "Supervisor tim operasional", isSystem: true, permissions: SUPERVISOR_PERMISSIONS },
  { name: "Programmer", slug: "programmer", description: "Software engineer", isSystem: false, permissions: STAFF_PERMISSIONS },
  { name: "IT Support", slug: "it-support", description: "Technical support", isSystem: false, permissions: STAFF_PERMISSIONS },
  { name: "Accounting", slug: "accounting", description: "Accounting staff", isSystem: false, permissions: STAFF_PERMISSIONS },
  { name: "Finance", slug: "finance", description: "Finance staff", isSystem: false, permissions: STAFF_PERMISSIONS },
  { name: "HRD", slug: "hrd", description: "Human resources", isSystem: false, permissions: STAFF_PERMISSIONS },
  { name: "Marketing", slug: "marketing", description: "Marketing team", isSystem: false, permissions: STAFF_PERMISSIONS },
  { name: "Staff", slug: "staff", description: "Staff umum", isSystem: true, permissions: STAFF_PERMISSIONS },
];

const DEPARTMENTS = [
  { name: "Information Technology", code: "IT", description: "Software, infrastructure, dan support" },
  { name: "Finance & Accounting", code: "FIN", description: "Keuangan dan akuntansi" },
  { name: "Human Resources", code: "HRD", description: "Sumber daya manusia" },
  { name: "Marketing", code: "MKT", description: "Pemasaran dan komunikasi" },
  { name: "Operations", code: "OPS", description: "Operasional perusahaan" },
  { name: "Management", code: "MGT", description: "Manajemen dan direksi" },
];

const POSITIONS: Record<string, Array<{ name: string; level: number }>> = {
  IT: [
    { name: "IT Manager", level: 4 },
    { name: "Senior Programmer", level: 3 },
    { name: "Programmer", level: 2 },
    { name: "IT Support", level: 2 },
  ],
  FIN: [
    { name: "Finance Manager", level: 4 },
    { name: "Accounting Staff", level: 2 },
    { name: "Finance Staff", level: 2 },
  ],
  HRD: [
    { name: "HR Manager", level: 4 },
    { name: "HR Staff", level: 2 },
  ],
  MKT: [
    { name: "Marketing Manager", level: 4 },
    { name: "Marketing Specialist", level: 2 },
  ],
  OPS: [
    { name: "Operations Manager", level: 4 },
    { name: "Operations Staff", level: 2 },
  ],
  MGT: [{ name: "Director", level: 5 }],
};

const CATEGORIES = [
  { name: "Programming", slug: "programming", color: "#6366f1" },
  { name: "Bug Fixing", slug: "bug-fixing", color: "#ef4444" },
  { name: "IT Support", slug: "it-support", color: "#0ea5e9" },
  { name: "Hardware", slug: "hardware", color: "#f59e0b" },
  { name: "Network", slug: "network", color: "#14b8a6" },
  { name: "Accounting", slug: "accounting", color: "#8b5cf6" },
  { name: "Finance", slug: "finance", color: "#10b981" },
  { name: "HR", slug: "hr", color: "#ec4899" },
  { name: "Maintenance", slug: "maintenance", color: "#64748b" },
  { name: "Other", slug: "other", color: "#94a3b8" },
];

const TAGS = [
  { name: "urgent", color: "#ef4444" },
  { name: "backend", color: "#6366f1" },
  { name: "frontend", color: "#0ea5e9" },
  { name: "database", color: "#8b5cf6" },
  { name: "deployment", color: "#f59e0b" },
  { name: "maintenance", color: "#64748b" },
  { name: "payroll", color: "#10b981" },
  { name: "network", color: "#14b8a6" },
];

async function main() {
  console.log("Seeding TaskHub…");

  // Permissions
  for (const [key, name, group] of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { key },
      create: { key, name, group, description: `Izin ${name.toLowerCase()}` },
      update: { name, group },
    });
  }
  const allPermissions = await prisma.permission.findMany();
  const permissionByKey = new Map(allPermissions.map((p) => [p.key, p.id]));

  // Roles
  for (const role of ROLES) {
    const record = await prisma.role.upsert({
      where: { slug: role.slug },
      create: {
        name: role.name,
        slug: role.slug,
        description: role.description,
        isSystem: role.isSystem,
      },
      update: { name: role.name, description: role.description, isSystem: role.isSystem },
    });

    await prisma.rolePermission.deleteMany({ where: { roleId: record.id } });
    const keys = [...new Set(role.permissions)];
    await prisma.rolePermission.createMany({
      data: keys
        .map((key) => permissionByKey.get(key))
        .filter((id): id is string => Boolean(id))
        .map((permissionId) => ({ roleId: record.id, permissionId })),
      skipDuplicates: true,
    });
  }

  // Departments
  const departmentByCode = new Map<string, string>();
  for (const dept of DEPARTMENTS) {
    const record = await prisma.department.upsert({
      where: { code: dept.code },
      create: { name: dept.name, code: dept.code, description: dept.description },
      update: { name: dept.name, description: dept.description },
    });
    departmentByCode.set(dept.code, record.id);
  }

  // Positions
  for (const [code, positions] of Object.entries(POSITIONS)) {
    const departmentId = departmentByCode.get(code);
    for (const position of positions) {
      const existing = await prisma.position.findFirst({
        where: { name: position.name, departmentId },
      });
      if (!existing) {
        await prisma.position.create({
          data: { name: position.name, level: position.level, departmentId },
        });
      }
    }
  }

  // Categories
  for (const category of CATEGORIES) {
    await prisma.taskCategory.upsert({
      where: { slug: category.slug },
      create: category,
      update: { name: category.name, color: category.color },
    });
  }

  // Tags
  for (const tag of TAGS) {
    await prisma.taskTag.upsert({
      where: { name: tag.name },
      create: tag,
      update: { color: tag.color },
    });
  }

  const superRole = await prisma.role.findUniqueOrThrow({ where: { slug: "super-administrator" } });
  const managerRole = await prisma.role.findUniqueOrThrow({ where: { slug: "manager" } });
  const programmerRole = await prisma.role.findUniqueOrThrow({ where: { slug: "programmer" } });
  const supportRole = await prisma.role.findUniqueOrThrow({ where: { slug: "it-support" } });
  const financeRole = await prisma.role.findUniqueOrThrow({ where: { slug: "finance" } });
  const staffRole = await prisma.role.findUniqueOrThrow({ where: { slug: "staff" } });

  const itDept = departmentByCode.get("IT")!;
  const finDept = departmentByCode.get("FIN")!;
  const mktDept = departmentByCode.get("MKT")!;
  const mgtDept = departmentByCode.get("MGT")!;

  const password = await bcrypt.hash("Admin123!", 12);
  const demoPassword = await bcrypt.hash("Taskhub123!", 12);

  const users = [
    { name: "Fajar Nugroho", username: "admin", email: "admin@taskhub.local", roleId: superRole.id, departmentId: itDept, jobTitle: "Super Administrator", passwordHash: password },
    { name: "Rina Pratiwi", username: "manager", email: "manager@taskhub.local", roleId: managerRole.id, departmentId: itDept, jobTitle: "IT Manager", passwordHash: demoPassword },
    { name: "Budi Santoso", username: "budi", email: "budi@taskhub.local", roleId: programmerRole.id, departmentId: itDept, jobTitle: "Senior Programmer", passwordHash: demoPassword },
    { name: "Ferry Wijaya", username: "ferry", email: "ferry@taskhub.local", roleId: managerRole.id, departmentId: mgtDept, jobTitle: "Director", passwordHash: demoPassword },
    { name: "Siti Aminah", username: "siti", email: "siti@taskhub.local", roleId: supportRole.id, departmentId: itDept, jobTitle: "IT Support", passwordHash: demoPassword },
    { name: "Dewi Lestari", username: "dewi", email: "dewi@taskhub.local", roleId: financeRole.id, departmentId: finDept, jobTitle: "Finance Staff", passwordHash: demoPassword },
    { name: "Agus Setiawan", username: "agus", email: "agus@taskhub.local", roleId: staffRole.id, departmentId: mktDept, jobTitle: "Marketing Specialist", passwordHash: demoPassword },
  ];

  const userByUsername = new Map<string, string>();
  for (const user of users) {
    const record = await prisma.user.upsert({
      where: { username: user.username },
      create: {
        name: user.name,
        username: user.username,
        email: user.email,
        passwordHash: user.passwordHash,
        roleId: user.roleId,
        departmentId: user.departmentId,
        jobTitle: user.jobTitle,
        status: "ACTIVE",
      },
      update: {
        name: user.name,
        email: user.email,
        roleId: user.roleId,
        departmentId: user.departmentId,
        jobTitle: user.jobTitle,
      },
    });
    userByUsername.set(user.username, record.id);
  }

  const itSupport = await prisma.taskCategory.findUniqueOrThrow({ where: { slug: "it-support" } });
  const programming = await prisma.taskCategory.findUniqueOrThrow({ where: { slug: "programming" } });
  const bugFixing = await prisma.taskCategory.findUniqueOrThrow({ where: { slug: "bug-fixing" } });
  const accounting = await prisma.taskCategory.findUniqueOrThrow({ where: { slug: "accounting" } });

  // Demo tasks (idempotent through transaction numbers)
  const demo = [
    {
      transactionNumber: "TASK-2026-000001",
      title: "Perbaikan Modul Payroll",
      description:
        "Modul payroll gagal menghitung potongan BPJS untuk karyawan kontrak. Mohon diperiksa query perhitungan dan validasi komponen gaji.\n\nLangkah reproduksi:\n1. Buka menu Payroll\n2. Pilih periode Desember\n3. Generate slip untuk karyawan kontrak\n4. Potongan BPJS bernilai 0",
      categoryId: bugFixing.id,
      departmentId: itDept,
      reporterId: userByUsername.get("ferry")!,
      assigneeId: userByUsername.get("budi")!,
      priority: "HIGH" as const,
      status: "IN_PROGRESS" as const,
      deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      tags: ["payroll", "backend", "urgent"],
      collaboratorIds: [userByUsername.get("siti")!],
      messages: [
        { sender: "ferry", body: "Budi, tolong prioritaskan ini ya. Payroll harus selesai sebelum tanggal 25." },
        { sender: "budi", body: "Siap Pak Ferry. Saya sudah menemukan penyebabnya di query komponen BPJS. Sedang saya perbaiki." },
        { sender: "ferry", body: "Baik, kalau butuh data karyawan kontrak silakan hubungi Dewi." },
        { sender: "budi", body: "Sudah saya push perbaikannya. Saat ini sedang testing generate slip untuk 20 karyawan." },
      ],
    },
    {
      transactionNumber: "TASK-2026-000002",
      title: "Instalasi Jaringan Lantai 3",
      description: "Pemasangan access point baru dan penataan kabel untuk ruang meeting lantai 3.",
      categoryId: itSupport.id,
      departmentId: itDept,
      reporterId: userByUsername.get("manager")!,
      assigneeId: userByUsername.get("siti")!,
      priority: "NORMAL" as const,
      status: "ON_REVIEW" as const,
      deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      tags: ["network", "maintenance"],
      collaboratorIds: [],
      messages: [
        { sender: "manager", body: "Siti, access point baru sudah arrived. Mohon dijadwalkan pemasangan minggu ini." },
        { sender: "siti", body: "Baik Bu Rina. Sudah terpasang 3 unit, tinggal konfigurasi VLAN." },
      ],
    },
    {
      transactionNumber: "TASK-2026-000003",
      title: "Rekonsiliasi Bank Desember",
      description: "Mencocokkan mutasi rekening koran dengan jurnal penerimaan dan pengeluaran kas.",
      categoryId: accounting.id,
      departmentId: finDept,
      reporterId: userByUsername.get("manager")!,
      assigneeId: userByUsername.get("dewi")!,
      priority: "HIGH" as const,
      status: "PENDING" as const,
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      tags: ["maintenance"],
      collaboratorIds: [],
      messages: [
        { sender: "dewi", body: "Ada selisih Rp 2.450.000 pada mutasi tanggal 12. Saya sedang menelusuri." },
      ],
    },
    {
      transactionNumber: "TASK-2026-000004",
      title: "Redesign Landing Page Company Profile",
      description: "Update tampilan landing page dengan brand guideline terbaru, fokus pada mobile experience dan kecepatan.",
      categoryId: programming.id,
      departmentId: mktDept,
      reporterId: userByUsername.get("agus")!,
      assigneeId: userByUsername.get("budi")!,
      priority: "NORMAL" as const,
      status: "COMPLETED" as const,
      deadline: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      completedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      tags: ["frontend"],
      collaboratorIds: [],
      messages: [],
    },
    {
      transactionNumber: "TASK-2026-000005",
      title: "Setup Backup Otomatis Database",
      description: "Konfigurasi backup harian database produksi ke storage terpisah dengan retensi 30 hari.",
      categoryId: itSupport.id,
      departmentId: itDept,
      reporterId: userByUsername.get("manager")!,
      assigneeId: userByUsername.get("admin")!,
      priority: "URGENT" as const,
      status: "OPEN" as const,
      deadline: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      tags: ["deployment", "database"],
      collaboratorIds: [],
      messages: [],
    },
  ];

  for (const item of demo) {
    const existing = await prisma.taskHeader.findUnique({
      where: { transactionNumber: item.transactionNumber },
    });
    if (existing) continue;

    const task = await prisma.taskHeader.create({
      data: {
        transactionNumber: item.transactionNumber,
        title: item.title,
        description: item.description,
        categoryId: item.categoryId,
        departmentId: item.departmentId,
        reporterId: item.reporterId,
        assigneeId: item.assigneeId,
        priority: item.priority,
        status: item.status,
        deadline: item.deadline,
        completedAt: item.completedAt ?? null,
        assignees: {
          create: { userId: item.assigneeId, assignedById: item.reporterId },
        },
        collaborators: {
          create: item.collaboratorIds.map((userId) => ({
            userId,
            addedById: item.reporterId,
          })),
        },
        tagRelations: {
          create: await Promise.all(
            item.tags.map(async (name) => {
              const tag = await prisma.taskTag.findUniqueOrThrow({ where: { name } });
              return { tagId: tag.id };
            })
          ),
        },
      },
    });

    await prisma.taskActivityLog.create({
      data: {
        taskId: task.id,
        actorId: item.reporterId,
        action: "task.created",
        newValue: task.title,
      },
    });
    await prisma.taskActivityLog.create({
      data: {
        taskId: task.id,
        actorId: item.reporterId,
        action: "task.assigned",
        field: "assignee",
        newValue: item.assigneeId,
      },
    });

    for (const message of item.messages) {
      const senderId = userByUsername.get(message.sender)!;
      await prisma.taskMessage.create({
        data: {
          taskId: task.id,
          senderId,
          type: "TEXT",
          body: message.body,
        },
      });
      await prisma.taskActivityLog.create({
        data: {
          taskId: task.id,
          actorId: senderId,
          action: "message.created",
          newValue: message.body.slice(0, 200),
        },
      });
    }

    if (item.status === "COMPLETED") {
      await prisma.taskActivityLog.create({
        data: {
          taskId: task.id,
          actorId: item.assigneeId,
          action: "task.completed",
          field: "status",
          oldValue: "ON_REVIEW",
          newValue: "COMPLETED",
        },
      });
    }
  }

  // Sequence rows for the seeded transaction numbers
  await prisma.$executeRawUnsafe(`
    INSERT INTO task_sequences (\`year\`, last_number, updated_at)
    VALUES (2026, 5, NOW())
    ON DUPLICATE KEY UPDATE last_number = GREATEST(last_number, 5), updated_at = NOW()
  `);

  console.log("Seed complete.");
  console.log("Super admin: admin / Admin123!");
  console.log("Demo users: manager, budi, ferry, siti, dewi, agus / Taskhub123!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
