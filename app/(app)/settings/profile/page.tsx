import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import prisma from "@/lib/prisma";
import { ProfileForm } from "@/components/settings/profile-form";

export const metadata: Metadata = { title: "Profile" };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const record = await prisma.user.findUnique({
    where: { id: user.id },
    select: { bio: true },
  });
  return <ProfileForm user={user} initialBio={record?.bio ?? null} />;
}
