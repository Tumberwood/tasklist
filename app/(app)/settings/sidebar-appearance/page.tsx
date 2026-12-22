import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { SidebarAppearanceEditor } from "@/components/settings/sidebar-appearance-editor";

export const metadata: Metadata = { title: "Sidebar Appearance" };

export default function SidebarAppearanceSettingsPage() {
  return (
    <div>
      <PageHeader
        title="Sidebar Appearance"
        description="Personalisasi sidebar: warna solid atau gradasi, aksen, dan gaya menu aktif. Perubahan bisa dipreview langsung sebelum disimpan."
      />
      <Card>
        <CardContent className="p-4 sm:p-6">
          <SidebarAppearanceEditor />
        </CardContent>
      </Card>
    </div>
  );
}
