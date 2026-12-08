"use server";

import { AppwriteException } from "node-appwrite";
import { revalidatePath } from "next/cache";
import { getCurrentUser, sessionAccount } from "@/lib/session";

export async function updateDisplayName(userId: string, value: string) {
  const name = typeof value === "string" ? value.trim() : "";
  if (name.length < 2 || name.length > 100) return { error: "Choose a name between 2 and 100 characters." };
  const [user, account] = await Promise.all([getCurrentUser(), sessionAccount()]);
  if (!account || user?.id !== userId) return { error: "Sign in to your account to edit your profile." };
  try {
    await account.updateName({ name });
    revalidatePath("/users/" + user.id);
    return { error: null };
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 400) return { error: error.message };
    return { error: "DevTalk couldn’t save the display name. Try again shortly." };
  }
}
