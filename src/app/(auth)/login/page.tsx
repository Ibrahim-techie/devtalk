import { AuthPage } from "@/components/auth/AuthPage";

export const metadata = { title: "Sign in" };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  return <AuthPage mode="login" next={(await searchParams).next} />;
}
