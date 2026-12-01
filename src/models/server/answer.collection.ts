import { db, TablesID } from "../constants";
import { tablesDb } from "./config";
import { Permission, Role } from "node-appwrite";

const permission = [
  Permission.read(Role.any()),
  Permission.create(Role.users()),
];
export default async function createAnswerTable() {
  try {
    const answerTable = await tablesDb.createTable({
      databaseId: db,
      tableId: TablesID.Answers,
      name: "Answers",
      permissions: permission,
    });

    //create columns

    Promise.all([
      await tablesDb.createLongtextColumn({
        databaseId: db,
        tableId: TablesID.Answers,
        key: "content",
        required: true,
      }),

      await tablesDb.createVarcharColumn({
        databaseId: db,
        tableId: TablesID.Answers,
        key: "authorId",
        size: 50,
        required: true,
      }),

      await tablesDb.createVarcharColumn({
        databaseId: db,
        tableId: TablesID.Answers,
        key: "questionId",
        size: 50,
        required: true,
      }),
    ]);

    console.log("Answer table created successfully.", answerTable);
    return answerTable;
  } catch (err) {
    if (process.env.NODE_ENV === "development") {
      console.error("Error creating answer table:", err);
    }
    console.log("Error creating answer table:");
    throw err;
  }
}
