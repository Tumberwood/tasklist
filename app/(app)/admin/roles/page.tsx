import type { Metadata } from "next";
import { AdminRolesView } from "@/components/admin/admin-roles-view";

export const metadata: Metadata = { title: "Roles & Permissions" };

export default function AdminRolesPage() {
  return <AdminRolesView />;
}
