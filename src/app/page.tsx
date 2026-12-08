import { HomeHero } from "@/components/site/HomeHero";
import { DiscussionFeed, type FeedParams } from "@/components/site/DiscussionFeed";

export default async function Home({ searchParams }: { searchParams: Promise<FeedParams> }) {
  return <div className="frame home-page"><HomeHero/><DiscussionFeed home params={await searchParams}/></div>;
}
