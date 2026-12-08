import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { ProfileForm } from "./ProfileForm";

export const metadata = { title: "Edit profile" };

export default async function Edit({ params }: { params: Promise<{ userId: string }> }) {
  const [{ userId }, user] = await Promise.all([params, getCurrentUser()]);
  if (!user) redirect("/login?next=" + encodeURIComponent("/users/" + userId + "/edit"));
  if (user.id !== userId) notFound();
  return <ProfileForm user={user} />;
}
