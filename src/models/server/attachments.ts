import { AppwriteException, ID } from "node-appwrite";
import { InputFile } from "node-appwrite/file";
import { StorageID } from "../constants";
import { storage } from "./config";
import { RequestError } from "./api";

const bucketId = StorageID.QuestionAttachments;
const maxSize = 5 * 1024 * 1024;

function imageType(data: Buffer) {
  if (data.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return "png";
  if (data.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex"))) return "jpg";
  if (["GIF87a", "GIF89a"].includes(data.toString("ascii", 0, 6))) return "gif";
  if (data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP") return "webp";
  throw new RequestError("Attach a PNG, JPEG, GIF or WebP image.");
}

export async function uploadImage(input: FormDataEntryValue | null) {
  if (input === null) return null;
  if (!(input instanceof File) || !input.size || input.size > maxSize) throw new RequestError("Choose an image up to 5 MB.");
  const buffer = Buffer.from(await input.arrayBuffer());
  const extension = imageType(buffer);
  const file = await storage.createFile({bucketId, fileId: ID.unique(),
    file: InputFile.fromBuffer(buffer, "attachment." + extension)});
  return file.$id;
}

export async function discardFile(fileId: string | null) {
  if (!fileId) return;
  try { await storage.deleteFile({bucketId, fileId}); }
  catch (error) {
    if (!(error instanceof AppwriteException && error.code === 404)) {
      // Storage and TablesDB do not share a transaction. Preserve a committed post even if cleanup fails.
      console.error("Attachment cleanup pending for", fileId);
    }
  }
}

