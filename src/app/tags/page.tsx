import Link from "next/link";
import { Hash } from "lucide-react";
import { getTags } from "@/models/server/questions";
export const metadata = { title: "Tags" };

export default async function Tags() {
  const tags = await getTags();
  return <section className="frame directory"><h1>Tags</h1><p>Browse questions by technology or topic.</p>
    {tags.length ? <ul className="directory-grid">{tags.map(tag=><li key={tag.name}><Link href={`/questions?tag=${encodeURIComponent(tag.name)}`}><span className="tile-icon"><Hash size={19}/></span><div><strong>{tag.name}</strong><small>{tag.count} {tag.count === 1 ? "question" : "questions"}</small></div></Link></li>)}</ul> : <div className="empty-directory">Tags appear when developers <Link href="/questions/ask">ask a question</Link>.</div>}
  </section>;
}
