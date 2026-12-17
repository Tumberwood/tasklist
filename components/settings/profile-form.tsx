"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Camera, Save } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { api, errorMessage } from "@/lib/client/api";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/types/auth";

const formSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(120),
  jobTitle: z.string().max(120).optional(),
  phone: z.string().max(30).optional(),
  bio: z.string().max(500).optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function ProfileForm({ user, initialBio }: { user: SessionUser; initialBio: string | null }) {
  const router = useRouter();
  const [avatarVersion, setAvatarVersion] = React.useState(0);
  const [uploading, setUploading] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: user.name,
      jobTitle: user.jobTitle ?? "",
      phone: "",
      bio: initialBio ?? "",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await api.patch("/api/profile", {
        name: values.name,
        jobTitle: values.jobTitle || null,
        phone: values.phone || null,
        bio: values.bio || null,
      });
      toast.success("Profil berhasil diperbarui.");
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  });

  const uploadAvatar = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("avatar", file);
      await api.upload("/api/profile/avatar", formData);
      setAvatarVersion(Date.now());
      toast.success("Foto profil diperbarui.");
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setUploading(false);
    }
  };

  const errors = form.formState.errors;

  return (
    <div>
      <PageHeader
        title="Profile"
        description="Perbarui informasi pribadi dan foto profil akun Anda."
      />

      <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card className="h-fit">
          <CardContent className="flex flex-col items-center p-6 text-center">
            <div className="relative">
              {user.avatarPath ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/avatars/${user.id}${avatarVersion ? `?v=${avatarVersion}` : ""}`}
                  alt={user.name}
                  className="h-24 w-24 rounded-full object-cover ring-4 ring-background shadow-soft"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-2xl font-semibold text-white shadow-soft">
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow transition-transform hover:scale-105 disabled:opacity-60"
                aria-label="Ganti foto profil"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                className="hidden"
                onChange={(event) => {
                  void uploadAvatar(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </div>
            <p className="mt-4 text-[15px] font-semibold">{user.name}</p>
            <p className="text-[12px] text-muted-foreground">{user.email}</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              <Badge>{user.role.name}</Badge>
              {user.department ? <Badge variant="secondary">{user.department.name}</Badge> : null}
              {user.position ? <Badge variant="outline">{user.position.name}</Badge> : null}
            </div>
            <p className="mt-3 text-[10.5px] text-muted-foreground">
              Format PNG, JPG, WEBP, GIF, AVIF · maksimal 4 MB
            </p>

            <dl className="mt-5 w-full space-y-2 border-t pt-4 text-left text-[12px]">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Username</dt>
                <dd className="font-medium">{user.username}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Status</dt>
                <dd className="font-medium">{user.status}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Hak akses</dt>
                <dd className="font-medium">{user.permissions.length} permission</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-[15px]">Informasi pribadi</CardTitle>
            <CardDescription className="text-[12px]">
              Data ini tampil di activity log dan ruang diskusi task.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="profile-name">Nama lengkap</Label>
                  <Input id="profile-name" {...form.register("name")} />
                  {errors.name ? (
                    <p className="text-[11.5px] text-destructive">{errors.name.message}</p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="profile-job">Jabatan</Label>
                  <Input id="profile-job" placeholder="Contoh: Backend Engineer" {...form.register("jobTitle")} />
                  {errors.jobTitle ? (
                    <p className="text-[11.5px] text-destructive">{errors.jobTitle.message}</p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="profile-phone">Nomor telepon</Label>
                  <Input id="profile-phone" placeholder="Opsional" {...form.register("phone")} />
                  {errors.phone ? (
                    <p className="text-[11.5px] text-destructive">{errors.phone.message}</p>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="profile-email">Email</Label>
                  <Input id="profile-email" value={user.email} disabled className="bg-muted/50" />
                  <p className="text-[10.5px] text-muted-foreground">
                    Hubungi administrator untuk mengubah email.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-bio">Bio</Label>
                <Textarea
                  id="profile-bio"
                  rows={4}
                  placeholder="Ceritakan singkat peran dan tanggung jawab Anda…"
                  {...form.register("bio")}
                />
                {errors.bio ? (
                  <p className="text-[11.5px] text-destructive">{errors.bio.message}</p>
                ) : null}
              </div>

              <div className="flex justify-end">
                <Button type="submit" loading={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? null : <Save className="h-4 w-4" />}
                  Simpan perubahan
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
