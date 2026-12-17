#!/usr/bin/env node
/**
 * TaskHub smoke test — exercises the real HTTP API of a running server.
 *
 * Usage:
 *   npm run test:smoke
 *   BASE_URL=http://localhost:3000 npm run test:smoke
 *
 * Requires the seed data (admin / Admin123!, budi / Taskhub123!).
 * The script creates one smoke-test task and soft-deletes it at the end.
 */

const BASE_URL = (process.env.BASE_URL || "http://localhost:3000").replace(/\/+$/, "");
const ADMIN = {
  identifier: process.env.SMOKE_ADMIN_IDENTIFIER || "admin",
  password: process.env.SMOKE_ADMIN_PASSWORD || "Admin123!",
};
const MEMBER = {
  identifier: process.env.SMOKE_USER_IDENTIFIER || "budi",
  password: process.env.SMOKE_USER_PASSWORD || "Taskhub123!",
};

let passed = 0;
let failed = 0;
const failures = [];

function log(ok, label, detail = "") {
  if (ok) {
    passed += 1;
    console.log(`  \x1b[32m✓\x1b[0m ${label}`);
  } else {
    failed += 1;
    failures.push(label);
    console.log(`  \x1b[31m✗\x1b[0m ${label}${detail ? ` — ${detail}` : ""}`);
  }
}

function section(title) {
  console.log(`\n\x1b[1m${title}\x1b[0m`);
}

function assert(condition, label, detail = "") {
  log(Boolean(condition), label, detail);
  return Boolean(condition);
}

class Client {
  constructor(name) {
    this.name = name;
    this.cookies = new Map();
  }

  cookieHeader() {
    return [...this.cookies.entries()].map(([key, value]) => `${key}=${value}`).join("; ");
  }

  absorbCookies(response) {
    const raw =
      typeof response.headers.getSetCookie === "function"
        ? response.headers.getSetCookie()
        : (response.headers.get("set-cookie") || "").split(/,(?=\s*[A-Za-z0-9_-]+=)/);
    for (const line of raw) {
      if (!line) continue;
      const [pair] = line.split(";");
      const eq = pair.indexOf("=");
      if (eq <= 0) continue;
      const key = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      if (!value || /max-age=0/i.test(line)) this.cookies.delete(key);
      else this.cookies.set(key, value);
    }
  }

  async request(method, path, body, options = {}) {
    const headers = { Accept: "application/json", Origin: BASE_URL, ...(options.headers || {}) };
    const jar = this.cookieHeader();
    if (jar) headers.Cookie = jar;

    const csrf = this.cookies.get("taskhub_csrf");
    if (csrf && method !== "GET" && method !== "HEAD") headers["x-csrf-token"] = csrf;

    let payload;
    if (body instanceof FormData) {
      payload = body;
    } else if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }

    const response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: payload,
      redirect: "manual",
    });
    this.absorbCookies(response);

    const contentType = response.headers.get("content-type") || "";
    let data = null;
    if (contentType.includes("application/json")) {
      data = await response.json().catch(() => null);
    } else if (options.raw) {
      data = await response.arrayBuffer();
    } else {
      data = await response.text().catch(() => "");
    }
    return { status: response.status, headers: response.headers, body: data };
  }

  get(path, options) {
    return this.request("GET", path, undefined, options);
  }
  post(path, body, options) {
    return this.request("POST", path, body ?? {}, options);
  }
  patch(path, body, options) {
    return this.request("PATCH", path, body ?? {}, options);
  }
  put(path, body, options) {
    return this.request("PUT", path, body ?? {}, options);
  }
  delete(path, body, options) {
    return this.request("DELETE", path, body, options);
  }

  async bootstrap() {
    // Any middleware-processed GET issues the CSRF cookie.
    const res = await this.get("/api/health");
    return res;
  }

  async login(credentials) {
    await this.bootstrap();
    return this.post("/api/auth/login", credentials);
  }
}

const okData = (res) => res.body && res.body.success === true;
const dataOf = (res) => (res.body && res.body.data !== undefined ? res.body.data : null);
const errCode = (res) => res.body?.error?.code;

// Minimal valid 1x1 PNG for attachment upload.
const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

async function main() {
  console.log(`\n\x1b[1mTaskHub smoke test\x1b[0m → ${BASE_URL}\n`);

  // ---------------------------------------------------------------- health
  section("Health");
  const anon = new Client("anon");
  const health = await anon.bootstrap();
  assert(health.status === 200 && okData(health), "GET /api/health returns 200");
  assert(dataOf(health)?.database === "connected", "Database reports connected");
  assert(Boolean(anon.cookies.get("taskhub_csrf")), "Middleware issues CSRF cookie");

  // ---------------------------------------------------------------- auth
  section("Authentication & sessions");
  const admin = new Client("admin");
  const loginRes = await admin.login(ADMIN);
  assert(loginRes.status === 200 && okData(loginRes), "Admin login succeeds", `${loginRes.status}`);
  assert(Boolean(admin.cookies.get("taskhub_session")), "Session cookie issued");
  const adminProfile = dataOf(loginRes)?.user;
  assert(Boolean(adminProfile?.id), "Login returns user identity");

  const sessionRes = await admin.get("/api/auth/session");
  assert(
    okData(sessionRes) && dataOf(sessionRes)?.user?.id === adminProfile?.id,
    "GET /api/auth/session returns current user"
  );

  const sessionsRes = await admin.get("/api/auth/sessions");
  const sessionItems = dataOf(sessionsRes)?.sessions ?? [];
  assert(okData(sessionsRes) && sessionItems.some((item) => item.current), "GET /api/auth/sessions lists current session");

  // CSRF rejection
  const noCsrf = await fetch(`${BASE_URL}/api/tasks`, {
    method: "POST",
    headers: {
      Cookie: `taskhub_csrf=invalid-token; ${admin.cookieHeader()}`,
      "Content-Type": "application/json",
      Origin: BASE_URL,
      "x-csrf-token": "invalid-token",
      Accept: "application/json",
    },
    body: JSON.stringify({ title: "should fail" }),
  });
  assert(noCsrf.status === 403, "Mutating API rejects invalid CSRF token", `got ${noCsrf.status}`);

  const badLogin = await anon.post("/api/auth/login", {
    identifier: "admin",
    password: "definitely-wrong-password",
  });
  assert(badLogin.status === 401 || badLogin.status === 400, "Wrong password is rejected", `got ${badLogin.status}`);

  // ---------------------------------------------------------------- dashboard
  section("Dashboard");
  const dashRes = await admin.get("/api/dashboard");
  const dash = dataOf(dashRes);
  assert(okData(dashRes), "GET /api/dashboard returns data");
  assert(dash && typeof dash.stats === "object", "Dashboard exposes stats");
  assert(Array.isArray(dash?.trend), "Dashboard exposes 14-day trend series");

  // ---------------------------------------------------------------- kpi
  section("Evaluasi KPI");
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const kpiRes = await admin.get(
    `/api/reports/user-performance?userId=${encodeURIComponent(adminProfile.id)}&month=${currentMonth}`
  );
  const kpi = dataOf(kpiRes);
  assert(okData(kpiRes) && kpi?.target?.id === adminProfile.id, "GET KPI report returns selected user");
  assert(typeof kpi?.summary?.assigned === "number", "KPI report exposes assigned count");
  assert(typeof kpi?.summary?.completionRate === "number", "KPI report exposes completion rate");
  assert(Array.isArray(kpi?.breakdown) && kpi.breakdown.length === 8, "KPI report has status breakdown");
  assert(Array.isArray(kpi?.tasks), "KPI report exposes task rows");
  const kpiAnon = await anon.get(
    `/api/reports/user-performance?userId=${encodeURIComponent(adminProfile.id)}&month=${currentMonth}`
  );
  assert(kpiAnon.status === 401 || kpiAnon.status === 403, "KPI API requires authentication", `got ${kpiAnon.status}`);

  // ---------------------------------------------------------------- tasks
  section("Tasks");
  const listRes = await admin.get("/api/tasks?page=1&pageSize=5");
  const list = dataOf(listRes);
  assert(okData(listRes) && Array.isArray(list?.items), "GET /api/tasks returns paginated list");
  assert(typeof list?.total === "number", "Task list includes total count");

  const stamp = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, "");
  const createRes = await admin.post("/api/tasks", {
    title: `[SMOKE ${stamp}] Verifikasi end-to-end`,
    description: "Task otomatis dari scripts/smoke-test.mjs — aman dihapus.",
    priority: "HIGH",
    tags: ["smoke-test", "qa"],
  });
  const task = dataOf(createRes);
  assert(createRes.status === 201 && okData(createRes), "POST /api/tasks creates a task", `${createRes.status} ${JSON.stringify(createRes.body).slice(0, 200)}`);
  assert(/^TASK-\d{4}-\d{6}$/.test(task?.transactionNumber || ""), "Task gets TASK-YYYY-NNNNNN number", task?.transactionNumber);
  const taskId = task?.id;

  if (!taskId) {
    console.log("\n\x1b[31mCannot continue without a task id.\x1b[0m");
    process.exit(1);
  }

  const detailRes = await admin.get(`/api/tasks/${taskId}`);
  assert(okData(detailRes) && dataOf(detailRes)?.id === taskId, "GET /api/tasks/:id returns detail");

  const updateRes = await admin.patch(`/api/tasks/${taskId}`, {
    description: "Deskripsi diperbarui oleh smoke test.",
    priority: "URGENT",
    tags: ["smoke-test", "verified"],
  });
  assert(okData(updateRes), "PATCH /api/tasks/:id updates task");

  const statusRes = await admin.post(`/api/tasks/${taskId}/status`, { status: "IN_PROGRESS", note: "mulai" });
  assert(okData(statusRes), "POST /api/tasks/:id/status changes status");

  // ---------------------------------------------------------------- messages
  section("Task chat");
  const msgRes = await admin.post(`/api/tasks/${taskId}/messages`, { body: "Halo dari smoke test 👋" });
  const message = dataOf(msgRes);
  assert(okData(msgRes) && Boolean(message?.id), "POST message creates a chat message", `${msgRes.status}`);
  const messageId = message?.id;

  if (messageId) {
    const editRes = await admin.patch(`/api/tasks/${taskId}/messages/${messageId}`, { body: "Halo dari smoke test (diedit)" });
    assert(okData(editRes) && dataOf(editRes)?.isEdited === true, "PATCH message edits body");

    const reactRes = await admin.post(`/api/tasks/${taskId}/messages/${messageId}/reactions`, { emoji: "👍" });
    assert(okData(reactRes), "POST message reaction toggles reaction");

    const pinRes = await admin.post(`/api/tasks/${taskId}/messages/${messageId}/pin`);
    assert(okData(pinRes) && Boolean(dataOf(pinRes)?.pinnedAt), "POST message pin pins message");

    const replyRes = await admin.post(`/api/tasks/${taskId}/messages`, {
      body: "Balasan untuk pesan pertama",
      replyToId: messageId,
    });
    const reply = dataOf(replyRes);
    assert(okData(replyRes) && reply?.replyTo?.id === messageId, "Message reply references parent message");

    const attachmentForm = new FormData();
    attachmentForm.append("files", new Blob([PNG_1X1], { type: "image/png" }), "smoke.png");
    const uploadRes = await admin.post(`/api/tasks/${taskId}/attachments`, attachmentForm);
    const attachment = dataOf(uploadRes)?.attachments?.[0];
    assert(okData(uploadRes) && Boolean(attachment?.id), "POST attachment uploads image", `${uploadRes.status}`);

    const oversizedForm = new FormData();
    oversizedForm.append(
      "files",
      new Blob([Buffer.alloc(2 * 1024 * 1024 + 1)], { type: "image/png" }),
      "too-large.png"
    );
    const oversizedRes = await admin.post(`/api/tasks/${taskId}/attachments`, oversizedForm);
    assert(
      oversizedRes.status === 413,
      "POST attachment rejects file larger than 2 MB",
      `got ${oversizedRes.status}`
    );

    if (attachment?.id) {
      const withAttachment = await admin.post(`/api/tasks/${taskId}/messages`, {
        body: "Dengan lampiran",
        attachmentIds: [attachment.id],
      });
      const attachedMessage = dataOf(withAttachment);
      assert(okData(withAttachment) && (attachedMessage?.attachments?.length ?? 0) === 1, "Message links uploaded attachment");

      const inlineRes = await admin.get(`/api/attachments/${attachment.id}?mode=inline`, { raw: true });
      assert(inlineRes.status === 200, "Attachment inline download returns 200", `got ${inlineRes.status}`);
      assert((inlineRes.headers.get("content-type") || "").startsWith("image/png"), "Attachment served with validated image MIME");
    }

    const readRes = await admin.post(`/api/tasks/${taskId}/read`, { lastMessageId: reply?.id ?? messageId });
    assert(okData(readRes), "POST read marks messages as read");

    const messagesRes = await admin.get(`/api/tasks/${taskId}/messages?limit=20`);
    const messages = dataOf(messagesRes)?.messages ?? [];
    assert(okData(messagesRes) && messages.length >= 3, "GET messages returns conversation history");
  }

  // ---------------------------------------------------------------- realtime
  section("Realtime (Socket.IO)");
  const socketCheck = await checkSocket(admin, taskId);
  socketCheck.forEach((item) => assert(item.ok, item.label, item.detail));

  // ---------------------------------------------------------------- second user
  section("Collaboration & permissions (second user)");
  const usersRes = await admin.get("/api/admin/users?q=budi&page=1&pageSize=5");
  const budiRecord = (dataOf(usersRes)?.items ?? []).find((item) => item.username === MEMBER.identifier);
  assert(okData(usersRes) && Boolean(budiRecord?.id), "Admin can look up demo user");

  if (budiRecord?.id) {
    const assignRes = await admin.post(`/api/tasks/${taskId}/assign`, {
      assigneeId: budiRecord.id,
      note: "ditugaskan oleh smoke test",
    });
    assert(okData(assignRes), "POST /api/tasks/:id/assign assigns task");

    const member = new Client("budi");
    const memberLogin = await member.login(MEMBER);
    assert(memberLogin.status === 200 && okData(memberLogin), "Second user login succeeds", `${memberLogin.status}`);

    const memberTasks = await member.get(`/api/tasks?scope=assigned&page=1&pageSize=50`);
    const found = (dataOf(memberTasks)?.items ?? []).some((item) => item.id === taskId);
    assert(found, "Assigned task appears in assignee's task list");

    const memberMessages = await member.get(`/api/tasks/${taskId}/messages?limit=20`);
    assert(okData(memberMessages), "Assignee can read task chat");

    const memberSend = await member.post(`/api/tasks/${taskId}/messages`, { body: "Siap, saya kerjakan." });
    assert(okData(memberSend), "Assignee can send a chat message");

    const forbidden = await member.get("/api/admin/users");
    assert(forbidden.status === 403, "Member is denied admin-only endpoint", `got ${forbidden.status}`);

    const forbiddenStatus = await member.post(`/api/admin/roles`, { name: "Hack", permissionKeys: [] });
    assert(forbiddenStatus.status === 403, "Member cannot create roles", `got ${forbiddenStatus.status}`);

    const logoutMember = await member.post("/api/auth/logout");
    assert(okData(logoutMember), "Second user can log out");
  }

  // ---------------------------------------------------------------- notifications
  section("Notifications");
  const notifRes = await admin.get("/api/notifications?page=1&pageSize=10");
  assert(okData(notifRes) && Array.isArray(dataOf(notifRes)?.items), "GET /api/notifications returns list");
  assert(typeof dataOf(notifRes)?.unread === "number", "Notifications include unread count");
  const markRes = await admin.post("/api/notifications/read", { all: true });
  assert(okData(markRes) && dataOf(markRes)?.unread === 0, "POST /api/notifications/read marks all read");
  const actRes = await admin.get("/api/activity?page=1&pageSize=10");
  assert(okData(actRes) && Array.isArray(dataOf(actRes)?.items), "GET /api/activity returns audit feed");

  // ---------------------------------------------------------------- chat theme
  section("Chat theme (personal)");
  const themeRes = await admin.put("/api/chat-themes", {
    taskId: null,
    name: "Smoke Theme",
    config: {
      bubbleSelfColor: "#0ea5e9",
      bubbleOtherColor: "#ffffff",
      selfTextColor: "#ffffff",
      otherTextColor: "#0f172a",
      backgroundColor: "#e0f2fe",
      wallpaperUrl: null,
      wallpaperOpacity: 80,
      borderRadius: 18,
      fontSize: 14,
      bubbleStyle: "rounded",
      fontFamily: "system",
      density: "comfortable",
    },
  });
  assert(okData(themeRes), "PUT /api/chat-themes saves personal theme", `${themeRes.status}`);
  const themeGet = await admin.get("/api/chat-themes");
  assert(okData(themeGet), "GET /api/chat-themes returns theme");
  const resetTheme = await admin.delete("/api/chat-themes");
  assert(okData(resetTheme), "DELETE /api/chat-themes resets theme");

  // ---------------------------------------------------------------- admin
  section("Admin APIs");
  const rolesRes = await admin.get("/api/admin/roles");
  assert(okData(rolesRes) && Array.isArray(dataOf(rolesRes)), "GET /api/admin/roles");
  const permsRes = await admin.get("/api/admin/permissions");
  assert(okData(permsRes) && (dataOf(permsRes)?.length ?? 0) >= 18, "GET /api/admin/permissions");
  const optionsRes = await admin.get("/api/admin/options");
  assert(okData(optionsRes) && Array.isArray(dataOf(optionsRes)?.roles), "GET /api/admin/options");
  const deptsRes = await admin.get("/api/admin/departments");
  assert(okData(deptsRes) && Array.isArray(dataOf(deptsRes)?.departments), "GET /api/admin/departments");
  const positionsRes = await admin.get("/api/admin/positions");
  assert(okData(positionsRes) && Array.isArray(dataOf(positionsRes)), "GET /api/admin/positions");
  const categoriesRes = await admin.get("/api/admin/categories");
  assert(okData(categoriesRes) && Array.isArray(dataOf(categoriesRes)), "GET /api/admin/categories");
  const webhooksRes = await admin.get("/api/admin/webhooks");
  assert(okData(webhooksRes) && Array.isArray(dataOf(webhooksRes)?.configs), "GET /api/admin/webhooks");

  const roleCreate = await admin.post("/api/admin/roles", {
    name: `Smoke Role ${stamp}`,
    description: "sementara",
    permissionKeys: ["task.view"],
  });
  const role = dataOf(roleCreate);
  assert(okData(roleCreate) && Boolean(role?.id), "POST /api/admin/roles creates role", `${roleCreate.status}`);
  if (role?.id) {
    const roleDelete = await admin.delete(`/api/admin/roles/${role.id}`);
    assert(okData(roleDelete), "DELETE /api/admin/roles/:id deletes custom role");
  }

  // ---------------------------------------------------------------- cleanup
  section("Cleanup");
  const deleteRes = await admin.delete(`/api/tasks/${taskId}`);
  assert(okData(deleteRes), "DELETE /api/tasks/:id soft-deletes smoke task");

  const logoutRes = await admin.post("/api/auth/logout");
  assert(okData(logoutRes), "Admin logout succeeds");
  const afterLogout = await admin.get("/api/auth/session");
  const afterUser = dataOf(afterLogout)?.user;
  assert(
    (afterLogout.status === 200 && !afterUser) || afterLogout.status === 401,
    "Session is cleared after logout",
    `got ${afterLogout.status}`
  );

  // ---------------------------------------------------------------- summary
  console.log(`\n\x1b[1mResult:\x1b[0m \x1b[32m${passed} passed\x1b[0m, ${failed > 0 ? `\x1b[31m${failed} failed\x1b[0m` : "0 failed"}`);
  if (failed > 0) {
    console.log("Failed checks:");
    for (const label of failures) console.log(`  - ${label}`);
    process.exit(1);
  }
}

/** Connects a Socket.IO client with the admin cookies and verifies handshake + task room join. */
async function checkSocket(client, taskId) {
  const results = [];
  try {
    const { io } = await import("socket.io-client");
    const socket = io(BASE_URL, {
      path: "/socket.io",
      transports: ["websocket"],
      extraHeaders: { Cookie: client.cookieHeader(), Origin: BASE_URL },
      reconnection: false,
      timeout: 8000,
    });

    const connected = await new Promise((resolve) => {
      const timer = setTimeout(() => resolve(false), 8000);
      socket.on("connect", () => {
        clearTimeout(timer);
        resolve(true);
      });
      socket.on("connect_error", () => {
        clearTimeout(timer);
        resolve(false);
      });
    });
    results.push({ ok: connected, label: "Socket.IO client authenticates via session cookie" });

    if (connected) {
      const ack = await new Promise((resolve) => {
        const timer = setTimeout(() => resolve({ ok: false, error: "timeout" }), 5000);
        socket.emit("task:join", { taskId }, (response) => {
          clearTimeout(timer);
          resolve(response || { ok: false });
        });
      });
      results.push({
        ok: Boolean(ack?.ok) && Array.isArray(ack?.presence),
        label: "Socket joins authorized task room with presence ack",
        detail: ack?.error,
      });

      const forbiddenAck = await new Promise((resolve) => {
        const timer = setTimeout(() => resolve({ ok: false, error: "timeout" }), 5000);
        socket.emit("task:join", { taskId: "nonexistent-task-id" }, (response) => {
          clearTimeout(timer);
          resolve(response || { ok: false });
        });
      });
      results.push({
        ok: forbiddenAck?.ok === false,
        label: "Socket rejects joining an inaccessible task room",
      });
    }
    socket.disconnect();
  } catch (error) {
    results.push({ ok: false, label: "Socket.IO client check", detail: String(error?.message || error) });
  }
  return results;
}

main().catch((error) => {
  console.error("\n\x1b[31mSmoke test crashed:\x1b[0m", error);
  console.error("Pastikan server berjalan (npm run dev / npm run start) dan database aktif.");
  process.exit(1);
});
