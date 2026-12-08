import { createHash } from "node:crypto";
import { Query } from "node-appwrite";
import { TablesID } from "@/models/constants";
import { mutation, postType, readJson, RequestError, rowId } from "@/models/server/api";
import { tablesDb } from "@/models/server/config";
import { listCommunityRows, type VoteRow } from "@/models/server/rows";
import { inTransaction, lockTarget, record } from "@/models/server/thread-mutations";

export const POST = mutation(async (request, actorId) => {
  const body = await readJson(request);
  const type = postType(body.type);
  const typeId = rowId(body.typeId);
  const voteStatus = body.voteStatus;
  if (voteStatus !== null && voteStatus !== "upvote" && voteStatus !== "downvote") throw new RequestError("Invalid vote.");
  await inTransaction(async tx => {
    const target = await lockTarget(type, typeId, tx);
    if (target.authorId === actorId) throw new RequestError("You can vote on posts by other members.", 403);
    const existing = await listCommunityRows<VoteRow>(TablesID.Votes, [
      Query.equal("type", type), Query.equal("typeId", typeId), Query.equal("voterId", actorId),
    ], tx);
    // Preserve older random row IDs; new votes have one stable ID per voter and post.
    const [first, ...duplicates] = existing;
    for (const vote of duplicates) await tablesDb.deleteRow(record(TablesID.Votes, vote.$id, tx));
    if (voteStatus === null) {
      if (first) await tablesDb.deleteRow(record(TablesID.Votes, first.$id, tx));
    } else if (first) {
      if (first.voteStatus !== voteStatus) await tablesDb.updateRow({...record(TablesID.Votes, first.$id, tx), data: {voteStatus}});
    } else {
      const id = createHash("sha256").update(JSON.stringify([type, typeId, actorId])).digest("hex").slice(0, 36);
      await tablesDb.createRow({...record(TablesID.Votes, id, tx), data: {type, typeId, voterId: actorId, voteStatus}});
    }
  });
  return Response.json({voteStatus});
});

