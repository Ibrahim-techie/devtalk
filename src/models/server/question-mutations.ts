import { AppwriteException, ID, Query } from "node-appwrite";
import { db, TablesID } from "../constants";
import { assertOwner, RequestError, richContent } from "./api";
import { discardFile, uploadImage } from "./attachments";
import { tablesDb } from "./config";
import { inTransaction, lockQuestion, record, removeDiscussion, removeRows } from "./thread-mutations";
import { listCommunityRows, type AnswerRow, type QuestionRow } from "./rows";

async function questionFields(request: Request) {
  if (Number(request.headers.get("content-length")) > 6 * 1024 * 1024) throw new RequestError("Question exceeds the upload size limit.", 413);
  let form: FormData;
  try { form = await request.formData(); } catch { throw new RequestError("Send a question form."); }
  const title = form.get("title");
  if (typeof title !== "string" || title.trim().length < 5 || title.trim().length > 200) {
    throw new RequestError("Use a title between 5 and 200 characters.");
  }
  const content = richContent(form.get("content"));
  let tags: unknown;
  try { tags = JSON.parse(String(form.get("tags") ?? "[]")); } catch { throw new RequestError("Invalid tags."); }
  if (!Array.isArray(tags) || tags.length > 5 || tags.some(tag => typeof tag !== "string" || !tag.trim() || tag.trim().length > 32)) {
    throw new RequestError("Choose up to five tags of 1 to 32 characters.");
  }
  return {form, data: {title: title.trim(), content, tags: [...new Set(tags.map((tag: string) => tag.trim().toLowerCase()))]}};
}

export async function saveQuestion(request: Request, actorId: string, editId?: string) {
  const id = editId ?? ID.unique();
  if (editId) {
    const row = await tablesDb.getRow<QuestionRow>(record(TablesID.Questions, id));
    assertOwner(row.authorId, actorId);
  }
  const { form, data } = await questionFields(request);
  const upload = await uploadImage(form.get("attachment"));
  let previousFile: string | null = null;
  try {
    if (editId) {
      await inTransaction(async tx => {
        const row = await lockQuestion(id, tx);
        assertOwner(row.authorId, actorId);
        const remove = form.get("removeAttachment") === "true";
        if (upload || remove) previousFile = row.attachments;
        await tablesDb.updateRow({...record(TablesID.Questions, id, tx), data: {
          ...data, ...(upload || remove ? {attachments: upload} : {}),
        }});
      });
    } else {
      await tablesDb.createRow({...record(TablesID.Questions, id), data: {...data, authorId: actorId, attachments: upload}});
    }
  } catch (error) {
    if (upload) {
      // A network interruption can follow a successful commit. Only remove the file once it is known to be unused.
      try {
        const current = await tablesDb.getRow<QuestionRow>(record(TablesID.Questions, id));
        if (current.attachments !== upload) await discardFile(upload);
      } catch (check) {
        if (check instanceof AppwriteException && check.code === 404) await discardFile(upload);
      }
    }
    throw error;
  }
  await discardFile(previousFile);
  return Response.json({id}, {status: editId ? 200 : 201});
}

export async function deleteQuestion(id: string, actorId: string) {
  const file = await inTransaction(async tx => {
    const row = await lockQuestion(id, tx);
    assertOwner(row.authorId, actorId);
    const answers = await listCommunityRows<AnswerRow>(TablesID.Answers, [Query.equal("questionId", id), Query.select(["$id"])], tx);
    const ids = answers.map(answer => answer.$id);
    await removeDiscussion("answer", ids, tx);
    await removeDiscussion("question", [id], tx);
    await removeRows(TablesID.Answers, ids, tx);
    await tablesDb.deleteRow({databaseId: db, tableId: TablesID.Questions, rowId: id, transactionId: tx});
    return row.attachments;
  });
  await discardFile(file);
  return Response.json({id});
}

