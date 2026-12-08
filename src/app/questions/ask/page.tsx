import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import QuestionForm from "@/components/questions/QuestionForm";
import { QuestionShell } from "@/components/questions/QuestionShell";
import styles from "@/components/questions/questions.module.css";

export const metadata = { title: "Ask a question" };

export default async function AskQuestion() {
  if (!await getCurrentUser()) redirect("/login?next=%2Fquestions%2Fask");
  return <QuestionShell location="Ask a question">
    <h1 className={styles.title}>Ask a question</h1>
    <QuestionForm />
  </QuestionShell>;
}
