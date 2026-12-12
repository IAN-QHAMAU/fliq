import "server-only";
import type { Title, TitleDetail, MediaType, Person, Season, Episode, Video, Providers } from "./types";

const API = "https://api.themoviedb.org/3";

export class TmdbMissingKeyError extends Error {
  constructor() {
    super("TMDB_API_KEY is not set. Add it to your environment (see .env.example).");
  }
}

export function hasTmdbKey() {
  return Boolean(process.env.TMDB_API_KEY?.trim());
}

/** Low-level fetch. Accepts either a v3 API key or a v4 read-access token. */
export async function tmdb<T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
  revalidate = 3600,
): Promise<T> {
  const key = process.env.TMDB_API_KEY?.trim();
  if (!key) throw new TmdbMissingKeyError();

  const url = new URL(API + path);
  const headers: Record<string, string> = { accept: "application/json" };
  // v4 tokens are JWTs and start with "eyJ"
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
  else url.searchParams.set("api_key", key);
  url.searchParams.set("language", "en-US");
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));

  const res = await fetch(url, { headers, next: { revalidate } });
  if (!res.ok) throw new Error(`TMDB ${res.status} for ${path}`);
  return res.json() as Promise<T>;
}

/* ---------- normalisers ---------- */

type RawItem = {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  genre_ids?: number[];
  original_language?: string;
};

function toTitle(r: RawItem, fallback: MediaType): Title {
  const mediaType: MediaType = r.media_type === "tv" ? "tv" : r.media_type === "movie" ? "movie" : fallback;
  return {
    id: r.id,
    mediaType,
    title: r.title ?? r.name ?? "Untitled",
    overview: r.overview ?? "",
    posterPath: r.poster_path ?? null,
    backdropPath: r.backdrop_path ?? null,
    date: r.release_date || r.first_air_date || "",
    voteAverage: r.vote_average ?? 0,
    genreIds: r.genre_ids ?? [],
  };
}

const usable = (t: Title) => Boolean(t.backdropPath || t.posterPath);

async function list(path: string, type: MediaType, params: Record<string, string | number | undefined> = {}) {
  const data = await tmdb<{ results: RawItem[]; total_pages?: number }>(path, params);
  return data.results.map((r) => toTitle(r, type)).filter(usable);
}

/* ---------- lists ---------- */

export const getTrending = (type: "all" | MediaType = "all", window: "day" | "week" = "week") =>
  list(`/trending/${type}/${window}`, type === "all" ? "movie" : type);

export const getNowPlaying = (region?: string) => list("/movie/now_playing", "movie", { region });
export const getUpcoming = (region?: string) => list("/movie/upcoming", "movie", { region });
export const getPopular = (type: MediaType) => list(`/${type}/popular`, type);
export const getTopRated = (type: MediaType) => list(`/${type}/top_rated`, type);
export const getAiringTv = () => list("/tv/on_the_air", "tv");

export async function discover(
  type: MediaType,
  params: Record<string, string | number | undefined>,
  page = 1,
): Promise<{ items: Title[]; totalPages: number }> {
  const data = await tmdb<{ results: RawItem[]; total_pages: number }>(`/discover/${type}`, {
    sort_by: "popularity.desc",
    include_adult: "false",
    "vote_count.gte": 150,
    page,
    ...params,
  });
  return { items: data.results.map((r) => toTitle(r, type)).filter(usable), totalPages: Math.min(data.total_pages, 500) };
}

/** Titles a region can stream legally at no cost (free or ad-supported services such as Tubi, Pluto TV, Plex, Crunchyroll). */
export const freeParams = (region: string) => ({
  watch_region: region,
  with_watch_monetization_types: "free|ads",
  "vote_count.gte": 50,
});
export const getFree = (type: MediaType, region: string, page = 1) => discover(type, freeParams(region), page);

/** Titles on any of the given streaming apps (subscription or free) in a region. */
export const getOnServices = (type: MediaType, region: string, services: number[], page = 1) =>
  discover(type, { watch_region: region, with_watch_providers: services.join("|"), with_watch_monetization_types: "flatrate|free|ads", "vote_count.gte": 50 }, page);

/** Streaming apps available in a region (films + series merged), most popular first. */
export async function getRegionServices(region: string) {
  type P = { provider_id: number; provider_name: string; logo_path: string; display_priorities?: Record<string, number>; display_priority: number };
  const [m, t] = await Promise.all(
    (["movie", "tv"] as const).map((k) => tmdb<{ results: P[] }>(`/watch/providers/${k}`, { watch_region: region }, 86400).then((r) => r.results).catch(() => [] as P[])),
  );
  const byId = new Map<number, P>();
  for (const p of [...m, ...t]) if (!byId.has(p.provider_id)) byId.set(p.provider_id, p);
  return [...byId.values()]
    .sort((a, b) => (a.display_priorities?.[region] ?? a.display_priority) - (b.display_priorities?.[region] ?? b.display_priority))
    .slice(0, 60)
    .map((p) => ({ id: p.provider_id, name: p.provider_name, logoPath: p.logo_path }));
}

export async function search(query: string, page = 1) {
  const data = await tmdb<{ results: (RawItem & { media_type: string; profile_path?: string; known_for_department?: string })[]; total_pages: number }>(
    "/search/multi",
    { query, page, include_adult: "false" },
    600,
  );
  const titles = data.results.filter((r) => r.media_type === "movie" || r.media_type === "tv").map((r) => toTitle(r, "movie"));
  const people: Person[] = data.results
    .filter((r) => r.media_type === "person" && r.profile_path)
    .map((r) => ({ id: r.id, name: r.name ?? "", role: r.known_for_department ?? "", profilePath: r.profile_path ?? null }));
  return { titles, people, totalPages: data.total_pages };
}

/* ---------- details ---------- */

type RawDetail = RawItem & {
  tagline?: string;
  runtime?: number;
  episode_run_time?: number[];
  genres?: { id: number; name: string }[];
  number_of_seasons?: number;
  seasons?: { season_number: number; name: string; episode_count: number; poster_path: string | null; air_date: string | null }[];
  status?: string;
  credits?: {
    cast: { id: number; name: string; character: string; profile_path: string | null }[];
    crew: { id: number; name: string; job: string; profile_path: string | null }[];
  };
  created_by?: { id: number; name: string }[];
  videos?: { results: { key: string; site: string; type: string; name: string; official: boolean; size: number }[] };
  recommendations?: { results: RawItem[] };
  similar?: { results: RawItem[] };
  release_dates?: { results: { iso_3166_1: string; release_dates: { certification: string }[] }[] };
  content_ratings?: { results: { iso_3166_1: string; rating: string }[] };
  images?: { logos: { file_path: string; iso_639_1: string | null; width: number }[] };
};

function pickVideos(raw: RawDetail): Video[] {
  const vids = (raw.videos?.results ?? []).filter((v) => v.site === "YouTube");
  const rank = (v: (typeof vids)[number]) =>
    (v.type === "Trailer" ? 100 : v.type === "Teaser" ? 50 : 0) + (v.official ? 20 : 0) + (v.size >= 1080 ? 10 : 0);
  return vids
    .sort((a, b) => rank(b) - rank(a))
    .slice(0, 8)
    .map((v) => ({ key: v.key, name: v.name, type: v.type }));
}

function certification(raw: RawDetail, region: string): string | null {
  const pick = (cc: string) =>
    raw.release_dates?.results.find((r) => r.iso_3166_1 === cc)?.release_dates.find((d) => d.certification)?.certification ||
    raw.content_ratings?.results.find((r) => r.iso_3166_1 === cc)?.rating;
  return pick(region) || pick("US") || null;
}

export async function getDetail(type: MediaType, id: string | number, region = "US"): Promise<TitleDetail> {
  const append = type === "movie" ? "credits,videos,recommendations,similar,release_dates,images" : "credits,videos,recommendations,similar,content_ratings,images";
  const raw = await tmdb<RawDetail>(`/${type}/${id}`, { append_to_response: append, include_image_language: "en,null" });
  const base = toTitle(raw, type);
  const recs = (raw.recommendations?.results.length ? raw.recommendations.results : raw.similar?.results ?? [])
    .map((r) => toTitle(r, type))
    .filter(usable)
    .slice(0, 18);
  const director =
    type === "movie"
      ? raw.credits?.crew.find((c) => c.job === "Director")?.name ?? null
      : raw.created_by?.map((c) => c.name).join(", ") || null;
  const logo = raw.images?.logos.find((l) => l.iso_639_1 === "en") ?? raw.images?.logos[0];

  return {
    ...base,
    tagline: raw.tagline ?? "",
    runtime: raw.runtime ?? raw.episode_run_time?.[0] ?? null,
    genres: raw.genres?.map((g) => g.name) ?? [],
    status: raw.status ?? "",
    certification: certification(raw, region),
    director,
    logoPath: logo?.file_path ?? null,
    cast: (raw.credits?.cast ?? []).slice(0, 16).map((c) => ({ id: c.id, name: c.name, role: c.character, profilePath: c.profile_path })),
    videos: pickVideos(raw),
    recommendations: recs,
    seasons:
      raw.seasons
        ?.filter((s) => s.season_number > 0)
        .map((s) => ({ number: s.season_number, name: s.name, episodeCount: s.episode_count, posterPath: s.poster_path, airDate: s.air_date })) ?? [],
  };
}

export async function getSeason(tvId: string | number, season: number): Promise<{ season: Season; episodes: Episode[] }> {
  const raw = await tmdb<{
    season_number: number;
    name: string;
    poster_path: string | null;
    air_date: string | null;
    episodes: { episode_number: number; name: string; overview: string; still_path: string | null; air_date: string | null; runtime: number | null; vote_average: number }[];
  }>(`/tv/${tvId}/season/${season}`);
  return {
    season: { number: raw.season_number, name: raw.name, episodeCount: raw.episodes.length, posterPath: raw.poster_path, airDate: raw.air_date },
    episodes: raw.episodes.map((e) => ({
      number: e.episode_number,
      name: e.name,
      overview: e.overview,
      stillPath: e.still_path,
      airDate: e.air_date,
      runtime: e.runtime,
      voteAverage: e.vote_average,
    })),
  };
}

export async function getProviders(type: MediaType, id: string | number, region: string): Promise<Providers | null> {
  const raw = await tmdb<{
    results: Record<
      string,
      { link: string; flatrate?: RawProvider[]; free?: RawProvider[]; ads?: RawProvider[]; rent?: RawProvider[]; buy?: RawProvider[] }
    >;
  }>(`/${type}/${id}/watch/providers`, {}, 21600);
  const r = raw.results[region.toUpperCase()];
  if (!r) return null;
  const map = (xs?: RawProvider[]) =>
    (xs ?? []).sort((a, b) => a.display_priority - b.display_priority).map((p) => ({ id: p.provider_id, name: p.provider_name, logoPath: p.logo_path }));
  return {
    link: r.link,
    stream: map(r.flatrate),
    free: [...map(r.free), ...map(r.ads)],
    rent: map(r.rent),
    buy: map(r.buy),
  };
}
type RawProvider = { provider_id: number; provider_name: string; logo_path: string; display_priority: number };

/** Extra bits for the home hero: title logo, best trailer, runtime, certification. */
export async function getHeroExtras(type: MediaType, id: number) {
  try {
    const d = await getDetail(type, id);
    return { logoPath: d.logoPath, videos: d.videos.slice(0, 4), runtime: d.runtime, certification: d.certification, genres: d.genres.slice(0, 3) };
  } catch {
    return { logoPath: null, videos: [], runtime: null, certification: null, genres: [] as string[] };
  }
}

/** A paged generic list endpoint, used by "See all" pages. */
export async function listPage(path: string, type: MediaType, page = 1, params: Record<string, string | number | undefined> = {}) {
  const data = await tmdb<{ results: RawItem[]; total_pages: number }>(path, { page, ...params });
  return { items: data.results.map((r) => toTitle(r, type)).filter(usable), totalPages: Math.min(data.total_pages ?? 1, 500) };
}
