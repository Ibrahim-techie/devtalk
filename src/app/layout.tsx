import type { Metadata } from "next";
import Link from "next/link";
import { Header, Wordmark } from "@/components/site/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "DevTalk — Developer Q&A", template: "%s · DevTalk" },
  description: "A community for developers to ask technical questions, share solutions, and learn from each other.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning>
    <body>
      <a href="#content" className="skip-link">Skip to content</a>
      <Header />
      <main id="content">{children}</main>
      <footer className="site-footer frame">
        <Link href="/" aria-label="DevTalk home"><Wordmark /></Link>
        <nav aria-label="Footer"><Link href="/questions">Questions</Link><Link href="/tags">Tags</Link><Link href="/contributors">Contributors</Link></nav>
      </footer>
    </body>
  </html>;
}
