import { db, TablesID } from "@/models/constants";
import { tablesDb, users } from "@/models/server/config";
import { UserPrefs } from "@/store/Auth";
import { NextRequest, NextResponse } from "next/server";
import { ID, Query, Models } from "node-appwrite";
import { AppwriteException } from "node-appwrite";
interface VoteType {
  voterId: string;
  type: "question" | "answer";
  typeId: string;
  voteStatus: "upvote" | "downvote";
}

interface VoteRow extends Models.Row, VoteType {}

function getVoteValue(status?: VoteType["voteStatus"]): number {
  if (status === "upvote") return 1;
  if (status === "downvote") return -1;

  return 0;
}
export async function POST(request: NextRequest) {
  try {
    const { voterId, type, typeId, voteStatus }: VoteType =
      await request.json();

    if (!voterId || !type || !typeId || !voteStatus) {
      return NextResponse.json(
        {
          error: "Missing required fields",
        },
        { status: 400 },
      );
    }

    if (type !== "question" && type !== "answer") {
      return NextResponse.json(
        {
          error: "Invalid vote type",
        },
        { status: 400 },
      );
    }

    if (voteStatus !== "upvote" && voteStatus !== "downvote") {
      return NextResponse.json(
        { error: "Invalid vote status" },
        { status: 400 },
      );
    }

    // Check if the user has already voted
    const existingVotes = await tablesDb.listRows<VoteRow>({
      databaseId: db,
      tableId: TablesID.Votes,
      queries: [
        Query.equal("type", type),
        Query.equal("typeId", typeId),
        Query.equal("voterId", voterId),
        Query.limit(1),
      ],
      ttl: 0,
    });

    const existingVote = existingVotes.rows[0];

    // Fetch the question or answer
    const questionOrAnswer = await tablesDb.getRow({
      databaseId: db,
      tableId: type === "question" ? TablesID.Questions : TablesID.Answers,
      rowId: typeId,
    });

    // Extract the author's ID
    const authorId = questionOrAnswer.authorId;

    let vote: VoteRow | null = null;
    let message: string;

    if (!existingVote) {
      vote = await tablesDb.createRow<VoteRow>({
        databaseId: db,
        tableId: TablesID.Votes,
        rowId: ID.unique(),
        data: {
          voterId,
          type,
          typeId,
          voteStatus,
        },
      });

      message = "Vote created successfully";
    } else if (existingVote.voteStatus === voteStatus) {
      await tablesDb.deleteRow({
        databaseId: db,
        tableId: TablesID.Votes,
        rowId: existingVote.$id,
      });

      message = "Vote withdrawn successfully";
    } else {
      // Change existing vote
      vote = await tablesDb.updateRow<VoteRow>({
        databaseId: db,
        tableId: TablesID.Votes,
        rowId: existingVote.$id,
        data: {
          voteStatus,
        },
      });

      message = "Vote updated successfully";
    }

    const previousVoteValue = getVoteValue(existingVote?.voteStatus);

    const newVoteValue = getVoteValue(vote?.voteStatus);

    const reputationChange = newVoteValue - previousVoteValue;

    const authorPrefs = await users.getPrefs<UserPrefs>({
      userId: authorId,
    });

    const updatedReputation =
      Number(authorPrefs.reputation ?? 0) + reputationChange;

    await users.updatePrefs<UserPrefs>({
      userId: authorId,
      prefs: {
        ...authorPrefs,
        reputation: updatedReputation,
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          vote,
          voteResult: newVoteValue,
          reputationChange,
          updatedReputation,
        },
        message,
      },
      {
        status: !existingVote ? 201 : 200,
      },
    );
  } catch (error: unknown) {
    if (process.env.NODE_ENV === "development") {
      console.error("Error in POST /api/vote:", error);
    }

    if (error instanceof AppwriteException) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        {
          status: error.code >= 400 && error.code <= 599 ? error.code : 500,
        },
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: "Something went wrong",
      },
      { status: 500 },
    );
  }
}
