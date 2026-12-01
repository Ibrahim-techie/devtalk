import { Client, Storage, Avatars, Users,TablesDB } from "node-appwrite";

export const client = new Client()
  .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!)
  .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID!)
  .setKey(process.env.APPWRITE_API_KEY!);

export const storage = new Storage(client);
export const avatars = new Avatars(client);
export const tablesDb = new TablesDB(client);
export const users = new Users(client);
