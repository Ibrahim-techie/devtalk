import Link from "next/link";
export default function NotFound() {
  return <section className="frame state-page"><h1>Page not found</h1><p>This page may have moved or the post was removed.</p><Link className="cta" href="/questions">Browse questions</Link></section>;
}
