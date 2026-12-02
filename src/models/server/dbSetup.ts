import { db } from "../constants";
import createQuestionTable from "./question.collection";
import createAnswerTable from "./answer.collection";
import createVoteTable from "./vote.collection";
import createCommentCollection from "./comment.collection";
import { tablesDb } from "./config";
import { createAppDatabase } from "./db";
export default async function getOrCreateDB() {
  try {
    await tablesDb.get({
      databaseId: db,
    });

    console.log("Database already exists");
  } catch {
    console.log("Creating database...");

    await createAppDatabase();

    await Promise.all([
      createQuestionTable(),
      createAnswerTable(),
      createVoteTable(),
      createCommentCollection(),
    ]);

    console.log("Database setup completed");
  }

  return tablesDb.get({
    databaseId: db,
  });
}

