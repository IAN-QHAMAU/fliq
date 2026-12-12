import Link from "next/link";
import { notFound } from "next/navigation";
import { FreeFilmPlayer } from "@/components/FreeFilmPlayer";
import { runtimeLabel } from "@/lib/genres";
import { getFreeFilm } from "@/lib/youtube";
import { getRegion } from "@/lib/region";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const f = await getFreeFilm((await params).id, await getRegion()).catch(() => null);
  return f ? { title: `${f.title} · Free`, description: f.description.slice(0, 160), openGraph: { images: [f.thumb] } } : {};
}

export default async function WatchPage({ params }: Props) {
  const { id } = await params;
  const f = await getFreeFilm(id, await getRegion()).catch(() => null);
  if (!f) notFound();
  return (
    <div className="page watch-page">
      <Link href="/free" className="row-link" style={{ marginLeft: 0 }}>← Free in fliq</Link>
      <FreeFilmPlayer id={f.id} title={f.title} thumb={f.thumb} />
      <div className="watch-info">
        <h1 className="display">{f.title}</h1>
        <div className="watch-meta">
          {f.year && <span>{f.year}</span>}
          <span>{runtimeLabel(Math.round(f.seconds / 60))}</span>
          <span className="card-chip hot" style={{ position: "static" }}>FREE</span>
        </div>
        {f.description && <p className="muted watch-desc">{f.description}</p>}
        <div className="hero-cta">
          <Link className="btn btn-line" href={`/search?${new URLSearchParams({ q: f.title })}`}>Cast, ratings & more</Link>
        </div>
        <p className="dim" style={{ fontSize: 13 }}>Streaming free from {f.channel}’s official YouTube channel. Ads are YouTube’s, not fliq’s.</p>
      </div>
    </div>
  );
}
