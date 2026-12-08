import "server-only";
import { AppwriteException, Query } from "node-appwrite";
import { users, tablesDb } from "@/models/server/config";
import { db, TablesID } from "@/models/constants";
import { listCommunityRows, rowsByIds, type AnswerRow, type QuestionRow, type VoteRow } from "@/models/server/rows";

export type ActivityTab = "questions" | "answers" | "votes";
export const profilePageSize = 12;

export async function getMember(id: string) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,35}$/.test(id)) return null;
  try {
    const user = await users.get({ userId: id });
    return { name: user.name, joined: user.$createdAt };
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) return null;
    throw error;
  }
}

async function reputationFromPosts(questions: QuestionRow[], answers: AnswerRow[]) {
  const [questionVotes, answerVotes] = await Promise.all([
    rowsByIds<VoteRow>(TablesID.Votes, "typeId", questions.map(q => q.$id), [Query.equal("type", "question"), Query.select(["$id", "voteStatus"])]),
    rowsByIds<VoteRow>(TablesID.Votes, "typeId", answers.map(a => a.$id), [Query.equal("type", "answer"), Query.select(["$id", "voteStatus"])]),
  ]);
  return [...questionVotes, ...answerVotes].reduce((rep, vote) => rep + (vote.voteStatus === "upvote" ? 1 : -1), answers.length);
}

interface ActivityItem {
  id: string;
  title: string;
  href?: string;
  date: string;
  label: string;
}

function questionHref(id: string, answerId?: string) {
  return "/questions/" + encodeURIComponent(id) + (answerId ? "#answer-" + encodeURIComponent(answerId) : "");
}

async function titlesFor(questionIds: string[]) {
  const questions = await rowsByIds<QuestionRow>(TablesID.Questions, "$id", questionIds, [Query.select(["$id", "title"])]);
  return new Map(questions.map(q => [q.$id, q.title]));
}

async function answerItems(answers: AnswerRow[]): Promise<ActivityItem[]> {
  const titles = await titlesFor(answers.map(a => a.questionId));
  return answers.map(answer => ({
    id: answer.$id,
    date: answer.$createdAt,
    label: "Answered",
    title: titles.get(answer.questionId) ?? "Deleted question",
    href: titles.has(answer.questionId) ? questionHref(answer.questionId, answer.$id) : undefined,
  }));
}

async function voteItems(votes: VoteRow[]): Promise<ActivityItem[]> {
  const answers = await rowsByIds<AnswerRow>(TablesID.Answers, "$id", votes.filter(v => v.type === "answer").map(v => v.typeId),
    [Query.select(["$id", "questionId"])]);
  const parents = new Map(answers.map(a => [a.$id, a.questionId]));
  const questionIds = (vote: VoteRow) => vote.type === "question" ? vote.typeId : parents.get(vote.typeId);
  const titles = await titlesFor(votes.flatMap(vote => questionIds(vote) ?? []));
  return votes.map(vote => {
    const id = questionIds(vote);
    const title = id && titles.get(id);
    return {
      id: vote.$id, date: vote.$updatedAt,
      label: (vote.voteStatus === "upvote" ? "Upvoted " : "Downvoted ") + vote.type,
      title: title || "Deleted post",
      href: id && title ? questionHref(id, vote.type === "answer" ? vote.typeId : undefined) : undefined,
    };
  });
}

export async function getProfileActivity(userId: string, tab: ActivityTab, requestedPage: number) {
  const author = Query.equal("authorId", userId);
  const voter = Query.equal("voterId", userId);
  const [questions, answers, voteCount] = await Promise.all([
    listCommunityRows<QuestionRow>(TablesID.Questions, [author, Query.orderDesc("$createdAt"), Query.select(["$id", "$createdAt", "title"])]),
    listCommunityRows<AnswerRow>(TablesID.Answers, [author, Query.orderDesc("$createdAt"), Query.select(["$id", "$createdAt", "questionId"])]),
    tablesDb.listRows({ databaseId: db, tableId: TablesID.Votes, queries: [voter, Query.limit(1), Query.select(["$id"])], total: true }),
  ]);
  const counts = { questions: questions.length, answers: answers.length, votes: voteCount.total };
  const pages = Math.max(1, Math.ceil(counts[tab] / profilePageSize));
  const page = Math.min(requestedPage, pages);
  const start = (page - 1) * profilePageSize;
  const end = start + profilePageSize;

  async function getItems(): Promise<ActivityItem[]> {
    if (tab === "questions") return questions.slice(start, end).map(question => ({
      id: question.$id, date: question.$createdAt, label: "Asked",
      title: question.title, href: questionHref(question.$id),
    }));
    if (tab === "answers") return answerItems(answers.slice(start, end));
    const votes = await tablesDb.listRows<VoteRow>({ databaseId: db, tableId: TablesID.Votes,
      queries: [voter, Query.orderDesc("$updatedAt"), Query.offset(start), Query.limit(profilePageSize)], total: false });
    return voteItems(votes.rows);
  }
  const [reputation, items] = await Promise.all([reputationFromPosts(questions, answers), getItems()]);
  return { reputation, items, counts, page, pages };
}
