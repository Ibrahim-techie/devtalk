import Link from "next/link";
import { ArrowUp, ArrowUpRight, CircleCheck, MessageSquare } from "lucide-react";
import sanitizeHtml from "sanitize-html";
import { decodeHTML } from "entities";
import type { QuestionSummary } from "@/models/community";
import { BorderBeam } from "@/components/magicui/accents";
import { Avatar } from "./Avatar";
import styles from "./QuestionCard.module.css";

const dateFormat = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function QuestionCard({ question }: { question: QuestionSummary }) {
  const spacedContent = question.content.replace(/<br\s*\/?>|<\/(p|div|li|pre|td|th|blockquote|h\d)>/gi, "$& ");
  const preview = decodeHTML(sanitizeHtml(spacedContent, { allowedTags: [], allowedAttributes: {} }))
    .replace(/\s+/g, " ")
    .trim();
  const href = `/questions/${encodeURIComponent(question.id)}`;
  const answerLabel = question.answerCount === 1 ? "answer" : "answers";

  return (
    <article className={styles.card} aria-labelledby={`feed-title-${question.id}`}>
      <BorderBeam />
      <div className={styles.stats}>
        <span className={styles.stat}>
          <span className={styles.count}><ArrowUp size={14} aria-hidden="true" />{question.score}</span>
          <span>{question.score === 1 ? "vote" : "votes"}</span>
        </span>
        <Link
          className={`${styles.stat} ${question.acceptedAnswerId ? styles.accepted : ""}`}
          href={question.acceptedAnswerId ? `${href}#answer-${question.acceptedAnswerId}` : `${href}#answers`}
          aria-label={question.acceptedAnswerId ? "Read the accepted answer" : `View ${question.answerCount} ${answerLabel}`}
        >
          <span className={styles.count}>
            {question.acceptedAnswerId ? <CircleCheck size={14} aria-hidden="true" /> : <MessageSquare size={14} aria-hidden="true" />}
            {question.answerCount}
          </span>
          <span>{answerLabel}</span>
        </Link>
      </div>
      <div className={styles.discussion}>
        <h3 id={`feed-title-${question.id}`} className={styles.title}>
          <Link href={href}>{question.title}<ArrowUpRight size={17} aria-hidden="true" /></Link>
        </h3>
        {preview && <p className={styles.excerpt}>{preview}</p>}
        {question.tags.length > 0 && (
          <ul className={styles.tags} aria-label="Question tags">
            {question.tags.map(tag => (
              <li key={tag}>
                <Link href={`/questions?tag=${encodeURIComponent(tag)}`}><span aria-hidden="true">#</span>{tag}</Link>
              </li>
            ))}
          </ul>
        )}
        <div className={styles.byline}>
          <Link className={styles.author} href={`/users/${encodeURIComponent(question.author.id)}`}>
            <Avatar name={question.author.name} />
            <span>{question.author.name}</span>
          </Link>
          <span aria-hidden="true">·</span>
          <time dateTime={question.createdAt}>{dateFormat.format(new Date(question.createdAt))}</time>
        </div>
      </div>
    </article>
  );
}
