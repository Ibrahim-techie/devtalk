import { ID, Query } from "node-appwrite";
import { db, TablesID } from "../constants";
import type { PostType } from "../community";
import { tablesDb } from "./config";
import type { AnswerRow, QuestionRow } from "./rows";
import { listCommunityRows } from "./rows";

export const record = (tableId: TablesID, rowId: string, transactionId?: string) => ({
  databaseId: db, tableId, rowId, transactionId,
});

export async function inTransaction<T>(work: (id: string) => Promise<T>): Promise<T> {
  const { $id } = await tablesDb.createTransaction({ttl: 120});
  try {
    const result = await work($id);
    await tablesDb.updateTransaction({transactionId: $id, commit: true});
    return result;
  } catch (error) {
    await tablesDb.updateTransaction({transactionId: $id, rollback: true}).catch(() => {});
    throw error;
  }
}

// Stage a write on the parent first. A concurrent deletion or edit then conflicts on
// commit, so a new comment, vote or answer cannot be left beneath a deleted post.
export async function lockQuestion(id: string, tx: string) {
  return tablesDb.updateRow<QuestionRow & {activityToken: string}>({
    ...record(TablesID.Questions, id, tx), data: {activityToken: ID.unique()},
  });
}

export async function lockTarget(type: PostType, id: string, tx: string) {
  if (type === "question") return lockQuestion(id, tx);
  const readAnswer = () => tablesDb.getRow<AnswerRow>(record(TablesID.Answers, id, tx));
  const answer = await readAnswer();
  await lockQuestion(answer.questionId, tx);
  return readAnswer();
}

export async function removeDiscussion(type: PostType, ids: string[], tx: string) {
  for (let i = 0; i < ids.length; i += 75) {
    const queries = [Query.equal("type", type), Query.equal("typeId", ids.slice(i, i + 75))];
    for (const tableId of [TablesID.Votes, TablesID.Comments]) {
      // Bulk endpoints may impose a default limit. Delete explicit, bounded sets of matching IDs.
      const rows = await listCommunityRows(tableId, [...queries, Query.select(["$id"])], tx);
      await removeRows(tableId, rows.map(row => row.$id), tx);
    }
  }
}

export async function removeRows(tableId: TablesID, ids: string[], tx: string) {
  for (let i = 0; i < ids.length; i += 75) {
    const batch = ids.slice(i, i + 75);
    await tablesDb.deleteRows({databaseId: db, tableId, transactionId: tx,
      queries: [Query.equal("$id", batch), Query.limit(batch.length)]});
  }
}

