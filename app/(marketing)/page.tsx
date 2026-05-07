import SearchForm from "@/components/search-form";

export default function HomePage() {
  return (
    <div>
      <section className="max-w-6xl mx-auto px-6 pt-20 pb-12 grid md:grid-cols-2 gap-12 items-center">
        <div>
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight leading-tight">
            Find the owner of any{" "}
            <span className="text-[var(--color-accent)]">local business</span>{" "}
            in 60 seconds.
          </h1>
          <p className="mt-5 text-lg text-[var(--color-muted)] max-w-lg">
            Type an industry + a city. We scrape Google Maps, find each
            business&apos;s owner email, then let you chat with an AI that has
            already read their website.
          </p>
          <div className="mt-8">
            <SearchForm />
          </div>
        </div>

        <div className="flex justify-center">
          <div className="radar">
            <div className="pulse-ring" />
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 py-16 grid md:grid-cols-3 gap-6">
        <Feature
          title="3-tier cache"
          body="Tier 1: same query reuse. Tier 2: corpus reuse. Tier 3: cold scrape. Most searches cost zero in API spend."
        />
        <Feature
          title="Owner emails verified"
          body="AnyMailFinder hits the company domain directly. We mark each email as verified, guess, or failed."
        />
        <Feature
          title="Chat with each lead"
          body="An agent reads the company's homepage, /about, /team, /services, /blog. Ask anything. Citations included."
        />
      </section>
    </div>
  );
}

function Feature({ title, body }: { title: string; body: string }) {
  return (
    <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl p-6">
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-[var(--color-muted)] leading-relaxed">{body}</p>
    </div>
  );
}
