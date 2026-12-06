import { NextRequest, NextResponse } from "next/server";
import { tablesDb, users } from "@/models/server/config";
import { db, TablesID } from "@/models/constants";
import { ID } from "node-appwrite";
import { UserPrefs } from "@/store/Auth";

interface AnswerType {
  questionId: string;
  answer: string;
  authorId: string;
}

export async function POST(request: NextRequest) {
  try {
    const { questionId, answer, authorId }: AnswerType = await request.json();

    // Validate required fields
    if (!questionId || !answer?.trim() || !authorId) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 },
      );
    }

    //check valid questionId and authorId
    const question = await tablesDb.getRow({
      databaseId: db,
      tableId: TablesID.Questions,
      rowId: questionId,
    });

    if (!question) {
      return NextResponse.json(
        { error: "Invalid question ID" },
        { status: 400 },
      );
    }

    const author = await users.get({
      userId: authorId,
    });

    if (!author) {
      return NextResponse.json({ error: "Invalid author ID" }, { status: 400 });
    }

    // Create answer
    const response = await tablesDb.createRow({
      databaseId: db,
      tableId: TablesID.Answers,
      rowId: ID.unique(),
      data: {
        questionId: questionId,
        content: answer,
        authorId: authorId,
      },
    });

    // Increase author reputation by 1 point for answering a question
    const prefs = await users.getPrefs<UserPrefs>({
      userId: authorId,
    });

    await users.updatePrefs<UserPrefs>({
      userId: authorId,
      prefs: {
        ...prefs,
        reputation: (prefs.reputation ?? 0) + 1,
      },
    });

    return NextResponse.json(response, { status: 201 });
  } catch (error: unknown) {
    if (process.env.NODE_ENV === "development") {
      console.error("Error in POST /api/answer:", error);
    }

    return NextResponse.json({
      error: error instanceof Error ? error.message : "Something went wrong",
    });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { answerId } = await request.json();
    if (!answerId) {
      return NextResponse.json(
        { error: "AnswerId is not passed" },
        { status: 400 },
      );
    }

    // ptionally we can also get
    // Validate authorId and answerId

    const answer = await tablesDb.getRow({
      databaseId: db,
      tableId: TablesID.Answers,
      rowId: answerId,
    });

    if (!answer) {
      return NextResponse.json(
        { error: "No Answer is Found for this ID" },
        { status: 404 },
      );
    }

    try {
      await tablesDb.deleteRow({
        databaseId: db,
        tableId: TablesID.Answers,
        rowId: answerId,
      });

      const authorId = answer.authorId as string;
      const prefs = await users.getPrefs({
        userId: authorId,
      });

      await users.updatePrefs({
        userId: authorId,
        prefs: {
          ...prefs,
          reputation: (prefs.reputation ?? 0) - 1,
        },
      });

      return NextResponse.json(
        { success: true, message: "Answer deleted successfully" },
        { status: 200 },
      );
    } catch (error: any) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.code || 500 },
      );
    }
  } catch (error: unknown) {
    if (process.env.NODE_ENV === "development") {
      console.error("Error in POST /api/answer:", error);
    }

    return NextResponse.json({
      error: error instanceof Error ? error.message : "Something went wrong",
    });
  }
}
