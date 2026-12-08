import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { Account, AppwriteException, Client } from "node-appwrite";

export const cookieName = "devtalk-session";

export function createAccountClient() {
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT;
  const project = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID;
  if (!endpoint || !project) throw new Error("Appwrite configuration is missing.");
  return new Client().setEndpoint(endpoint).setProject(project);
}

export async function sessionAccount() {
  const secret = (await cookies()).get(cookieName)?.value;
  return secret ? new Account(createAccountClient().setSession(secret)) : null;
}

export const getCurrentUser = cache(async () => {
  const account = await sessionAccount();
  if (!account) return null;
  try {
    const user = await account.get();
    return { id: user.$id, name: user.name };
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 401) return null;
    throw error;
  }
});
