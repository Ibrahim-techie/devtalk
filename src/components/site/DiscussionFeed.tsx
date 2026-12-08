import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Hash, MessagesSquare, Search, Trophy, X } from "lucide-react";
import { getContributors, getTags, listQuestions } from "@/models/server/questions";
import { QuestionCard } from "./QuestionCard";
import { Avatar } from "./Avatar";

export type FeedParams = Record<string, string | string[] | undefined>;
const sorts = [["newest", "Newest"], ["votes", "Top voted"], ["unanswered", "Unanswered"]] as const;
const value = (param: FeedParams[string]) => typeof param === "string" ? param.trim() : "";

export async function DiscussionFeed({ params, home = false }: { params: FeedParams; home?: boolean }) {
  const search = value(params.search).slice(0, 120), tag = value(params.tag).slice(0, 32);
  const sort = sorts.find(([key]) => key === value(params.sort))?.[0] ?? "newest";
  const page = Math.min(100000, Math.max(1, parseInt(value(params.page), 10) || 1));
  const base = home ? "/" : "/questions", limit = home ? 6 : 12;
  function url(nextSort: typeof sort, nextPage = 1) {
    const query = new URLSearchParams();
    if (search) query.set("search", search);
    if (tag) query.set("tag", tag);
    if (nextSort !== "newest") query.set("sort", nextSort);
    if (nextPage > 1) query.set("page", String(nextPage));
    return base + (query.size ? "?" + query : "") + (home ? "#discussions" : "");
  }
  const [feed, topics, contributors] = await Promise.allSettled([
    listQuestions({ page, limit, sort, search, tag }), getTags(), getContributors(),
  ]);
  const result = feed.status === "fulfilled" ? feed.value : null;
  const Heading = home ? "h2" : "h1";
  return <div className="discussion-layout" id="discussions">
    <section className="discussion-main">
      <div className="section-title"><div><Heading>{home ? "Community discussions" : "All questions"}</Heading>
      {!home && <p>Explore questions and solutions from the community.</p>}</div>
      {home ? <Link className="view-all" href="/questions">View all <ArrowRight size={15}/></Link> : <Link className="cta" href="/questions/ask">Ask a question</Link>}</div>
      <div className="feed-panel">
        <form className="search-form" action="/questions" role="search">
          <Search size={18}/><input aria-label="Search questions" type="search" name="search" defaultValue={search} placeholder="Search questions…" maxLength={120}/>
          {tag && <input type="hidden" name="tag" value={tag}/>}
          {sort !== "newest" && <input type="hidden" name="sort" value={sort}/>}
          <button type="submit">Search</button>
        </form>
        <div className="feed-controls"><nav aria-label="Sort questions">{sorts.map(([id,label])=><Link key={id} aria-current={id === sort ? "page" : undefined} href={url(id)}>{label}</Link>)}</nav>
        {tag && <Link href="/questions" className="tag" aria-label={`Clear tag ${tag}`}>{tag}<X size={12}/></Link>}</div>
        {result === null ? <div className="feed-state"><MessagesSquare/><h3>Discussions are temporarily unavailable</h3><p>Please check back shortly.</p></div> :
          result.questions.length ? result.questions.map(q => <QuestionCard question={q} key={q.id}/>) :
          <div className="feed-state"><MessagesSquare/><h3>{search || tag || sort === "unanswered" || page > 1 ? "No questions here yet" : "Start the first discussion"}</h3><p>{search || tag ? "Try a different search or browse all questions." : "Have a development question? Share it with the community."}</p><Link className="text-link" href={search || tag ? "/questions" : "/questions/ask"}>{search || tag ? "Clear filters" : "Ask a question"} <ArrowRight size={14}/></Link></div>}
      </div>
      {result && (page > 1 || result.total > limit) && <nav className="pagination" aria-label="Question pages">{page > 1 && <Link href={url(sort,page-1)}><ChevronLeft size={14}/> Previous</Link>}<span>Page {page}</span>{page * limit < result.total && <Link href={url(sort,page+1)}>Next <ChevronRight size={14}/></Link>}</nav>}
    </section>
    <aside className="side-stack">
      <section className="side-card"><div className="side-title"><span className="tile-icon"><Hash size={18}/></span><h2>Popular tags</h2></div>
        {topics.status === "fulfilled" && topics.value.length ? <div className="tag-list side-tags">{topics.value.slice(0, 10).map(t => <Link className="tag" href={`/questions?tag=${encodeURIComponent(t.name)}`} key={t.name}>{t.name}</Link>)}</div> : <p className="side-note">{topics.status === "fulfilled" ? "Tags appear as developers post questions." : "Tags are temporarily unavailable."}</p>}
        <Link className="side-link" href="/tags">Explore tags <ArrowRight size={14}/></Link></section>
      <section className="side-card"><div className="side-title"><span className="tile-icon green"><Trophy size={17}/></span><h2>Top contributors</h2></div>
        {contributors.status === "fulfilled" && contributors.value.length ? <ol className="side-members">{contributors.value.slice(0,4).map(u => <li key={u.id}><Link href={`/users/${u.id}`}><Avatar name={u.name}/><strong>{u.name}</strong><small>{u.reputation} rep</small></Link></li>)}</ol> : <p className="side-note">{contributors.status === "fulfilled" ? "Ask or answer a question to join the contributor list." : "Rankings are temporarily unavailable."}</p>}
        <Link className="side-link" href="/contributors">View contributors <ArrowRight size={14}/></Link></section>
    </aside>
  </div>;
}
