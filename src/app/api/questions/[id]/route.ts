import { mutation, rowId } from "@/models/server/api";
import { saveQuestion, deleteQuestion } from "@/models/server/question-mutations";

type Context = {params: Promise<{id: string}>};

export async function PATCH(request: Request, context: Context) {
  const {id} = await context.params;
  return mutation((req, actorId) => saveQuestion(req, actorId, rowId(id)))(request);
}

export async function DELETE(request: Request, context: Context) {
  const {id} = await context.params;
  return mutation((_, actorId) => deleteQuestion(rowId(id), actorId))(request);
}

