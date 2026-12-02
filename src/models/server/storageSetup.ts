import { StorageID } from "../constants";
import { storage } from "./config";
import { Permission, Role } from "node-appwrite";

const permissions = [
  Permission.read(Role.any()),
  Permission.create(Role.users()),
];

export default async function createOrGetQuestionAttachmentStorage() {
  try {
    const bucket = await storage.getBucket({
      bucketId: StorageID.QuestionAttachments,
    });

    console.log("Question attachment bucket already exists");

    return bucket;
  } catch (err) {
    try {
      const bucket = await storage.createBucket({
        bucketId: StorageID.QuestionAttachments,
        name: "questionAttachmentStorage",
        permissions,
        allowedFileExtensions: [
          "jpeg",
          "jpg",
          "png",
          "gif",
          "webp",
          "heic",
        ],
      });

      console.log("Question attachment bucket created");

      return bucket;
    } catch (error) {
      if (process.env.NODE_ENV === "development") {
        console.error("Error creating bucket:", error);
      }

      
      throw error;
    }
  }
};