import "server-only";

/**
 * Internet Archive — public-domain and openly licensed feature films.
 * These are legal to stream and to download for offline viewing.
 */

export type Classic = {
  id: string;
  title: string;
  year: string;
  description: string;
  downloads: number;
  thumb: string;
};

export type ClassicFile = { name: string; url: string; size: number; height: number; format: string };

export type ClassicDetail = Classic & {
  runtime: string;
  creator: string;
  license: string;
  files: ClassicFile[];
  best: ClassicFile | null;
};

export const SHELVES = [
  { slug: "all", label: "Most watched", query: "collection:(feature_films)" },
  { slug: "noir", label: "Film noir", query: "collection:(Film_Noir)" },
  { slug: "scifi-horror", label: "Sci-fi & horror", query: "collection:(SciFi_Horror)" },
  { slug: "silent", label: "Silent era", query: "collection:(silent_films)" },
  { slug: "cartoons", label: "Cartoons", query: "collection:(classic_cartoons)" },
  { slug: "comedy", label: "Comedy", query: "collection:(feature_films) AND subject:(comedy)" },
  { slug: "western", label: "Westerns", query: "collection:(feature_films) AND subject:(western)" },
] as const;

const strip = (s: unknown) =>
  String(Array.isArray(s) ? s[0] : s ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export async function searchClassics(opts: { shelf?: string; q?: string; page?: number }): Promise<{ items: Classic[]; total: number }> {
  const shelf = SHELVES.find((s) => s.slug === opts.shelf) ?? SHELVES[0];
  let q = `${shelf.query} AND mediatype:(movies)`;
  if (opts.q) q = `(${opts.q.replace(/[():]/g, " ")}) AND collection:(feature_films OR Film_Noir OR SciFi_Horror OR silent_films OR classic_cartoons) AND mediatype:(movies)`;

  const url = new URL("https://archive.org/advancedsearch.php");
  url.searchParams.set("q", q);
  for (const f of ["identifier", "title", "year", "description", "downloads"]) url.searchParams.append("fl[]", f);
  url.searchParams.append("sort[]", "downloads desc");
  url.searchParams.set("rows", "36");
  url.searchParams.set("page", String(opts.page ?? 1));
  url.searchParams.set("output", "json");

  const res = await fetch(url, { next: { revalidate: 86400 } });
  if (!res.ok) throw new Error(`Archive search failed (${res.status})`);
  const data = (await res.json()) as { response: { numFound: number; docs: Record<string, unknown>[] } };
  return {
    total: data.response.numFound,
    items: data.response.docs.map((d) => ({
      id: String(d.identifier),
      title: strip(d.title) || String(d.identifier),
      year: strip(d.year).slice(0, 4),
      description: strip(d.description).slice(0, 400),
      downloads: Number(d.downloads) || 0,
      thumb: `https://archive.org/services/img/${d.identifier}`,
    })),
  };
}

export async function getClassic(id: string): Promise<ClassicDetail | null> {
  if (!/^[\w.-]+$/.test(id)) return null;
  const res = await fetch(`https://archive.org/metadata/${id}`, { next: { revalidate: 86400 } });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    metadata?: Record<string, unknown>;
    files?: { name: string; format?: string; size?: string; height?: string; source?: string }[];
    item_size?: number;
  };
  if (!data.metadata) return null;
  const m = data.metadata;

  const files: ClassicFile[] = (data.files ?? [])
    .filter((f) => /\.(mp4|m4v|webm)$/i.test(f.name))
    .map((f) => ({
      name: f.name,
      url: `https://archive.org/download/${id}/${f.name.split("/").map(encodeURIComponent).join("/")}`,
      size: Number(f.size) || 0,
      height: Number(f.height) || 0,
      format: f.format ?? "",
    }))
    // Highest resolution first, then biggest file (= highest bitrate).
    .sort((a, b) => b.height - a.height || b.size - a.size);

  return {
    id,
    title: strip(m.title) || id,
    year: strip(m.year || m.date).slice(0, 4),
    description: strip(m.description).slice(0, 1500),
    downloads: Number(m.downloads) || 0,
    thumb: `https://archive.org/services/img/${id}`,
    runtime: strip(m.runtime),
    creator: strip(m.creator),
    license: strip(m.licenseurl),
    files,
    best: files[0] ?? null,
  };
}
