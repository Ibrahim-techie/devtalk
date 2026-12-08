"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { ArrowRight, CircleHelp, Paperclip } from "lucide-react";
import RTE from "@/components/ui/RTE";
import type { QuestionDetail } from "@/models/community";
import { requiredContent, submitRequest } from "./request";
import styles from "./questions.module.css";

interface Fields {
  title: string;
  content: string;
  tags: string;
  attachment?: FileList;
  removeAttachment: boolean;
}

function parseTags(value: string) {
  return [...new Set(value.split(",").map(tag => tag.trim().toLowerCase()).filter(Boolean))];
}

export default function QuestionForm({ question }: {
  question?: Pick<QuestionDetail, "id" | "title" | "content" | "tags" | "attachmentUrl">;
}) {
  const router = useRouter();
  const { control, register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Fields>({
    defaultValues: {
      title: question?.title ?? "", content: question?.content ?? "",
      tags: question?.tags.join(", ") ?? "", removeAttachment: false,
    },
  });
  const submit = handleSubmit(async values => {
    const data = new FormData();
    data.set("title", values.title.trim());
    data.set("content", values.content);
    data.set("tags", JSON.stringify(parseTags(values.tags)));
    const file = values.attachment?.[0];
    if (file) data.set("attachment", file);
    else if (values.removeAttachment) data.set("removeAttachment", "true");
    try {
      const result = await submitRequest(question ? `/api/questions/${question.id}` : "/api/questions", question ? "PATCH" : "POST", data);
      router.push(`/questions/${result.id}`);
      router.refresh();
    } catch (error) {
      setError("root", { message: error instanceof Error ? error.message : "Unable to save this question." });
    }
  });

  return (
    <div className={styles.composeLayout}>
      <form className={styles.formCard} onSubmit={submit} noValidate>
        <div className={styles.field}>
          <label htmlFor="question-title">Title</label>
          <p id="title-hint">Summarize the problem in a single sentence.</p>
          <input id="question-title" placeholder="How can I …?" maxLength={200}
            aria-describedby="title-hint" aria-invalid={Boolean(errors.title)}
            {...register("title", { validate: value => value.trim().length >= 5 || "Use at least 5 characters in your title." })} />
          {errors.title && <span role="alert" className={styles.error}>{errors.title.message}</span>}
        </div>
        <RTE name="content" control={control} label="Question details" rules={{ validate: requiredContent }}
          description="Describe what you expected, what happened, and what you tried." />
        <div className={styles.field}>
          <label htmlFor="question-tags">Tags</label>
          <p id="tags-hint">Add up to five tags, separated by commas.</p>
          <input id="question-tags" placeholder="react, typescript" aria-describedby="tags-hint" aria-invalid={Boolean(errors.tags)}
            {...register("tags", { validate: value => {
              const tags = parseTags(value);
              if (tags.length > 5) return "Add at most five tags.";
              return tags.every(tag => tag.length <= 32) || "Each tag can contain up to 32 characters.";
            } })} />
          {errors.tags && <span role="alert" className={styles.error}>{errors.tags.message}</span>}
        </div>
        <div className={styles.field}>
          <label htmlFor="attachment"><Paperclip size={15} /> {question?.attachmentUrl ? "Replace attachment" : "Attach an image"} <small>Optional</small></label>
          <p id="attachment-hint">PNG, JPEG, GIF, or WebP up to 5 MB.</p>
          <input type="file" id="attachment" aria-describedby="attachment-hint" accept="image/png,image/jpeg,image/gif,image/webp"
            {...register("attachment", { validate: files => !files?.[0] || files[0].size <= 5 * 1024 * 1024 || "Choose an image smaller than 5 MB." })} />
          {errors.attachment && <span role="alert" className={styles.error}>{errors.attachment.message}</span>}
          {question?.attachmentUrl && <label className={styles.checkbox}><input type="checkbox" {...register("removeAttachment")} /> Remove the current image</label>}
        </div>
        {errors.root && <p className={styles.error} role="alert">{errors.root.message}</p>}
        <div className={styles.actions}>
          <button className={styles.primary} disabled={isSubmitting}>{isSubmitting ? "Saving…" : question ? "Save changes" : "Post question"} <ArrowRight size={15} /></button>
          <Link href={question ? `/questions/${question.id}` : "/questions"}>Cancel</Link>
        </div>
      </form>
      <aside className={styles.guidance}>
        <CircleHelp size={23} strokeWidth={1.5} aria-hidden="true" />
        <h2>What makes a good question?</h2>
        <ul>
          <li>Include the smallest code example that shows the problem.</li>
          <li>Quote the exact error and mention the versions you’re using.</li>
          <li>Tag the language or tool so the right people can find it.</li>
        </ul>
      </aside>
    </div>
  );
}
