import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDownUp, ArrowRight, CalendarDays, CircleHelp, MessagesSquare } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { getMember, getProfileActivity, type ActivityTab } from "@/lib/profile-data";
import styles from "./profile.module.css";

const tabs = { questions: "Questions", answers: "Answers", votes: "Votes" } as const;
const icons = { questions: CircleHelp, answers: MessagesSquare, votes: ArrowDownUp } as const;
const date = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
export const metadata = { title: "Member profile" };

export default async function Profile({ params, searchParams }: {
  params: Promise<{ userId: string }>;
  searchParams: Promise<{ tab?: string; page?: string }>;
}) {
  const [{ userId }, query] = await Promise.all([params, searchParams]);
  const [member, viewer] = await Promise.all([getMember(userId), getCurrentUser()]);
  if (!member) notFound();
  const tab: ActivityTab = query.tab === "answers" || query.tab === "votes" ? query.tab : "questions";
  const requestedPage = Number(query.page);
  const { reputation, items, counts, page, pages } = await getProfileActivity(userId, tab,
    Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1);
  const Icon = icons[tab];
  const path = "/users/" + encodeURIComponent(userId);
  const href = (tab: ActivityTab, page = 1) => path + "?tab=" + tab + (page > 1 ? "&page=" + page : "");
  const initials = member.name.trim().split(/\s+/).slice(0, 2).map(s => Array.from(s)[0]).join("").toUpperCase();

  return (
    <section className={styles.profile}>
      <div className={styles.identity}>
        <div className={styles.avatar} aria-hidden="true">{initials}</div>
        <div>
          <h1>{member.name}</h1>
          <p className={styles.joined}><CalendarDays size={15} /> Joined {date.format(new Date(member.joined))}</p>
        </div>
        {viewer?.id === userId && <Link className={styles.edit} href={path + "/edit"}>Edit profile</Link>}
      </div>
      <dl className={styles.stats}>
        {[["Reputation", reputation], ["Questions asked", counts.questions], ["Answers posted", counts.answers]].map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <nav className={styles.tabs} aria-label="Profile activity">
        {(Object.keys(tabs) as ActivityTab[]).map(key => <Link href={href(key)} key={key} aria-current={key === tab ? "page" : undefined}>
          {tabs[key]} <span>{counts[key]}</span>
        </Link>)}
      </nav>
      <div className={styles.activity}>
        {items.length ? items.map(item => <article key={item.id} className={styles.row}>
          <Icon size={20} aria-hidden="true" className={styles.rowIcon} />
          <div><p>{item.label} · <time dateTime={item.date}>{date.format(new Date(item.date))}</time></p>
          <h2>{item.href ? <Link href={item.href}>{item.title}</Link> : item.title}</h2></div>
        </article>) : <div className={styles.empty}><Icon size={26} /><h2>No {tab} yet</h2>
          {viewer?.id === userId && <Link href={tab === "questions" ? "/questions/ask" : "/questions"}>
            {tab === "questions" ? "Ask a question" : "Browse questions"} <ArrowRight size={14} />
          </Link>}
        </div>}
      </div>
      {pages > 1 && <nav className={styles.pagination} aria-label="Activity pagination">
        {page > 1 && <Link href={href(tab, page - 1)}>Previous</Link>}
        <span>Page {page} of {pages}</span>
        {page < pages && <Link href={href(tab, page + 1)}>Next</Link>}
      </nav>}
    </section>
  );
}
