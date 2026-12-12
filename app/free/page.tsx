import Link from "next/link";
import { FreeFilmCard } from "@/components/FreeFilmCard";
import { Empty } from "@/components/Empty";
import { FREE_CHANNELS, getFreeFilms, hasYoutubeKey } from "@/lib/youtube";
import { getRegion } from "@/lib/region";

export const metadata = { title: "Free in fliq" };

type Props = { searchParams: Promise<{ channel?: string }> };

export default async function FreePage({ searchParams }: Props) {
  const region = await getRegion();
  const sp = await searchParams;
  const channel = FREE_CHANNELS.some((c) => c.name === sp.channel) ? sp.channel : undefined;
  const films = await getFreeFilms(region, channel).catch(() => []);

  return (
    <div className="page">
      <p className="eyebrow">Free & legal · plays right here</p>
      <h1 className="page-title display">Free in fliq</h1>
      <p className="muted" style={{ maxWidth: 660, fontSize: 16, marginTop: 0 }}>
        Full-length films the studios themselves put out for free. They play inside fliq with short ads from YouTube, and fliq remembers where you stopped.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "22px 0 28px" }}>
        <Link className="chip" aria-current={!channel ? "page" : undefined} href="/free">All</Link>
        {FREE_CHANNELS.map((c) => (
          <Link key={c.handle} className="chip" aria-current={channel === c.name ? "page" : undefined} href={`/free?${new URLSearchParams({ channel: c.name })}`}>
            {c.name}
          </Link>
        ))}
        <span style={{ width: 1, background: "var(--line-2)", margin: "0 6px" }} />
        <Link className="chip" href="/classics">Classics</Link>
        <Link className="chip" href="/discover/list/free-movies">Free on other apps</Link>
      </div>
      {films.length ? (
        <div className="free-grid">{films.map((f) => <FreeFilmCard key={f.id} f={f} />)}</div>
      ) : (
        <Empty mood="searching" title={hasYoutubeKey() ? "Nothing playable here right now" : "Free films aren’t switched on yet"}>
          {hasYoutubeKey()
            ? "These channels have nothing that plays in your country at the moment. Try another channel, Classics, or the free rows on Home."
            : "Add a YOUTUBE_API_KEY to the deployment to load free films. Meanwhile, Classics has thousands of public-domain films."}
        </Empty>
      )}
      <p className="dim" style={{ fontSize: 13, marginTop: 28 }}>Films from {FREE_CHANNELS.map((c) => c.name).join(", ")} on YouTube. Showing what plays in {region}.</p>
    </div>
  );
}
