import type { Metadata } from "next";
import { AdminWebhooksView } from "@/components/admin/admin-webhooks-view";

export const metadata: Metadata = { title: "Webhooks" };

export default function AdminWebhooksPage() {
  return <AdminWebhooksView />;
}
