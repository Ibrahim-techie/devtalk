import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Check, CircleCheck, MessageSquare, Pencil, Plus } from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { getQuestion } from "@/models/server/questions";
import type { Answer, QuestionDetail } from "@/models/community";
import { QuestionShell } from "@/components/questions/QuestionShell";
import { AcceptAnswer, AnswerForm, CommentForm, DeleteButton, VoteButtons } from "@/components/questions/DiscussionActions";
import styles from "@/components/questions/questions.module.css";

const dates = new Intl.DateTimeFormat("en", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });

function Post({ item, questionId, viewerId, questionOwner, accepted }: {
  item: QuestionDetail | Answer; questionId: string; viewerId?: string; questionOwner: boolean; accepted?: boolean;
}) {
  const question = "title" in item ? item : undefined;
  const type = question ? "question" : "answer";
  const ownPost = viewerId === item.author.id;
  const initials = item.author.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("");
  return (
    <article id={question ? "question" : `answer-${item.id}`} className={`${styles.post} ${accepted ? styles.acceptedPost : ""}`}
      aria-label={`${accepted ? "Accepted answer" : type} by ${item.author.name}`}>
      <VoteButtons type={type} typeId={item.id} score={item.score} selection={item.viewerVote} signedIn={!!viewerId} ownPost={ownPost} />
      <div className={styles.postMain}>
        <div className={styles.byline}>
          <Link className={styles.author} href={`/users/${item.author.id}`}><span className={styles.avatar} aria-hidden="true">{initials || "?"}</span>{item.author.name}</Link>
          <time dateTime={item.createdAt}>{dates.format(new Date(item.createdAt))}</time>
          {accepted && <span className={styles.solved}><CircleCheck size={15} /> Accepted answer</span>}
        </div>
        {/* getQuestion sanitizes both question and answer HTML before returning it. */}
        <div className={styles.prose} dangerouslySetInnerHTML={{ __html: item.content }} />
        {question?.attachmentUrl && (
          <a className={styles.attachment} href={question.attachmentUrl} target="_blank" rel="noopener noreferrer">
            <Image src={question.attachmentUrl} alt={`Image attached to ${question.title}`} width={900} height={560} unoptimized />
          </a>
        )}
        {question && question.tags.length > 0 && <div className={styles.tags}>{question.tags.map(tag =>
          <Link href={`/questions?tag=${encodeURIComponent(tag)}`} key={tag}>{tag}</Link>
        )}</div>}
        {(ownPost || (!question && questionOwner)) && <div className={styles.postTools}>
          {ownPost && question && <Link className={styles.textButton} href={`/questions/${questionId}/edit`}><Pencil size={14} /> Edit</Link>}
          {ownPost && <DeleteButton type={type} id={item.id} />}
          {!question && questionOwner && <AcceptAnswer questionId={questionId} answerId={item.id} accepted={!!accepted} />}
        </div>}
        {(item.comments.length > 0 || viewerId) && <section className={styles.comments} aria-label={`Comments on ${type}`}>
          {item.comments.map(comment =>
            <div className={styles.comment} key={comment.id}>
              <p>{comment.content}</p>
              <div className={styles.commentMeta}>
                <Link href={`/users/${comment.author.id}`}>{comment.author.name}</Link>
                <time dateTime={comment.createdAt}>{dates.format(new Date(comment.createdAt))}</time>
                {viewerId === comment.author.id && <DeleteButton type="comment" id={comment.id} />}
              </div>
            </div>
          )}
          {viewerId && <CommentForm type={type} typeId={item.id} />}
        </section>}
      </div>
    </article>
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
  const questionOwner = viewer?.id === question.author.id;
  const answers = question.answers;
  const answerLabel = `${answers.length} ${answers.length === 1 ? "answer" : "answers"}`;
  return <QuestionShell location="Discussion">
    <header className={styles.questionHead}>
      <div><h1 className={styles.title}>{question.title}</h1>
        <div className={styles.meta}>
          {question.acceptedAnswerId && <span className={styles.solved}><Check size={14} /> Solved</span>}
          <a href="#answers"><MessageSquare size={15} /> {answerLabel}</a>
        </div>
      </div>
      <Link className={styles.secondary} href="/questions/ask"><Plus size={16} /> Ask a question</Link>
    </header>
    <Post item={question} questionId={id} viewerId={viewer?.id} questionOwner={questionOwner} />
    <section id="answers" className={styles.answers}>
      <h2>{answers.length ? answerLabel : "Answers"}</h2>
      {answers.map(answer => <Post key={answer.id} item={answer} questionId={id} viewerId={viewer?.id}
        questionOwner={questionOwner} accepted={answer.id === question.acceptedAnswerId} />)}
      {!answers.length && <p className={styles.empty}>No answers yet. Have a solution to share?</p>}
    </section>
    {viewer ? <AnswerForm questionId={id} /> : <div className={styles.join}>
      <div><h2>Have an answer?</h2><p>Sign in to answer, vote, or join the discussion.</p></div>
      <Link className={styles.primary} href={`/login?next=${encodeURIComponent(`/questions/${id}`)}`}>Sign in</Link>
    </div>}
  </QuestionShell>;
}
