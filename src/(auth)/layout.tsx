"use client";

import { useAuthStore } from "@/store/Auth";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

const Layout = ({ children }: { children: React.ReactNode }) => {
  const { session, hydrated } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (hydrated && session) {
      router.replace("/");
    }
  }, [session, hydrated, router]);

  if (!hydrated || session) return null;

  return (
    <div className="flex flex-col min-h-screen">
      <div className="grow">{children}</div>
    </div>
  );
};

export default Layout;
