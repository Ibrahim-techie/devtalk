import { tablesDb } from "./config";
import { db } from "../constants";

export async function createAppDatabase() {
  try {
     await tablesDb.create({
      databaseId: db,
      name: "DevTalk",
    });
  } catch (error) {
    console.log("Database may already exist");
    console.error(error);
  }
}
