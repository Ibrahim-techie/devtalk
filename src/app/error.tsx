"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <section className="frame state-page"><h1>Couldn’t load this page</h1><p>DevTalk couldn’t reach all the data for this page.</p><button className="cta" type="button" onClick={reset}>Try again</button></section>;
}
