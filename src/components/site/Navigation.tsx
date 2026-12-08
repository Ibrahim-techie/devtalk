"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { useEffect } from "react";

const links = [["/", "Home"], ["/questions", "Questions"], ["/tags", "Tags"], ["/contributors", "Contributors"]];

export function PrimaryNav() {
  const pathname = usePathname();
  return <nav className="primary-nav" aria-label="Main">{links.map(([href, label]) => {
    const active = pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
    return <Link href={href} key={href} aria-current={active ? "page" : undefined}>{label}</Link>;
  })}</nav>;
}

export function ThemeToggle() {
  useEffect(() => {
    try { document.documentElement.classList.toggle("dark", localStorage.getItem("devtalk-theme") === "dark"); } catch { /* Use the default theme if storage is unavailable. */ }
  }, []);
  function toggleTheme() {
    const dark = document.documentElement.classList.toggle("dark");
    try { localStorage.setItem("devtalk-theme", dark ? "dark" : "light"); } catch { /* The selection still applies to this page. */ }
  }
  return <button type="button" className="theme-switch" aria-label="Toggle color theme" onClick={toggleTheme}><Sun size={17} className="sun-icon" /><Moon size={17} className="moon-icon" /></button>;
}
