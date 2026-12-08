import { cache } from "react";
import { AppwriteException, Query } from "node-appwrite";
import { db, StorageID, TablesID } from "../constants";
import type { Answer, Author, Comment, QuestionDetail, QuestionSummary } from "../community";
import { tablesDb, users } from "./config";
import { listCommunityRows, rowsByIds, type AnswerRow, type CommentRow, type QuestionRow, type VoteRow } from "./rows";
import { sanitizeRichText } from "./rich-text";

const byDate = (a: { $createdAt: string }, b: { $createdAt: string }) => a.$createdAt.localeCompare(b.$createdAt);
const voteValue = (vote: VoteRow) => vote.voteStatus === "upvote" ? 1 : -1;

export async function loadAuthors(ids: string[]): Promise<Map<string, Author>> {
  const unique = [...new Set(ids)];
  const authors = new Map(unique.map(id => [id, { id, name: "Former member" }]));
  for (let i = 0; i < unique.length; i += 75) {
    const batch = unique.slice(i, i + 75);
    const page = await users.list({ queries: [Query.equal("$id", batch), Query.limit(batch.length)], total: false });
    for (const user of page.users) authors.set(user.$id, { id: user.$id, name: user.name || "Community member" });
  }
  return authors;
}

async function questionMetrics(ids: string[]) {
  const [answers, votes] = await Promise.all([
    rowsByIds<AnswerRow>(TablesID.Answers, "questionId", ids, [Query.select(["$id", "questionId"])]),
    rowsByIds<VoteRow>(TablesID.Votes, "typeId", ids, [Query.equal("type", "question"), Query.select(["$id", "typeId", "voteStatus"])]),
  ]);
  const scores = new Map<string, number>();
  const counts = new Map<string, number>();
  for (const answer of answers) counts.set(answer.questionId, (counts.get(answer.questionId) ?? 0) + 1);
  for (const vote of votes) scores.set(vote.typeId, (scores.get(vote.typeId) ?? 0) + voteValue(vote));
  return { scores, counts };
}

function summary(row: QuestionRow, author: Author, score: number, answerCount: number): QuestionSummary {
  return {
    id: row.$id, createdAt: row.$createdAt, title: row.title, content: sanitizeRichText(row.content),
    tags: row.tags ?? [], author, score, answerCount, acceptedAnswerId: row.acceptedAnswerId || null,
  };
}

export async function listQuestions({ page = 1, limit = 12, search = "", tag = "", sort = "newest" }: {
  page?: number; limit?: number; search?: string; tag?: string; sort?: "newest" | "votes" | "unanswered";
} = {}): Promise<{ questions: QuestionSummary[]; total: number }> {
  const pageSize = Math.min(100, Math.max(1, Math.trunc(limit) || 12));
  const offset = Math.max(0, (Math.trunc(page) - 1) * pageSize || 0);
  const filters = [Query.orderDesc("$createdAt")];
  if (tag.trim()) filters.push(Query.contains("tags", [tag.trim().toLowerCase().slice(0, 32)]));
  if (search.trim()) {
    const term = search.trim().slice(0, 120);
    filters.push(Query.or([Query.contains("title", term), Query.contains("content", term)]));
  }
  let rows: QuestionRow[];
  let total: number;
  let metrics: Awaited<ReturnType<typeof questionMetrics>>;
  if (sort === "newest") {
    const result = await tablesDb.listRows<QuestionRow>({ databaseId: db, tableId: TablesID.Questions,
      queries: [...filters, Query.offset(offset), Query.limit(pageSize)], total: true });
    rows = result.rows;
    total = result.total;
    metrics = await questionMetrics(rows.map(row => row.$id));
  } else {
    const candidates = await listCommunityRows<QuestionRow>(TablesID.Questions, [...filters, Query.select(["$id"])]);
    metrics = await questionMetrics(candidates.map(row => row.$id));
    const ranked = sort === "unanswered" ? candidates.filter(row => !metrics.counts.has(row.$id))
      : candidates.sort((a, b) => (metrics.scores.get(b.$id) ?? 0) - (metrics.scores.get(a.$id) ?? 0));
    total = ranked.length;
    const ids = ranked.slice(offset, offset + pageSize).map(row => row.$id);
    const found = await rowsByIds<QuestionRow>(TablesID.Questions, "$id", ids);
    rows = found.sort((a, b) => ids.indexOf(a.$id) - ids.indexOf(b.$id));
  }
  const authors = await loadAuthors(rows.map(row => row.authorId));
  return { questions: rows.map(row => summary(row, authors.get(row.authorId)!, metrics.scores.get(row.$id) ?? 0, metrics.counts.get(row.$id) ?? 0)), total };
}

export const getTags = cache(async () => {
  const rows = await listCommunityRows<QuestionRow>(TablesID.Questions, [Query.select(["$id", "tags"])]);
  const counts = new Map<string, number>();
  for (const row of rows) for (const tag of new Set(row.tags ?? [])) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({name, count})).sort((a,b) => b.count - a.count || a.name.localeCompare(b.name));
});

export const getContributors = cache(async () => {
  const [questions, answers, votes] = await Promise.all([
    listCommunityRows<QuestionRow>(TablesID.Questions, [Query.select(["$id", "authorId"])]),
    listCommunityRows<AnswerRow>(TablesID.Answers, [Query.select(["$id", "authorId"])]),
    listCommunityRows<VoteRow>(TablesID.Votes, [Query.select(["$id", "type", "typeId", "voteStatus"])]),
  ]);
  const postAuthors = new Map<string,string>();
  const reputation = new Map<string,number>();
  for (const row of questions) {
    postAuthors.set("question/" + row.$id, row.authorId);
    reputation.set(row.authorId, 0);
  }
  for (const row of answers) {
    postAuthors.set("answer/" + row.$id, row.authorId);
    reputation.set(row.authorId, (reputation.get(row.authorId) ?? 0) + 1);
  }
  for (const vote of votes) {
    const id = postAuthors.get(vote.type + "/" + vote.typeId);
    if (id) reputation.set(id, (reputation.get(id) ?? 0) + voteValue(vote));
  }
  const ranked = [...reputation].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const authors = await loadAuthors(ranked.map(([id]) => id));
  return ranked.map(([id, points]) => ({...authors.get(id)!, reputation: points}));
});

export const getQuestion = cache(async (id: string, viewerId?: string): Promise<QuestionDetail | null> => {
  let question: QuestionRow;
  if (!/^[a-z\d][a-z\d._-]{0,35}$/i.test(id)) return null;
  try {
    question = await tablesDb.getRow<QuestionRow>({ databaseId: db, tableId: TablesID.Questions, rowId: id });
  } catch (error) {
    if (error instanceof AppwriteException && (error.type === "row_not_found" || error.type === "document_not_found")) return null;
    throw error;
  }
  const answers = await listCommunityRows<AnswerRow>(TablesID.Answers, [Query.equal("questionId", id)]);
  const targetIds = [id, ...answers.map(row => row.$id)];
  const [votes, comments] = await Promise.all([
    rowsByIds<VoteRow>(TablesID.Votes, "typeId", targetIds),
    rowsByIds<CommentRow>(TablesID.Comments, "typeId", targetIds),
  ]);
  const authors = await loadAuthors([question, ...answers, ...comments].map(row => row.authorId));
  function discussion(type: "question" | "answer", target: string) {
    const postVotes = votes.filter(v => v.type === type && v.typeId === target);
    const replies: Comment[] = comments.filter(c => c.type === type && c.typeId === target).sort(byDate).map(row => ({
      id: row.$id, createdAt: row.$createdAt, content: row.content, author: authors.get(row.authorId)!,
    }));
    return { score: postVotes.reduce((sum,v) => sum + voteValue(v), 0),
      viewerVote: postVotes.find(v => v.voterId === viewerId)?.voteStatus ?? null, comments: replies };
  }
  const thread = discussion("question", id);
  const replies: Answer[] = answers.sort(byDate).map(row => ({
    id: row.$id, questionId: id, createdAt: row.$createdAt, author: authors.get(row.authorId)!,
    content: sanitizeRichText(row.content), ...discussion("answer", row.$id),
  }));
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT?.replace(/\/$/, "");
  const file = question.attachments;
  return {
    ...summary(question, authors.get(question.authorId)!, thread.score, replies.length), ...thread,
    attachmentUrl: file && endpoint ? endpoint + "/storage/buckets/" + StorageID.QuestionAttachments + "/files/" + encodeURIComponent(file) + "/view?project=" + encodeURIComponent(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID ?? "") : null,
    answers: replies.sort((a,b) => Number(b.id === question.acceptedAnswerId) - Number(a.id === question.acceptedAnswerId) || b.score - a.score),
  };
});

