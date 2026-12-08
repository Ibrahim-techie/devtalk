import { ID } from "node-appwrite";
import { TablesID } from "@/models/constants";
import { assertOwner, mutation, readJson, RequestError, richContent, rowId } from "@/models/server/api";
import { tablesDb } from "@/models/server/config";
import type { AnswerRow } from "@/models/server/rows";
import { inTransaction, lockQuestion, record, removeDiscussion } from "@/models/server/thread-mutations";

export const POST = mutation(async (request, actorId) => {
  const body = await readJson(request);
  const questionId = rowId(body.questionId);
  const content = richContent(body.content);
  const id = ID.unique();
  await inTransaction(async tx => {
    await lockQuestion(questionId, tx);
    await tablesDb.createRow({...record(TablesID.Answers, id, tx), data: {questionId, content, authorId: actorId}});
  });
  return Response.json({id}, {status: 201});
});

export const PATCH = mutation(async (request, actorId) => {
  const body = await readJson(request);
  const id = rowId(body.questionId);
  const acceptedAnswerId = body.acceptedAnswerId === null ? null : rowId(body.acceptedAnswerId);
  await inTransaction(async tx => {
    const question = await lockQuestion(id, tx);
    assertOwner(question.authorId, actorId);
    if (acceptedAnswerId) {
      const answer = await tablesDb.getRow<AnswerRow>(record(TablesID.Answers, acceptedAnswerId, tx));
      if (answer.questionId !== id) throw new RequestError("Choose an answer to this question.");
    }
    await tablesDb.updateRow({...record(TablesID.Questions, id, tx), data: {acceptedAnswerId}});
  });
  return Response.json({id, acceptedAnswerId});
});

export const DELETE = mutation(async (request, actorId) => {
  const body = await readJson(request);
  const id = rowId(body.answerId);
  await inTransaction(async tx => {
    const answer = await tablesDb.getRow<AnswerRow>(record(TablesID.Answers, id, tx));
    assertOwner(answer.authorId, actorId);
    const question = await lockQuestion(answer.questionId, tx);
    if (question.acceptedAnswerId === id) {
      await tablesDb.updateRow({...record(TablesID.Questions, question.$id, tx), data: {acceptedAnswerId: null}});
    }
    await removeDiscussion("answer", [id], tx);
    await tablesDb.deleteRow(record(TablesID.Answers, id, tx));
  });
  return Response.json({id});
});

