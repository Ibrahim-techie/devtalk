import Link from "next/link";
import { CodeXml } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { PrimaryNav, ThemeToggle } from "./Navigation";

export function Wordmark() {
  return <span className="wordmark"><span className="brand-mark" aria-hidden="true"><CodeXml size={21} strokeWidth={2.7} /></span>DevTalk<span className="brand-period">.</span></span>;
}

export async function Header() {
  const user = await getCurrentUser();
  return <header className="site-header"><div className="frame header-inner">
    <Link href="/" aria-label="DevTalk home"><Wordmark /></Link>
    <PrimaryNav />
    <div className="account-nav">
      <ThemeToggle />
      {user ? <><Link className="account-link" href={`/users/${user.id}`}>{user.name}</Link><SignOutButton className="nav-button" /></>
        : <><Link className="account-link" href="/login">Log in</Link><Link className="nav-button" href="/register">Sign up</Link></>}
    </div>
  </div></header>;
}
