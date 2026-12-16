"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useController, useForm, useWatch } from "react-hook-form";
import {
  ArrowUpRight, Braces, Check, CodeXml, FileImage,
  Hash, ImagePlus, Lightbulb, ListChecks, X,
} from "lucide-react";
import { ShimmerButton, ShineBorder } from "@/components/magicui/accents";
import RTE from "@/components/ui/RTE";
import type { QuestionDetail } from "@/models/community";
import { requiredContent, submitRequest } from "./request";
import styles from "./QuestionForm.module.css";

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

function QuestionGuide() {
  return (
    <aside className={styles.guide} aria-labelledby="question-guide">
      <ShineBorder />
      <div className={styles.guideIllustration} aria-hidden="true">
        <div className={styles.terminal}>
          <div className={styles.terminalBar}><i /><i /><i /></div>
          <div className={styles.terminalCode}>
            <CodeXml size={24} strokeWidth={2} />
            <div><i /><i /><i /></div>
          </div>
        </div>
        <span className={styles.checkTile}><Check size={20} strokeWidth={3} /></span>
      </div>
      <div className={styles.guideBody}>
        <h2 id="question-guide">Writing a good question</h2>
        <ul>
          <li><Lightbulb /><span>Describe what you expected and what happened instead.</span></li>
          <li><Braces /><span>Include a small code sample and the exact error message.</span></li>
          <li><ListChecks /><span>Share what you’ve tried and the versions you’re using.</span></li>
        </ul>
      </div>
    </aside>
  );
}

export default function QuestionForm({ question }: {
  question?: Pick<QuestionDetail, "id" | "title" | "content" | "tags" | "attachmentUrl">;
}) {
  const router = useRouter();
  const {
    control, register, handleSubmit, setError, resetField,
    formState: { errors, isSubmitting },
  } = useForm<Fields>({
    defaultValues: {
      title: question?.title ?? "",
      content: question?.content ?? "",
      tags: question?.tags.length ? question.tags.join(",") + "," : "",
      removeAttachment: false,
    },
  });
  const title = useWatch({ control, name: "title" });
  const selectedFile = useWatch({ control, name: "attachment" })?.[0];
  const { field: tagField } = useController({
    control,
    name: "tags",
    rules: {
      validate: value => {
        const tags = parseTags(value);
        if (tags.length > 5) return "Choose up to five tags.";
        return tags.every(tag => tag.length <= 32) || "Keep each tag to 32 characters or fewer.";
      },
    },
  });
  const tagParts = tagField.value.split(",");
  const draft = tagParts.pop() ?? "";
  const tags = parseTags(tagParts.join(","));
  function updateTags(committed: string[], pending = "") {
    tagField.onChange([...committed, pending].join(","));
  }
  function commitDraft() {
    updateTags(parseTags(tagField.value));
  }

  const submit = handleSubmit(async values => {
    const data = new FormData();
    data.set("title", values.title.trim());
    data.set("content", values.content);
    data.set("tags", JSON.stringify(parseTags(values.tags)));
    const file = values.attachment?.[0];
    if (file) data.set("attachment", file);
    else if (values.removeAttachment) data.set("removeAttachment", "true");
    try {
      const result = await submitRequest(
        question ? `/api/questions/${question.id}` : "/api/questions",
        question ? "PATCH" : "POST",
        data,
      );
      router.push(`/questions/${result.id}`);
      router.refresh();
    } catch (error) {
      setError("root", { message: error instanceof Error ? error.message : "Unable to save this question." });
    }
  });

  return (
    <>
      <header className={styles.heading}>
        <h1>{question ? "Edit question" : "Ask a question"}</h1>
        <p>{question ? "Update the details, tags, or image in your post." : "Share the problem you’re working on with the DevTalk community."}</p>
      </header>
      <div className={styles.layout}>
        <form className={styles.form} onSubmit={submit} noValidate>
          <section className={styles.section} aria-labelledby="question-title-label">
            <div className={styles.labelRow}>
              <label id="question-title-label" htmlFor="question-title">Title</label>
              <span className={styles.count} aria-hidden="true">{title.length} / 200</span>
            </div>
            <p className={styles.hint} id="title-hint">Summarize your problem in one sentence.</p>
            <input
              className={styles.input} id="question-title" maxLength={200}
              placeholder="e.g. Why does my React effect run twice?"
              aria-required="true" aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? "title-hint title-error" : "title-hint"}
              {...register("title", { validate: value => value.trim().length >= 5 || "Use at least 5 characters in your title." })}
            />
            {errors.title && <p id="title-error" className={styles.error} role="alert">{errors.title.message}</p>}
          </section>

          <div className={styles.section}>
            <RTE
              name="content" control={control} label="Question details" height={280}
              rules={{ validate: requiredContent }}
              description="Include the context, relevant code, and anything you’ve already tried."
            />
          </div>

          <section className={styles.section} aria-labelledby="tags-label">
            <div className={styles.labelRow}>
              <label htmlFor="question-tags" id="tags-label">Tags</label>
              <span className={styles.count} aria-hidden="true">{parseTags(tagField.value).length} / 5</span>
            </div>
            <p id="tags-hint" className={styles.hint}>Add up to five topics. Press Enter or separate them with commas.</p>
            <div className={styles.tagInput} data-invalid={Boolean(errors.tags)}>
              <Hash className={styles.tagIcon} size={16} aria-hidden="true" />
              {tags.map(tag => (
                <span key={tag} className={styles.chip}>
                  {tag}
                  <button type="button" aria-label={`Remove tag ${tag}`} onClick={() => updateTags(tags.filter(t => t !== tag), draft)}>
                    <X size={13} aria-hidden="true" />
                  </button>
                </span>
              ))}
              <input
                id="question-tags" name={tagField.name} ref={tagField.ref} value={draft}
                placeholder={tags.length ? "Add another tag" : "react, typescript"}
                aria-invalid={Boolean(errors.tags)}
                aria-describedby={errors.tags ? "tags-hint tags-error" : "tags-hint"}
                onChange={event => updateTags(tags, event.target.value)}
                onBlur={() => { commitDraft(); tagField.onBlur(); }}
                onKeyDown={event => {
                  if (event.nativeEvent.isComposing) return;
                  if (event.key === "Enter") {
                    event.preventDefault();
                    commitDraft();
                  } else if (event.key === "Backspace" && !draft && tags.length) {
                    updateTags(tags.slice(0, -1), tags[tags.length - 1]);
                    event.preventDefault();
                  }
                }}
              />
            </div>
            {errors.tags && <p id="tags-error" className={styles.error} role="alert">{errors.tags.message}</p>}
          </section>

          <section className={styles.section} aria-labelledby="attachment-label">
            <div className={styles.labelRow}>
              <label htmlFor="attachment" id="attachment-label">{question?.attachmentUrl ? "Replace attachment" : "Attach an image"}</label>
              <span className={styles.optional}>Optional</span>
            </div>
            <div className={styles.upload} data-invalid={Boolean(errors.attachment)}>
              <span className={styles.uploadIcon} aria-hidden="true">{selectedFile ? <FileImage size={22} /> : <ImagePlus size={22} />}</span>
              <div className={styles.fileText}>
                <strong>{selectedFile ? selectedFile.name : "Choose an image or drop it here"}</strong>
                <span id="attachment-hint">PNG, JPEG, GIF, or WebP · up to 5 MB</span>
              </div>
              <input
                id="attachment" type="file" accept="image/png,image/jpeg,image/gif,image/webp"
                aria-invalid={Boolean(errors.attachment)}
                aria-describedby={errors.attachment ? "attachment-hint attachment-error" : "attachment-hint"}
                {...register("attachment", { validate: files => !files?.[0] || files[0].size <= 5 * 1024 * 1024 || "Choose an image up to 5 MB." })}
              />
            </div>
            {selectedFile && <button className={styles.clearFile} type="button" onClick={() => resetField("attachment")}>Clear selected image</button>}
            {errors.attachment && <p id="attachment-error" className={styles.error} role="alert">{errors.attachment.message}</p>}
            {question?.attachmentUrl && !selectedFile && (
              <div className={styles.currentFile}>
                <a href={question.attachmentUrl} target="_blank" rel="noreferrer">View current image <ArrowUpRight size={14} /></a>
                <label><input type="checkbox" {...register("removeAttachment")} /> Remove current image</label>
              </div>
            )}
          </section>

          <div className={styles.footer}>
            {errors.root && <p className={styles.error} role="alert">{errors.root.message}</p>}
            <div className={styles.actions}>
              <ShimmerButton type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving…" : question ? "Save changes" : "Post question"} <ArrowUpRight size={17} aria-hidden="true" />
              </ShimmerButton>
              <Link href={question ? `/questions/${question.id}` : "/questions"}>Cancel</Link>
            </div>
          </div>
        </form>
        <QuestionGuide />
      </div>
    </>
  );
}
