import { Client, Account, Avatars, TablesDB, Storage } from "appwrite";

export const client = new Client()
  .setEndpoint(String(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT))
  .setProject(String(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID));

export const  account = new Account(client);
export const avatars = new Avatars(client);
export const tablesDB = new TablesDB(client);
export const storage = new Storage(client);
