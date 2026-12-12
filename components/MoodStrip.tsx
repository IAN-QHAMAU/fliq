import Link from "next/link";
import { MOODS } from "@/lib/genres";
import { Stub } from "./Stub";

export function MoodCard({ m, big = false }: { m: (typeof MOODS)[number]; big?: boolean }) {
  return (
    <Link href={`/discover/${m.slug}`} className={`mood${big ? " big" : ""}`} style={{ ["--tint" as string]: m.tint }}>
      <span className="mood-stub"><Stub mood={m.stub} color={m.tint} size={big ? 92 : 70} /></span>
      <span className="mood-text">
        <strong>{m.label}</strong>
        {big && <small>{m.blurb}</small>}
      </span>
    </Link>
  );
}

export function MoodStrip({ title = "What's the mood?" }: { title?: string }) {
  return (
    <section aria-labelledby="moods-h">
      <div className="row-head">
        <h2 id="moods-h" className="row-title">{title}</h2>
        <span className="row-rule" aria-hidden="true" />
      </div>
      <div className="moods">
        {MOODS.map((m) => <MoodCard key={m.slug} m={m} />)}
      </div>
    </section>
  );
}
