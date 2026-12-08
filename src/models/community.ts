export type VoteStatus = "upvote" | "downvote";
export type PostType = "question" | "answer";

export interface Author {
  id: string;
  name: string;
}

export interface QuestionSummary {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string;
  author: Author;
  score: number;
  answerCount: number;
  acceptedAnswerId: string | null;
}

export interface Comment {
  id: string;
  content: string;
  createdAt: string;
  author: Author;
}

export interface Answer extends Comment {
  questionId: string;
  score: number;
  viewerVote: VoteStatus | null;
  comments: Comment[];
}

export interface QuestionDetail extends QuestionSummary {
  attachmentUrl: string | null;
  viewerVote: VoteStatus | null;
  comments: Comment[];
  answers: Answer[];
}

