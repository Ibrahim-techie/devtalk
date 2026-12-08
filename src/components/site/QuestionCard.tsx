import Link from "next/link";
import { ArrowUp, Check, MessageSquare } from "lucide-react";
import sanitizeHtml from "sanitize-html";
import { decodeHTML } from "entities";
import type { QuestionSummary } from "@/models/community";
import { Avatar } from "./Avatar";

const date = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export function QuestionCard({ question }: { question: QuestionSummary }) {
  const preview = decodeHTML(sanitizeHtml(question.content.replace(/<\/(p|li|pre|h\d)>/gi, " </$1>"), { allowedTags: [], allowedAttributes: {} })).trim();
  return <article className="question-card">
    <div className="card-author"><Link href={`/users/${question.author.id}`}><Avatar name={question.author.name} />{question.author.name}</Link><span>·</span><time dateTime={question.createdAt}>{date.format(new Date(question.createdAt))}</time></div>
    <h3><Link href={`/questions/${question.id}`}>{question.title}</Link></h3>
    {preview && <p className="preview">{preview}</p>}
    <div className="card-foot"><div className="tag-list">{question.tags.map(tag => <Link className="tag" href={`/questions?tag=${encodeURIComponent(tag)}`} key={tag}>{tag}</Link>)}</div>
    <div className="metrics"><span><ArrowUp size={15} />{question.score} <span>votes</span></span><span className={question.acceptedAnswerId ? "solved" : undefined}>{question.acceptedAnswerId ? <Check size={14}/> : <MessageSquare size={14}/>} {question.answerCount} <span>{question.answerCount === 1 ? "answer" : "answers"}</span></span></div></div>
  </article>;
}
