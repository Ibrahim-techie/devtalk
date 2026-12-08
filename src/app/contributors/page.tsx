import Link from "next/link";
import { getContributors } from "@/models/server/questions";
import { Avatar } from "@/components/site/Avatar";
export const metadata = { title: "Contributors" };
export default async function Contributors() {
  const users = await getContributors();
  return <section className="frame directory"><h1>Contributors</h1><p>Meet the developers asking questions and sharing solutions, ranked by reputation.</p>
    {users.length ? <ol className="directory-grid">{users.map(user=><li key={user.id}><Link href={`/users/${user.id}`}><Avatar name={user.name}/><div><strong>{user.name}</strong><small>{user.reputation} reputation</small></div></Link></li>)}</ol> : <div className="empty-directory">The first developer to <Link href="/questions/ask">post a question</Link> will appear here.</div>}
  </section>;
}
