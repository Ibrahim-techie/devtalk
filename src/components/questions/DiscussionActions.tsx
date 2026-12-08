"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Check, ChevronDown, ChevronUp, MessageSquare, Send, Trash2 } from "lucide-react";
import RTE from "@/components/ui/RTE";
import type { PostType, VoteStatus } from "@/models/community";
import { requiredContent, submitRequest } from "./request";
import styles from "./questions.module.css";

function useDiscussionAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const run = (action: () => Promise<void>) => {
    if (pending) return;
    setError("");
    startTransition(async () => {
      try {
        await action();
        startTransition(() => router.refresh());
      } catch (error) {
        setError(error instanceof Error ? error.message : "The request failed. Please try again.");
      }
    });
  };
  return { run, pending, error };
}

function Feedback({ message }: { message: string }) {
  return message ? <p className={styles.error} role="alert">{message}</p> : null;
}

export function VoteButtons({ type, typeId, score, selection, signedIn, ownPost }: {
  type: PostType; typeId: string; score: number; selection: VoteStatus | null; signedIn: boolean; ownPost: boolean;
}) {
  const mutation = useDiscussionAction();
  const router = useRouter();
  const path = usePathname();
  function vote(choice: VoteStatus) {
    if (!signedIn) {
      router.push(`/login?next=${encodeURIComponent(path)}`);
      return;
    }
    mutation.run(async () => {
      await submitRequest("/api/vote", "POST", { type, typeId, voteStatus: selection === choice ? null : choice });
    });
  }
  return <div className={styles.voteArea}>
    <div className={styles.votes} role="group" aria-label={`Vote on this ${type}`}>
      <button aria-label="Upvote" title={ownPost ? "You authored this post" : "Upvote"} aria-pressed={selection === "upvote"} disabled={ownPost || mutation.pending} onClick={() => vote("upvote")}><ChevronUp size={21} /></button>
      <span aria-live="polite" aria-label={`Score ${score}`}>{score}</span>
      <button aria-label="Downvote" title={ownPost ? "You authored this post" : "Downvote"} aria-pressed={selection === "downvote"} disabled={ownPost || mutation.pending} onClick={() => vote("downvote")}><ChevronDown size={21} /></button>
    </div>
    <Feedback message={mutation.error} />
  </div>;
}

export function DeleteButton({ type, id }: { type: PostType | "comment"; id: string }) {
  const mutation = useDiscussionAction();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const remove = () => mutation.run(async () => {
    if (type === "question") {
      await submitRequest(`/api/questions/${id}`, "DELETE");
      router.replace("/questions");
    } else {
      await submitRequest(`/api/${type}`, "DELETE", { [`${type}Id`]: id });
    }
  });
  return <div className={styles.inlineActions}>
    {confirming ? <>
      <span>Delete this {type}{type === "question" ? " and its discussion" : ""}?</span>
      <button className={styles.danger} disabled={mutation.pending} onClick={remove}>{mutation.pending ? "Deleting…" : "Delete"}</button>
      <button className={styles.textButton} disabled={mutation.pending} onClick={() => setConfirming(false)}>Cancel</button>
    </> : <button className={styles.textButton} aria-label={`Delete ${type}`} onClick={() => setConfirming(true)}><Trash2 size={14} /> Delete</button>}
    <Feedback message={mutation.error} />
  </div>;
}

export function AcceptAnswer({ questionId, answerId, accepted }: { questionId: string; answerId: string; accepted: boolean }) {
  const mutation = useDiscussionAction();
  return <div>
    <button className={styles.textButton} disabled={mutation.pending} aria-pressed={accepted} onClick={() => mutation.run(async () => {
      await submitRequest("/api/answer", "PATCH", { questionId, acceptedAnswerId: accepted ? null : answerId });
    })}><Check size={15} />{accepted ? "Unaccept answer" : "Accept answer"}</button>
    <Feedback message={mutation.error} />
  </div>;
}

export function CommentForm({ type, typeId }: { type: PostType; typeId: string }) {
  const mutation = useDiscussionAction();
  const [open, setOpen] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<{ content: string }>({ defaultValues: { content: "" } });
  if (!open) return <button className={styles.textButton} onClick={() => setOpen(true)}><MessageSquare size={14} /> Add a comment</button>;
  const id = `comment-${type}-${typeId}`;
  return <form className={styles.commentForm} onSubmit={handleSubmit(({ content }) => mutation.run(async () => {
    await submitRequest("/api/comment", "POST", { type, typeId, content: content.trim() });
    reset();
    setOpen(false);
  }))}>
    <label htmlFor={id}>Your comment</label>
    <textarea autoFocus id={id} rows={2} maxLength={1500} {...register("content", { validate: value => !!value.trim() || "Enter a comment." })} />
    <Feedback message={errors.content?.message ?? mutation.error} />
    <div className={styles.actions}>
      <button className={styles.secondary} disabled={mutation.pending}>{mutation.pending ? "Posting…" : "Post comment"}</button>
      <button type="button" className={styles.textButton} disabled={mutation.pending} onClick={() => setOpen(false)}>Cancel</button>
    </div>
  </form>;
}

export function AnswerForm({ questionId }: { questionId: string }) {
  const mutation = useDiscussionAction();
  const { control, handleSubmit, reset } = useForm<{ content: string }>({ defaultValues: { content: "" } });
  return <form className={styles.answerForm} onSubmit={handleSubmit(({ content }) => mutation.run(async () => {
    await submitRequest("/api/answer", "POST", { questionId, content });
    reset();
  }))}>
    <RTE name="content" label="Your answer" height={255} control={control} rules={{ validate: requiredContent }}
      description="Explain your solution and include any code that helps illustrate it." />
    <Feedback message={mutation.error} />
    <button className={styles.primary} disabled={mutation.pending}>{mutation.pending ? "Posting…" : "Post answer"} <Send size={15} /></button>
  </form>;
}
