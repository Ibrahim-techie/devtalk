"use client";

import { Editor } from "@tinymce/tinymce-react";
import { useId, useState } from "react";
import { useController, type FieldPath, type FieldValues, type UseControllerProps } from "react-hook-form";
import styles from "./RTE.module.css";

interface RTEProps<T extends FieldValues, Name extends FieldPath<T>> extends UseControllerProps<T, Name> {
  label?: string;
  description?: string;
  height?: number;
  onClick?: () => void;
}

export default function RTE<T extends FieldValues, Name extends FieldPath<T>>({
  label, description, height = 340, onClick, ...controller
}: RTEProps<T, Name>) {
  const { field, fieldState } = useController(controller);
  const id = useId();
  const apiKey = process.env.NEXT_PUBLIC_TINYMCE_API_KEY;
  const [source, setSource] = useState(!apiKey);
  const [loadFailed, setLoadFailed] = useState(false);
  const fallback = source || loadFailed;
  const error = fieldState.error?.message;

  return (
    <div className={styles.field}>
      <div className={styles.heading}>
        <label id={`${id}-label`} htmlFor={id}>{label ?? field.name}</label>
        {apiKey && !loadFailed && (
          <button type="button" disabled={field.disabled} onClick={() => setSource(!source)}>
            {source ? "Use rich text" : "Edit HTML"}
          </button>
        )}
      </div>
      {description && <p id={`${id}-hint`}>{description}</p>}
      {loadFailed && <p role="status">The rich text editor could not load. You can still write in the text box.</p>}
      {fallback ? (
        <textarea
          {...field}
          id={id}
          value={field.value ?? ""}
          aria-invalid={fieldState.invalid}
          aria-describedby={[description && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined}
          style={{ minHeight: height }}
          onClick={onClick}
        />
      ) : (
        <Editor
          id={id}
          apiKey={apiKey}
          textareaName={field.name}
          disabled={field.disabled}
          value={field.value ?? ""}
          onEditorChange={field.onChange}
          onBlur={field.onBlur}
          onClick={onClick}
          onScriptsLoadError={() => setLoadFailed(true)}
          onInit={(_, editor) => {
            field.ref({ focus: () => editor.focus() });
            editor.getBody().setAttribute("aria-label", label ?? field.name);
          }}
          init={{
            height, menubar: false, branding: false, promotion: false,
            plugins: "lists link codesample wordcount",
            toolbar: "undo redo | blocks | bold italic | bullist numlist | link blockquote codesample",
            block_formats: "Paragraph=p;Heading=h3;Code block=pre",
            content_style: "body {font: 16px/1.65 system-ui,sans-serif; color:#22251f; margin:16px} pre, code {font-family:monospace}",
          }}
        />
      )}
      {error && <p id={`${id}-error`} role="alert" className={styles.error}>{error}</p>}
    </div>
  );
}
