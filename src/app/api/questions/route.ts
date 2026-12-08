import { mutation } from "@/models/server/api";
import { saveQuestion } from "@/models/server/question-mutations";

export const POST = mutation((request, actorId) => saveQuestion(request, actorId));

