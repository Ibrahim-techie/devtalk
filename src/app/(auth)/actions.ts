"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Account, AppwriteException, ID } from "node-appwrite";
import { cookieName, createAccountClient, sessionAccount } from "@/lib/session";

interface Credentials {
  name?: string;
  email: string;
  password: string;
}

async function startSession(email: string, password: string) {
  const key = process.env.APPWRITE_API_KEY;
  if (!key) throw new Error("Appwrite session credentials are missing.");
  const account = new Account(createAccountClient().setKey(key));
  const session = await account.createEmailPasswordSession({ email, password });
  if (!session.secret) throw new Error("Appwrite did not return a session secret.");
  (await cookies()).set(cookieName, session.secret, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: new Date(session.expire),
    path: "/",
  });
}

export async function authenticate(mode: "login" | "register", data: Credentials) {
  const email = typeof data?.email === "string" ? data.email.trim() : "";
  const password = data?.password;
  if (!email || email.length > 320 || typeof password !== "string" || !password || password.length > 256) {
    return { error: "Enter a valid email address and password." };
  }

  let created = false;
  try {
    if (mode === "register") {
      const name = typeof data.name === "string" ? data.name.trim() : "";
      if (name.length < 2 || name.length > 100 || password.length < 8) {
        return { error: "Use a name of 2–100 characters and a password of at least 8 characters." };
      }
      await new Account(createAccountClient()).create({ userId: ID.unique(), name, email, password });
      created = true;
    }
    await startSession(email, password);
    return { error: null };
  } catch (error) {
    if (created) return { error: "Your account was created. Sign in to continue." };
    if (error instanceof AppwriteException) {
      if (error.code === 401) return { error: "Check your email address and password and try again." };
      if (error.code === 409) return { error: "An account already uses this email address. Try signing in." };
      if (error.code === 400 || error.code === 429) return { error: error.message };
    }
    return { error: "DevTalk couldn’t reach the account service. Please try again shortly." };
  }
}

export async function signOut() {
  const account = await sessionAccount();
  if (account) {
    try {
      await account.deleteSession({ sessionId: "current" });
    } catch (error) {
      if (!(error instanceof AppwriteException && error.code === 401)) throw error;
    }
  }
  (await cookies()).delete(cookieName);
  redirect("/");
}
