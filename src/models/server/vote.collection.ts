import { db, TablesID } from "../constants";
import { tablesDb } from "./config";
import { Permission, Role } from "node-appwrite";

const permission = [
  Permission.read(Role.any()),
  Permission.create(Role.users()),
];
export default async function createVoteTable() {
  try {
    const table = await tablesDb.createTable({
      databaseId: db,
      tableId: TablesID.Votes,
      name: "Votes",
      permissions: permission,
    });

    //create columns
    await Promise.all([
      await tablesDb.createEnumColumn({
        databaseId: db,
        tableId: TablesID.Votes,
        key: "type",
        required: true,
        elements: ["question", "answer"],
      }),

      await tablesDb.createVarcharColumn({
        databaseId: db,
        tableId: TablesID.Votes,
        key: "typeId",
        size: 50,
        required: true,
      }),

      await tablesDb.createEnumColumn({
        databaseId: db,
        tableId: TablesID.Votes,
        key: "voteStatus",
        required: true,
        elements: ["upvote", "downvote"],
      }),

      await tablesDb.createVarcharColumn({
        databaseId: db,
        tableId: TablesID.Votes,
        key: "voterId",
        size: 50,
        required: true,
      }),
    ]);
    console.log("Vote table created successfully", table);
    return table;
  } catch (err) {
    if (process.env.NODE_ENV === "development") {
      console.error("Error creating vote table:", err);
    }

    console.log("Error creating vote table:");

    throw err;
  }
}
