import { setTimeout as delay } from "node:timers/promises";
import { AppwriteException, Client, Permission, Query, Role, Storage, TablesDB, TablesDBIndexType } from "node-appwrite";
import { db as databaseId, TablesID, StorageID } from "../src/models/constants.ts";

for (const name of ["NEXT_PUBLIC_APPWRITE_ENDPOINT", "NEXT_PUBLIC_APPWRITE_PROJECT_ID", "APPWRITE_API_KEY"]) {
  if (!process.env[name]) throw new Error("Missing environment setting: " + name);
}
const client = new Client().setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT)
  .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID).setKey(process.env.APPWRITE_API_KEY);
const tables = new TablesDB(client);
const storage = new Storage(client);

async function getOrCreate(get, create) {
  try { return await get(); }
  catch (error) {
    if (!(error instanceof AppwriteException) || error.code !== 404) throw error;
    try { return await create(); }
    catch (conflict) {
      if (!(conflict instanceof AppwriteException) || conflict.code !== 409) throw conflict;
      return get();
    }
  }
}

async function ready(get, name) {
  for (let i = 0; i < 120; i++) {
    const resource = await get();
    if (resource.status === "available") return;
    if (["failed", "stuck"].includes(resource.status)) throw new Error(name + ": " + (resource.error || resource.status));
    await delay(1000);
  }
  throw new Error("Timed out waiting for " + name + ". Run setup again to resume.");
}

const varchar = (key, size, required = true, array = false) => ["createVarcharColumn", {key, size, required, array}];
const content = ["createLongtextColumn", {key: "content", required: true}];
const choice = (key, elements) => ["createEnumColumn", {key, elements, required: true}];
const author = varchar("authorId", 50);
const target = [choice("type", ["question", "answer"]), varchar("typeId", 50)];
const schema = [
  [TablesID.Questions, "Questions", [varchar("title", 255), content, author, varchar("tags", 255, false, true), varchar("attachments", 255, false), varchar("acceptedAnswerId", 50, false), varchar("activityToken", 50, false)],
    [["author_lookup", ["authorId"]], ["tags_lookup", ["tags"]]]],
  [TablesID.Answers, "Answers", [content, author, varchar("questionId", 50)], [["author_lookup", ["authorId"]], ["question_lookup", ["questionId"]]]],
  [TablesID.Comments, "Comments", [content, author, ...target], [["target_lookup", ["typeId", "type"]]]],
  [TablesID.Votes, "Votes", [...target, choice("voteStatus", ["upvote", "downvote"]), varchar("voterId", 50)],
    [["target_lookup", ["typeId", "type"]], ["voter_lookup", ["voterId"]]]],
];

await getOrCreate(() => tables.get({databaseId}), () => tables.create({databaseId, name: "DevTalk"}));
for (const [tableId, name, columns, indexes] of schema) {
  const base = {databaseId, tableId};
  const table = await getOrCreate(() => tables.getTable(base), () => tables.createTable({...base, name, permissions: [], rowSecurity: false}));
  // All row access goes through the application. This also closes legacy client-side write permissions.
  if (table.$permissions.length || table.rowSecurity) {
    await tables.updateTable({...base, permissions: [], rowSecurity: false});
  }
  for (const [method, options] of columns) {
    const get = () => tables.getColumn({...base, key: options.key});
    await getOrCreate(get, () => tables[method]({...base, ...options}));
    await ready(get, tableId + "." + options.key);
  }
  const existing = await tables.listIndexes({...base, queries: [Query.limit(100)]});
  for (const [key, fields] of indexes) {
    if (!existing.indexes.some(index => index.key === key)) {
      await tables.createIndex({...base, key, type: TablesDBIndexType.Key, columns: fields});
    }
    await ready(() => tables.getIndex({...base, key}), key);
  }
  console.log(name + " ready");
}
const bucket = {bucketId: StorageID.QuestionAttachments, name: "Question attachments",
  permissions: [Permission.read(Role.any())], fileSecurity: false, maximumFileSize: 5 * 1024 * 1024,
  allowedFileExtensions: ["jpg", "jpeg", "png", "gif", "webp"]};
await getOrCreate(() => storage.getBucket({bucketId: bucket.bucketId}), () => storage.createBucket(bucket));
await storage.updateBucket(bucket);
console.log("Attachment storage ready");

