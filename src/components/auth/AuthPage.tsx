import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { AuthForm } from "./AuthForm";

export async function AuthPage({ mode, next }: { mode: "login" | "register"; next?: string | string[] }) {
  let destination = "/";
  if (typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && URL.canParse(next, "https://devtalk.invalid")) {
    const url = new URL(next, "https://devtalk.invalid");
    if (url.origin === "https://devtalk.invalid" && !url.pathname.startsWith("//")) {
      destination = url.pathname + url.search + url.hash;
    }
  }
  if (await getCurrentUser()) redirect(destination);
  return <AuthForm mode={mode} destination={destination} />;
}
