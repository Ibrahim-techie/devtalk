"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { updateDisplayName } from "./actions";
import styles from "@/components/auth/accounts.module.css";

export function ProfileForm({ user }: { user: { id: string; name: string } }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ defaultValues: { name: user.name } });
  const [error, setError] = useState("");
  const router = useRouter();
  const back = "/users/" + encodeURIComponent(user.id);

  async function save({ name }: { name: string }) {
    setError("");
    try {
      const result = await updateDisplayName(user.id, name);
      if (result.error) setError(result.error);
      else {
        router.replace(back);
        router.refresh();
      }
    } catch {
      setError("The request didn’t complete. Please try again.");
    }
  }
  return <section className={styles.authSection}><div className={styles.authCard}>
    <h1>Edit profile</h1>
    <form className={styles.form} onSubmit={handleSubmit(save)}>
      <div><label htmlFor="display-name">Display name</label>
      <input id="display-name" maxLength={100} autoComplete="nickname" aria-invalid={!!errors.name}
        {...register("name", { validate: value => value.trim().length >= 2 || "Enter at least 2 characters." })} />
      {errors.name && <p className={styles.error} role="alert">{errors.name.message}</p>}</div>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <button className={styles.primary} disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save changes"}</button>
      <Link className={styles.secondary} href={back}>Cancel</Link>
    </form>
  </div></section>;
}
