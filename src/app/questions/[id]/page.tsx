import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowDownRight, ArrowRight, CheckCheck, CircleCheck, CornerDownRight,
  FileText, Hash, Image as ImageIcon, ListTree, MessageCircle, MessagesSquare,
  Pencil, Plus, SquarePen,
} from "lucide-react";
import { ShineBorder, shimmerButtonClass } from "@/components/magicui/accents";
import { AcceptAnswer, AnswerForm, CommentForm, DeleteButton, VoteButtons } from "@/components/questions/DiscussionActions";
import { QuestionShell } from "@/components/questions/QuestionShell";
import { Avatar } from "@/components/site/Avatar";
import { getCurrentUser } from "@/lib/session";
import type { Answer, QuestionDetail } from "@/models/community";
import { getQuestion } from "@/models/server/questions";
import styles from "@/components/questions/Discussion.module.css";

const dates = new Intl.DateTimeFormat("en", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function Post({ item, questionId, viewerId, questionOwner, accepted = false }: {
  item: QuestionDetail | Answer;
  questionId: string;
  viewerId?: string;
  questionOwner: boolean;
  accepted?: boolean;
}) {
  const question = "title" in item ? item : undefined;
  const type = question ? "question" : "answer";
  const ownPost = viewerId === item.author.id;

  return (
    <article
      id={question ? "question" : `answer-${item.id}`}
      className={`${styles.post} ${accepted ? styles.acceptedPost : ""}`}
      aria-label={`${accepted ? "Accepted answer" : type} by ${item.author.name}`}
    >
      <div className={styles.postHead}>
        {question ? (
          <h2 className={styles.postTitle}><FileText size={19} aria-hidden="true" />Question details</h2>
        ) : (
          <div className={styles.byline}>
            <Link href={`/users/${item.author.id}`} className={styles.author}>
              <Avatar name={item.author.name} />{item.author.name}
            </Link>
            <time dateTime={item.createdAt}>{dates.format(new Date(item.createdAt))}</time>
          </div>
        )}
        {accepted && <span className={styles.accepted}><CircleCheck size={15} />Accepted answer</span>}
      </div>

      <div className={styles.postBody}>
        <VoteButtons type={type} typeId={item.id} score={item.score} selection={item.viewerVote} signedIn={!!viewerId} ownPost={ownPost} />
        <div className={styles.content}>
          {/* getQuestion sanitizes both question and answer HTML before returning it. */}
          <div className={styles.prose} dangerouslySetInnerHTML={{ __html: item.content }} />
          {question?.attachmentUrl && (
            <a className={styles.attachment} href={question.attachmentUrl} target="_blank" rel="noopener noreferrer">
              <Image src={question.attachmentUrl} alt={`Attachment for “${question.title}”`} width={900} height={560} unoptimized />
              <span><ImageIcon size={15} aria-hidden="true" />Open full-size image <ArrowRight size={15} /></span>
            </a>
          )}
          {(ownPost || (!question && questionOwner)) && (
            <div className={styles.postTools}>
              {ownPost && question && <Link className={styles.textButton} href={`/questions/${questionId}/edit`}><Pencil size={14} />Edit</Link>}
              {ownPost && <DeleteButton type={type} id={item.id} />}
              {!question && questionOwner && <AcceptAnswer questionId={questionId} answerId={item.id} accepted={accepted} />}
            </div>
          )}
        </div>
      </div>

      {(item.comments.length > 0 || viewerId) && (
        <section className={styles.comments} aria-label={`Comments on ${type}`}>
          {item.comments.length > 0 && (
            <>
              <h3 className={styles.commentHeading}><MessageCircle size={15} />Comments <span>{item.comments.length}</span></h3>
              <ul className={styles.commentList}>
                {item.comments.map(comment => (
                  <li className={styles.comment} key={comment.id}>
                    <CornerDownRight size={15} className={styles.replyIcon} aria-hidden="true" />
                    <div>
                      <div className={styles.commentMeta}>
                        <Link href={`/users/${comment.author.id}`}>{comment.author.name}</Link>
                        <time dateTime={comment.createdAt}>{dates.format(new Date(comment.createdAt))}</time>
                        {viewerId === comment.author.id && <DeleteButton type="comment" id={comment.id} />}
                      </div>
                      <p>{comment.content}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
          {viewerId && <CommentForm type={type} typeId={item.id} />}
        </section>
      )}
    </article>
  );
}

function ThreadIndex({ question }: { question: QuestionDetail }) {
  return (
    <aside className={styles.threadIndex}>
      <nav aria-label="Discussion contents">
        <h2><ListTree size={17} aria-hidden="true" />In this thread</h2>
        <a href="#question"><FileText size={16} />Question details</a>
        <a href="#answers"><MessagesSquare size={16} />Answers <span className={styles.indexCount}>{question.answerCount}</span></a>
        {question.acceptedAnswerId && (
          <a href={`#answer-${question.acceptedAnswerId}`}><CircleCheck size={16} />Accepted answer</a>
        )}
        <a href="#your-answer"><SquarePen size={16} />Your answer</a>
      </nav>
    </aside>
  );
}

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const viewer = await getCurrentUser();
  const question = await getQuestion(id, viewer?.id);
  return { title: question?.title ?? "Question not found" };
}

export default async function QuestionPage({ params }: PageProps) {
  const { id } = await params;
  const viewer = await getCurrentUser();
  const question = await getQuestion(id, viewer?.id);
  if (!question) notFound();

  const owner = viewer?.id === question.author.id;
  const { answers } = question;

  return (
    <QuestionShell location="Discussion">
      <header className={styles.hero}>
        <ShineBorder />
        <div className={styles.heroTop}>
          {question.acceptedAnswerId ? (
            <a className={styles.status} href={`#answer-${question.acceptedAnswerId}`}><CheckCheck size={14} />Solved question</a>
          ) : <span className={styles.status}><span className={styles.openDot} />Open question</span>}
          <Link className={shimmerButtonClass} href="/questions/ask"><Plus size={16} />Ask a question</Link>
        </div>
        <h1>{question.title}</h1>
        <div className={styles.heroMeta}>
          <Link className={styles.heroAuthor} href={`/users/${question.author.id}`}><Avatar name={question.author.name} />{question.author.name}</Link>
          <span aria-hidden="true">·</span>
          <time dateTime={question.createdAt}>Asked {dates.format(new Date(question.createdAt))}</time>
        </div>
        {question.tags.length > 0 && (
          <ul className={styles.tags} aria-label="Question tags">
            {question.tags.map(tag => <li key={tag}><Link href={`/questions?tag=${encodeURIComponent(tag)}`}><Hash size={12} />{tag}</Link></li>)}
          </ul>
        )}
      </header>

      <div className={styles.layout}>
        <div className={styles.stream}>
          <Post item={question} questionId={id} viewerId={viewer?.id} questionOwner={owner} />
          <section id="answers" className={styles.answers} aria-labelledby="answers-heading">
            <h2 id="answers-heading" className={styles.heading}>Answers <span>{answers.length}</span></h2>
            {answers.map(answer => (
              <Post key={answer.id} item={answer} questionId={id} viewerId={viewer?.id}
                questionOwner={owner} accepted={answer.id === question.acceptedAnswerId} />
            ))}
            {answers.length === 0 && (
              <div className={styles.empty}>
                <span className={styles.emptyIcon}><MessagesSquare size={21} /></span>
                <p>No answers yet. <a href="#your-answer">Share the first solution <ArrowDownRight size={14} /></a></p>
              </div>
            )}
          </section>
          <div id="your-answer" className={styles.response}>
            {viewer ? <AnswerForm questionId={id} /> : (
              <section className={styles.join}>
                <div><h2>Have an answer?</h2><p>Sign in to share your solution with the community.</p></div>
                <Link className={shimmerButtonClass} href={`/login?next=${encodeURIComponent(`/questions/${id}`)}`}>Sign in <ArrowRight size={16} /></Link>
              </section>
            )}
          </div>
        </div>
        <ThreadIndex question={question} />
      </div>
    </QuestionShell>
  );
}
