import { db, TablesID } from "../constants";
import { tablesDb } from "./config";
import { Permission, Role } from "node-appwrite";

const permission = [
  Permission.read(Role.any()),
  Permission.create(Role.users()),
];
export default async function createCommentTable() {
  try {
    const commentTable = await tablesDb.createTable({
      databaseId: db,
      tableId: TablesID.Comments,
      name: "Comments",
      permissions: permission,
    });

    //create columns

   await Promise.all([
       tablesDb.createLongtextColumn({
        databaseId: db,
        tableId: TablesID.Comments,
        key: "content",
        required: true,
      }),

      tablesDb.createEnumColumn({
        databaseId: db,
        tableId: TablesID.Comments,
        key: "type",
        required: true,
        elements: ["question", "answer"],
      }),

      tablesDb.createVarcharColumn({
        databaseId: db,
        tableId: TablesID.Comments,
        key: "typeId",
        required: true,
        size: 50,
      }),

     tablesDb.createVarcharColumn({
        databaseId: db,
        tableId: TablesID.Comments,
        key: "authorId",
        required: true,
        size: 50,
      }),
    ]);

    console.log("Comment table created successfully:", commentTable);
    return commentTable;
  } catch (err) {
    if (process.env.NODE_ENV === "development") {
      console.error("Error creating comment table:", err);
    }

    console.log("Error creating comment table:");
    throw err;
  }
};
