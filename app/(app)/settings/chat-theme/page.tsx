import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeEditor } from "@/components/chat/theme-editor";

export const metadata: Metadata = { title: "Chat Theme" };

export default function ChatThemeSettingsPage() {
  return (
    <div>
      <PageHeader
        title="Chat Theme"
        description="Atur tampilan ruang chat Anda: warna bubble, wallpaper, radius, dan tipografi. Tema berlaku sebagai default pribadi untuk semua task."
      />
      <Card>
        <CardContent className="p-4 sm:p-5">
          <ThemeEditor />
        </CardContent>
      </Card>
    </div>
  );
}
