import { ID } from "node-appwrite";
import { TablesID } from "@/models/constants";
import { assertOwner, mutation, postType, readJson, RequestError, rowId } from "@/models/server/api";
import { tablesDb } from "@/models/server/config";
import type { CommentRow } from "@/models/server/rows";
import { inTransaction, lockTarget, record } from "@/models/server/thread-mutations";

export const POST = mutation(async (request, actorId) => {
  const body = await readJson(request);
  const type = postType(body.type);
  const typeId = rowId(body.typeId);
  const content = typeof body.content === "string" ? body.content.trim() : "";
  if (!content || content.length > 1500) throw new RequestError("Enter a comment of 1 to 1,500 characters.");
  const id = ID.unique();
  await inTransaction(async tx => {
    await lockTarget(type, typeId, tx);
    await tablesDb.createRow({...record(TablesID.Comments, id, tx), data: {type, typeId, content, authorId: actorId}});
  });
  return Response.json({id}, {status: 201});
});

export const DELETE = mutation(async (request, actorId) => {
  const {commentId} = await readJson(request);
  const id = rowId(commentId);
  const comment = await tablesDb.getRow<CommentRow>(record(TablesID.Comments, id));
  assertOwner(comment.authorId, actorId);
  await tablesDb.deleteRow(record(TablesID.Comments, id));
  return Response.json({id});
});

