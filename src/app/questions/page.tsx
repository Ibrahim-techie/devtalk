import { DiscussionFeed, type FeedParams } from "@/components/site/DiscussionFeed";
export const metadata = { title: "All questions" };
export default async function Questions({ searchParams }: { searchParams: Promise<FeedParams> }) {
  return <div className="frame browse-page"><DiscussionFeed params={await searchParams}/></div>;
}
