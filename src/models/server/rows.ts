import { Models, Query } from "node-appwrite";
import { db, TablesID } from "../constants";
import type { PostType, VoteStatus } from "../community";
import { tablesDb } from "./config";

export interface QuestionRow extends Models.Row {
  title: string;
  content: string;
  tags: string[] | null;
  authorId: string;
  acceptedAnswerId?: string | null;
  attachments: string | null;
}

export interface AnswerRow extends Models.Row {
  authorId: string;
  questionId: string;
  content: string;
}

export interface CommentRow extends Models.Row {
  authorId: string;
  type: PostType;
  typeId: string;
  content: string;
}

export interface VoteRow extends Models.Row {
  voterId: string;
  type: PostType;
  typeId: string;
  voteStatus: VoteStatus;
}

export async function listCommunityRows<Row extends Models.Row = Models.DefaultRow>(
  tableId: TablesID, queries: string[] = [], transactionId?: string,
): Promise<Row[]> {
  const result: Row[] = [];
  const pageSize = 100;
  let cursor: string | undefined;
  for (;;) {
    const pageQueries = [...queries, Query.limit(pageSize)];
    if (cursor) pageQueries.push(Query.cursorAfter(cursor));
    const { rows }: Models.RowList<Row> = await tablesDb.listRows<Row>({
      databaseId: db, tableId, queries: pageQueries, total: false, transactionId,
    });
    result.push(...rows);
    if (rows.length < pageSize) return result;
    cursor = rows[rows.length - 1].$id;
  }
}

// Keep each Appwrite filter within the query size limit even for busy threads.
export async function rowsByIds<Row extends Models.Row>(
  tableId: TablesID, key: string, ids: string[], queries: string[] = [], transactionId?: string,
): Promise<Row[]> {
  const unique = [...new Set(ids)];
  const rows: Row[] = [];
  for (let i = 0; i < unique.length; i += 75) {
    rows.push(...await listCommunityRows<Row>(tableId, [
      ...queries, Query.equal(key, unique.slice(i, i + 75)),
    ], transactionId));
  }
  return rows;
}

