import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { getQuestion } from "@/models/server/questions";
import QuestionForm from "@/components/questions/QuestionForm";
import { QuestionShell } from "@/components/questions/QuestionShell";
import styles from "@/components/questions/questions.module.css";

export const metadata = { title: "Edit question" };

export default async function EditQuestion({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/questions/${id}/edit`)}`);
  const question = await getQuestion(id, user.id);
  if (!question) notFound();
  if (question.author.id !== user.id) redirect(`/questions/${id}`);
  return <QuestionShell location="Edit question">
    <h1 className={styles.title}>Edit question</h1>
    <QuestionForm question={{ id, title: question.title, content: question.content, tags: question.tags, attachmentUrl: question.attachmentUrl }} />
  </QuestionShell>;
}
