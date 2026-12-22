export type UserLite = {
  id: string;
  name: string;
  username?: string;
  email?: string;
  avatarPath: string | null;
  jobTitle?: string | null;
};

export type TaskCategoryLite = { id: string; name: string; color: string };
export type TaskDepartmentLite = { id: string; name: string; code?: string };
export type TaskTagLite = { id: string; name: string; color: string };

export type TaskLastMessage = {
  body: string | null;
  type: "TEXT" | "IMAGE" | "FILE" | "SYSTEM";
  createdAt: string;
  sender: { id: string; name: string } | null;
  hasAttachment: boolean;
};

export type ApiTask = {
  id: string;
  transactionNumber: string;
  title: string;
  description: string | null;
  priority: "LOW" | "NORMAL" | "HIGH" | "URGENT";
  status:
    | "OPEN"
    | "ASSIGNED"
    | "IN_PROGRESS"
    | "PENDING"
    | "ON_REVIEW"
    | "REVISION"
    | "COMPLETED"
    | "CANCELLED";
  startDate: string | null;
  deadline: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  lastActivityAt: string;
  category: TaskCategoryLite | null;
  department: TaskDepartmentLite | null;
  reporter: UserLite;
  assignee: UserLite | null;
  collaborators: UserLite[];
  tags: TaskTagLite[];
  messageCount: number;
  lastMessage?: TaskLastMessage | null;
  unreadCount?: number;
};

export type ActivityLog = {
  id: string;
  taskId: string;
  actorId: string | null;
  action: string;
  field: string | null;
  oldValue: string | null;
  newValue: string | null;
  meta: unknown;
  createdAt: string;
  actor?: UserLite | null;
  task?: {
    id: string;
    title: string;
    transactionNumber: string;
    status?: string;
    priority?: string;
  } | null;
};

export type AssignmentHistoryItem = {
  id: string;
  userId: string;
  assignedById: string | null;
  assignedAt: string;
  unassignedAt: string | null;
  isActive: boolean;
  note: string | null;
  user: { id: string; name: string; username: string; avatarPath: string | null };
  assignedBy: { id: string; name: string; username: string } | null;
};

export type TaskDetail = ApiTask & {
  activities: ActivityLog[];
  assignmentHistory: AssignmentHistoryItem[];
  permissions: { canManage: boolean };
};

export type TaskListResponse = {
  items: ApiTask[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type MessageAttachment = {
  id: string;
  originalName: string;
  mimeType: string;
  extension: string;
  size: number;
  kind: "IMAGE" | "DOCUMENT" | "AVATAR" | "WALLPAPER";
  createdAt: string;
  url?: string;
  inlineUrl?: string;
};

export type MessageReaction = {
  emoji: string;
  count: number;
  users: string[];
  reacted: boolean;
};

export type ChatMessage = {
  id: string;
  taskId: string;
  type: "TEXT" | "IMAGE" | "FILE" | "SYSTEM";
  body: string | null;
  clientId: string | null;
  isPinned: boolean;
  pinnedAt: string | null;
  isEdited: boolean;
  editedAt: string | null;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  sender: UserLite | null;
  replyTo: {
    id: string;
    body: string;
    type: string;
    isDeleted: boolean;
    senderName: string;
  } | null;
  attachments: MessageAttachment[];
  reactions: MessageReaction[];
  reads: { userId: string; readAt: string | null; deliveredAt: string | null }[];
  status?: "sent" | "delivered" | "read";
  readCount: number;
  deliveredCount: number;
  otherParticipantCount: number;
};

export type MessagesResponse = {
  messages: ChatMessage[];
  hasMore: boolean;
  participantIds: string[];
  otherParticipantCount: number;
};

export type ChatThemeConfig = {
  bubbleSelfColor: string;
  bubbleOtherColor: string;
  selfTextColor: string;
  otherTextColor: string;
  backgroundColor: string;
  wallpaperUrl: string | null;
  wallpaperOpacity: number;
  borderRadius: number;
  fontSize: number;
  bubbleStyle: "rounded" | "bubble" | "flat";
  fontFamily: "system" | "round" | "serif";
  density: "compact" | "comfortable";
};

export type ThemeResponse = {
  global: { id: string; name: string; config: ChatThemeConfig; updatedAt: string } | null;
  task: { id: string; name: string; config: ChatThemeConfig; updatedAt: string } | null;
  effective: ChatThemeConfig;
};

export type NotificationItem = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  taskId: string | null;
  messageId: string | null;
  isRead: boolean;
  createdAt: string;
  actor?: { id: string; name: string; avatarPath: string | null } | null;
  task?: { id: string; title: string; transactionNumber: string } | null;
};

export type NotificationListResponse = {
  items: NotificationItem[];
  total: number;
  unread: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type AdminUser = {
  id: string;
  name: string;
  username: string;
  email: string;
  avatarPath: string | null;
  jobTitle: string | null;
  phone: string | null;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  lastLoginAt: string | null;
  createdAt: string;
  role: { id: string; name: string; slug: string };
  department: { id: string; name: string } | null;
  position: { id: string; name: string } | null;
};

export type RoleRecord = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isSystem: boolean;
  userCount: number;
  createdAt: string;
  permissions: { id: string; key: string; name: string; group: string }[];
};

export type PermissionRecord = {
  id: string;
  key: string;
  name: string;
  group: string;
  description: string | null;
};

export type DepartmentRecord = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  isActive: boolean;
  _count: { users: number; tasks: number; positions: number };
};

export type PositionRecord = {
  id: string;
  name: string;
  level: number;
  departmentId: string | null;
  description: string | null;
  department: { id: string; name: string } | null;
  _count: { users: number };
};

export type CategoryRecord = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  color: string;
  departmentId: string | null;
  isActive: boolean;
  department: { id: string; name: string } | null;
  _count: { tasks: number };
};

export type OrgOptions = {
  departments: { id: string; name: string; code: string }[];
  positions: { id: string; name: string; departmentId: string | null; level: number }[];
  categories: { id: string; name: string; color: string; departmentId: string | null }[];
  roles: { id: string; name: string; slug: string }[];
  users: (UserLite & {
    department: { id: string; name: string } | null;
    role: { id: string; name: string } | null;
  })[];
};

export type DashboardData = {
  stats: {
    total: number;
    open: number;
    inProgress: number;
    pending: number;
    onReview: number;
    completed: number;
    overdue: number;
    myTasks: number;
    assigned: number;
    completedToday: number;
  };
  statusCounts: Record<string, number>;
  priorityCounts: Record<string, number>;
  recentTasks: Array<{
    id: string;
    title: string;
    transactionNumber: string;
    status: string;
    priority: string;
    lastActivityAt: string;
    category: { name: string; color: string } | null;
    assignee: { id: string; name: string; avatarPath: string | null } | null;
    department: { name: string } | null;
  }>;
  upcoming: Array<{
    id: string;
    title: string;
    transactionNumber: string;
    deadline: string | null;
    priority: string;
    assignee: { name: string; avatarPath: string | null } | null;
  }>;
  activities: ActivityLog[];
  trend: { date: string; created: number; completed: number }[];
  departments: { id: string | null; name: string; code: string; count: number }[];
  team: { id: string | null; name: string; avatarPath: string | null; count: number }[];
};

export type UserPerformanceReport = {
  target: {
    id: string;
    name: string;
    username: string;
    avatarPath: string | null;
    jobTitle: string | null;
    role: { id: string; name: string } | null;
    department: { id: string; name: string } | null;
  };
  period: {
    month: string;
    label: string;
    from: string;
    to: string;
  };
  summary: {
    assigned: number;
    completed: number;
    notCompleted: number;
    cancelled: number;
    active: number;
    completionRate: number;
    overdueOpen: number;
  };
  breakdown: { status: string; count: number; percentage: number }[];
  tasks: Array<{
    id: string;
    transactionNumber: string;
    title: string;
    status: string;
    priority: string;
    createdAt: string;
    completedAt: string | null;
    deadline: string | null;
    category: { id: string; name: string; color: string } | null;
    department: { id: string; name: string } | null;
  }>;
};

export type WebhookConfig = {
  id: string;
  name: string;
  url: string;
  secret: string;
  events: string[];
  isActive: boolean;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: { id: string; name: string };
  _count?: { eventsLog: number };
  eventsLog?: WebhookEvent[];
};

export type WebhookEvent = {
  id: string;
  configId: string;
  event: string;
  payload: unknown;
  status: "PENDING" | "PROCESSING" | "SUCCESS" | "FAILED";
  attempts: number;
  lastError: string | null;
  nextAttemptAt: string;
  createdAt: string;
  updatedAt: string;
  deliveries?: {
    id: string;
    attempt: number;
    statusCode: number | null;
    responseBody: string | null;
    error: string | null;
    durationMs: number | null;
    createdAt: string;
  }[];
};
﻿export type SidebarPalette = {
  mode: "solid" | "gradient";
  backgroundColor: string;
  gradientFrom: string;
  gradientVia: string;
  gradientTo: string;
  gradientAngle: number;
  gradientType: "linear" | "radial";
  useMidColor: boolean;
  textColor: string;
  mutedTextColor: string;
  iconColor: string;
  activeBackground: string;
  activeTextColor: string;
  hoverBackground: string;
  hoverOpacity: number;
  accentColor: string;
  borderColor: string;
  borderOpacity: number;
  presetId: string | null;
};

export type SidebarThemeConfig = {
  v: 2;
  pinned: boolean;
  iconSizeCollapsed: number;
  iconSizeExpanded: number;
  light: SidebarPalette;
  dark: SidebarPalette;
};

export type SidebarThemeResponse = {
  theme: { id: string; name: string; config: SidebarThemeConfig; updatedAt: string } | null;
  effective: SidebarThemeConfig;
};
