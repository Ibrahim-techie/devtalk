import "server-only";
import { Client, Storage, Users, TablesDB } from "node-appwrite";

export const client = new Client();
const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT;
const project = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID;
if (endpoint && project) {
  client.setEndpoint(endpoint).setProject(project).setKey(process.env.APPWRITE_API_KEY ?? "");
}

export const storage = new Storage(client);
export const tablesDb = new TablesDB(client);
export const users = new Users(client);

