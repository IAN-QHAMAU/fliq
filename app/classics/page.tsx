import { ClassicsBrowser } from "@/components/ClassicsBrowser";
import { SHELVES } from "@/lib/archive";

export const metadata = { title: "Classics" };

export default function ClassicsPage() {
  return (
    <div className="page">
      <p className="eyebrow">Free & legal · download to keep</p>
      <h1 className="page-title display">Classics</h1>
      <p className="muted" style={{ maxWidth: 640, fontSize: 16, marginTop: 0 }}>
        Thousands of public-domain films from the Internet Archive: noir, sci-fi, silent era, cartoons and more. Stream them, or save them to your Library and watch offline.
      </p>
      <ClassicsBrowser shelves={SHELVES.map((s) => ({ slug: s.slug, label: s.label }))} />
    </div>
  );
}
