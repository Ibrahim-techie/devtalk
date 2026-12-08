import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import Image from "next/image";

export function HomeHero() {
  return <section className="home-hero">
    <div className="hero-drawing"><Image className="discussion-art" alt="" src="/discussion-art.png" width={1080} height={672} loading="eager" unoptimized /></div>
    <div className="hero-copy">
      <h1>Good questions.<br /><em>Better code.</em></h1>
      <p>A community for developers to ask questions, share solutions, and build on each other’s ideas.</p>
      <div className="hero-actions"><Link className="cta hero-cta" href="/questions/ask">Ask a question <ArrowUpRight size={17} /></Link><a className="browse-link" href="#discussions">Browse discussions <ArrowDown size={15} /></a></div>
    </div>
  </section>;
}
