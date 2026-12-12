import Link from "next/link";
import { MOODS } from "@/lib/genres";

export function MoodStrip({ title = "What's the mood?" }: { title?: string }) {
  return (
    <section aria-labelledby="moods-h">
      <div className="row-head">
        <h2 id="moods-h" className="row-title">{title}</h2>
      </div>
      <div className="moods">
        {MOODS.map((m) => (
          <Link key={m.slug} href={`/discover/${m.slug}`} className="mood" style={{ ["--h" as string]: m.hue }}>
            <span className="mood-emoji" aria-hidden="true">{m.emoji}</span>
            <strong>{m.label}</strong>
          </Link>
        ))}
      </div>
    </section>
  );
}
