import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import styles from "./questions.module.css";

export function QuestionShell({ children, location }: { children: ReactNode; location: string }) {
  return (
    <div className={styles.shell}>
      <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
        <Link href="/questions">Questions</Link><ChevronRight size={13} aria-hidden="true" /><span aria-current="page">{location}</span>
      </nav>
      {children}
    </div>
  );
}
