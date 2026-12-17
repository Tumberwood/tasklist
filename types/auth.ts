export type SessionUser = {
  id: string;
  name: string;
  username: string;
  email: string;
  avatarPath: string | null;
  jobTitle: string | null;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  role: { id: string; name: string; slug: string };
  department: { id: string; name: string } | null;
  position: { id: string; name: string } | null;
  permissions: string[];
  sessionId: string;
};

export type UserSummary = {
  id: string;
  name: string;
  username: string;
  email?: string;
  avatarPath: string | null;
  jobTitle?: string | null;
  department?: { id: string; name: string } | null;
  role?: { id: string; name: string } | null;
};
