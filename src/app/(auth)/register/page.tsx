import { AuthPage } from "@/components/auth/AuthPage";

export const metadata = { title: "Create account" };

export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  return <AuthPage mode="register" next={(await searchParams).next} />;
}
