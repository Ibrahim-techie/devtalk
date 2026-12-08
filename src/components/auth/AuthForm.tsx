"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ArrowRight, Code2 } from "lucide-react";
import { authenticate } from "@/app/(auth)/actions";
import styles from "./accounts.module.css";

interface Fields {
  name: string;
  email: string;
  password: string;
}

export function AuthForm({ mode, destination }: { mode: "register" | "login"; destination: string }) {
  const creating = mode === "register";
  const router = useRouter();
  const [serviceError, setServiceError] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Fields>();
  const alternate = creating ? "/login" : "/register";
  const continueQuery = destination === "/" ? "" : "?next=" + encodeURIComponent(destination);

  async function submit(values: Fields) {
    setServiceError("");
    try {
      const result = await authenticate(mode, values);
      if (result.error) setServiceError(result.error);
      else {
        router.replace(destination);
        router.refresh();
      }
    } catch {
      setServiceError("The request didn’t complete. Please try again.");
    }
  }

  return (
    <section className={styles.authSection}>
      <div className={styles.authCard}>
        <span className={styles.brandIcon}><Code2 size={25} aria-hidden="true" /></span>
        <h1>{creating ? "Join DevTalk" : "Welcome back"}</h1>
        <p className={styles.subtitle}>{creating ? "Create an account to ask questions and share what you know." : "Sign in to continue the conversation."}</p>
        <form onSubmit={handleSubmit(submit)} noValidate className={styles.form}>
          {creating && <div>
            <label htmlFor="name">Display name</label>
            <input id="name" autoComplete="nickname" maxLength={100} aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined}
              {...register("name", { validate: value => value.trim().length >= 2 || "Enter at least 2 characters." })} />
            {errors.name && <p id="name-error" className={styles.error}>{errors.name.message}</p>}
          </div>}
          <div>
            <label htmlFor="email">Email address</label>
            <input id="email" type="email" autoComplete="email" placeholder="you@example.com" maxLength={320}
              aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined}
              {...register("email", { required: "Enter your email address.", pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Enter a valid email address." } })} />
            {errors.email && <p id="email-error" className={styles.error}>{errors.email.message}</p>}
          </div>
          <div>
            <label htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete={creating ? "new-password" : "current-password"} maxLength={256}
              aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : creating ? "password-hint" : undefined}
              {...register("password", { required: "Enter your password.", minLength: { value: creating ? 8 : 1, message: "Use at least 8 characters." } })} />
            {errors.password ? <p id="password-error" className={styles.error}>{errors.password.message}</p> :
              creating && <p id="password-hint" className={styles.hint}>Use at least 8 characters.</p>}
          </div>
          {serviceError && <p role="alert" className={styles.error}>{serviceError}</p>}
          <button type="submit" className={styles.primary} disabled={isSubmitting}>
            {isSubmitting ? "Please wait…" : creating ? "Create account" : "Sign in"} <ArrowRight size={16} />
          </button>
        </form>
        <p className={styles.switchMode}>
          {creating ? "Already a member?" : "New to DevTalk?"}{" "}
          <Link href={alternate + continueQuery}>{creating ? "Sign in" : "Create an account"}</Link>
        </p>
      </div>
    </section>
  );
}
