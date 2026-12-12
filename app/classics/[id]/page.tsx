import Link from "next/link";
import { notFound } from "next/navigation";
import { getClassic } from "@/lib/archive";
import { SaveOffline } from "@/components/SaveOffline";
import * as I from "@/components/Icons";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const d = await getClassic((await params).id).catch(() => null);
  return d ? { title: d.title, description: d.description.slice(0, 160) } : {};
}

export default async function ClassicPage({ params }: Props) {
  const d = await getClassic((await params).id).catch(() => null);
  if (!d) notFound();
  const files = d.files.filter((f, i, a) => a.findIndex((x) => x.height === f.height) === i).slice(0, 4);

  return (
    <>
      <section className="detail-hero" style={{ minHeight: "70vh" }}>
        <img className="bg" src={d.thumb} alt="" style={{ filter: "blur(40px) brightness(.5) saturate(1.2)", transform: "scale(1.2)" }} />
        <div className="detail-body">
          <div className="detail-poster" style={{ aspectRatio: "3/4" }}>
            <img src={d.thumb} alt={`${d.title} artwork`} />
          </div>
          <div>
            <Link href="/classics" className="row-link" style={{ marginLeft: 0 }}>← Classics</Link>
            <h1 className="detail-title display">{d.title}</h1>
            <div className="hero-meta">
              {d.year && <span>{d.year}</span>}
              {d.runtime && <><span className="dot-sep" /><span>{d.runtime}</span></>}
              {d.best?.height ? <span className="badge">{d.best.height}p</span> : null}
              <span className="badge" style={{ color: "var(--good)", borderColor: "rgba(61,220,151,.4)" }}>FREE</span>
            </div>
            {d.creator && <p className="muted" style={{ margin: "0 0 4px" }}>{d.creator}</p>}
            <p className="overview">{d.description || "A classic film from the Internet Archive."}</p>
            <div className="hero-cta">
              {d.best ? (
                <Link href={`/play?classic=${d.id}`} className="btn btn-primary"><I.Play /> Play</Link>
              ) : (
                <span className="muted">No playable file for this title.</span>
              )}
              <SaveOffline id={d.id} title={d.title} year={d.year} thumb={d.thumb} files={files} />
            </div>
          </div>
        </div>
      </section>
      <section className="section">
        <p className="dim" style={{ fontSize: 13 }}>
          Source: <a href={`https://archive.org/details/${d.id}`} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>Internet Archive</a>
          {d.license && <> · <a href={d.license} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>License</a></>}
          {" "}· {Intl.NumberFormat().format(d.downloads)} views
        </p>
      </section>
    </>
  );
}
