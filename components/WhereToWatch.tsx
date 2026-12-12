import type { Providers, Provider } from "@/lib/types";
import { img } from "@/lib/images";
import { REGIONS } from "@/lib/regions";
import { RegionPicker } from "./RegionPicker";

function Group({ label, items, link, mine = [] }: { label: string; items: Provider[]; link: string; mine?: number[] }) {
  if (!items.length) return null;
  return (
    <div>
      <h4>{label}</h4>
      <div className="wtw-list">
        {items.map((p) => (
          <a key={p.id} className={`prov${mine.includes(p.id) ? " mine" : ""}`} href={link} target="_blank" rel="noreferrer" title={`${label} on ${p.name}`}>
            <img src={img(p.logoPath, "w92")!} alt="" loading="lazy" />
            {p.name}
          </a>
        ))}
      </div>
    </div>
  );
}

export function WhereToWatch({ providers, region, title, services = [] }: { providers: Providers | null; region: string; title: string; services?: number[] }) {
  const name = REGIONS.find(([c]) => c === region)?.[1] ?? region;
  const any = providers && (providers.stream.length || providers.free.length || providers.rent.length || providers.buy.length);
  return (
    <section className="section">
      <h2 className="section-title">Where to watch</h2>
      <div className="wtw">
        {any ? (
          <div className="wtw-groups">
            <Group label="Stream" items={providers!.stream} link={providers!.link} mine={services} />
            <Group label="Free" items={providers!.free} link={providers!.link} mine={services} />
            <Group label="Rent" items={providers!.rent} link={providers!.link} />
            <Group label="Buy" items={providers!.buy} link={providers!.link} />
          </div>
        ) : (
          <p className="muted" style={{ margin: 0 }}>
            {title} isn’t on any streaming service in {name} yet. If it’s in theaters, catch it on the big screen, or add it to your watchlist and check back.
          </p>
        )}
        <div className="wtw-foot">
          <RegionPicker value={region} />
          <span>Availability by JustWatch, via TMDB.</span>
        </div>
      </div>
    </section>
  );
}
