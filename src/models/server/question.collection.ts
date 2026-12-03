import { db, TablesID } from "../constants";
import { tablesDb } from "./config";
import { Permission, Role, TablesDBIndexType, OrderBy } from "node-appwrite";

const permission = [
  Permission.read(Role.any()),
  Permission.create(Role.users()),
];

export default async function createQuestionTable() {
  try {
    const table = await tablesDb.createTable({
      databaseId: db,
      tableId: TablesID.Questions,
      name: "Questions",
      permissions: permission,
    });

    await Promise.all([
      tablesDb.createVarcharColumn({
        databaseId: db,
        tableId: TablesID.Questions,
        key: "title",
        size: 255,
        required: true,
      }),
      tablesDb.createLongtextColumn({
        databaseId: db,
        tableId: TablesID.Questions,
        key: "content",

        required: true,
      }),
      tablesDb.createVarcharColumn({
        databaseId: db,
        tableId: TablesID.Questions,
        key: "authorId",
        size: 50,
        required: true,
      }),
      tablesDb.createVarcharColumn({
        databaseId: db,
        tableId: TablesID.Questions,
        key: "tags",
        size: 255,
        array: true,
        required: false,
        xdefault: undefined,
      }),
      tablesDb.createVarcharColumn({
        databaseId: db,
        tableId: TablesID.Questions,
        key: "attachments",
        size: 255,
        required: false,
        xdefault: undefined,
      }),
    ]);

    //create index
// await new Promise((resolve) => setTimeout(resolve, 5000));
//     await Promise.all([
//        tablesDb.createIndex({
//         databaseId: db,
//         tableId: TablesID.Questions,
//         key: "title_index",
//         type: TablesDBIndexType.Fulltext,
//         columns: ["title"],
//         orders: [OrderBy.Asc],
//       }),

//       tablesDb.createIndex({
//         databaseId: db,
//         tableId: TablesID.Questions,
//         key: "content_index",
//         type: TablesDBIndexType.Fulltext,
//         columns: ["content"],
//         orders: [OrderBy.Asc],
//       }),
//     ]);

    console.log("Question table created successfully:", table);
    return table;
  } catch (err) {
    if (process.env.NODE_ENV === "development") {
      console.error("Error creating question table:", err);
    }
    console.log("Error creating question table:");
    throw err;
  }
}
