import { db } from "../name";
import { tablesDb } from "./config";
import { Permission, Role, TablesDBIndexType, OrderBy } from "node-appwrite";

export default async function CreateQuestionTable() {
  const table = await tablesDb.createTable({
    databaseId: db,
    tableId: "questionTable",
    name: "questionTable",
    permissions: [Permission.read(Role.any()), Permission.create(Role.users())],
  });

  await Promise.all([
    tablesDb.createVarcharColumn({
      databaseId: db,
      tableId: "questionTable",
      key: "title",
      size: 255,
      required: true,
    }),
    tablesDb.createLongtextColumn({
      databaseId: db,
      tableId: "questionTable",
      key: "content",

      required: true,
    }),
    tablesDb.createVarcharColumn({
      databaseId: db,
      tableId: "questionTable",
      key: "authorId",
      size: 50,
      required: true,
    }),
    tablesDb.createVarcharColumn({
      databaseId: db,
      tableId: "questionTable",
      key: "tags",
      size: 255,
      array: true,
      required: false,
      xdefault: undefined,
    }),
    tablesDb.createVarcharColumn({
      databaseId: db,
      tableId: "questionTable",
      key: "attachments",
      size: 255,
      required: false,
      xdefault: undefined,
    }),
  ]);

  //create index

  await Promise.all([
    await tablesDb.createIndex({
      databaseId: db,
      tableId: "questionTable",
      key: "title_index",
      type: TablesDBIndexType.Fulltext,
      columns: ["title"],
      orders: [OrderBy.Asc],
    }),

    await tablesDb.createIndex({
      databaseId: db,
      tableId: "questionTable",
      key: "content_index",
      type: TablesDBIndexType.Fulltext,
      columns: ["content"],
      orders: [OrderBy.Asc],
    }),
  ]);

  return table;
}
