import "server-only";

/**
 * Free full-length films that rights holders publish on their own YouTube channels.
 * They are licensed for free, ad-supported viewing and the uploader allows embedding,
 * so fliq can play them in-app. Only channels run by the studio or distributor belong here.
 */
export const FREE_CHANNELS: { handle: string; name: string }[] = [
  { handle: "@Popcornflix", name: "Popcornflix" },
  { handle: "@FilmRiseMovies", name: "FilmRise Movies" },
  { handle: "@ParamountMovies", name: "Paramount Movies" },
];

const API = "https://www.googleapis.com/youtube/v3";
const MIN_FILM_SECONDS = 60 * 60;

export type FreeFilm = {
  id: string;
  title: string;
  rawTitle: string;
  year: number | null;
  channel: string;
  thumb: string;
  seconds: number;
  publishedAt: string;
  description: string;
};

export const hasYoutubeKey = () => Boolean(process.env.YOUTUBE_API_KEY);

async function yt<T>(path: string, params: Record<string, string>, revalidate: number): Promise<T> {
  const res = await fetch(`${API}${path}?${new URLSearchParams(params)}`, {
    headers: { "X-Goog-Api-Key": process.env.YOUTUBE_API_KEY ?? "", Accept: "application/json" },
    next: { revalidate },
  });
  if (!res.ok) throw new Error(`YouTube ${path} ${res.status}`);
  return res.json() as Promise<T>;
}

/** ISO-8601 duration (PT1H32M10S) to seconds. */
export function isoSeconds(d: string) {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(d);
  if (!m) return 0;
  return (+(m[1] ?? 0)) * 86400 + (+(m[2] ?? 0)) * 3600 + (+(m[3] ?? 0)) * 60 + +(m[4] ?? 0);
}

/** "Hard Target (1993) | FULL MOVIE | Action | Popcornflix" → { title: "Hard Target", year: 1993 }. */
export function cleanTitle(raw: string, channel = ""): { title: string; year: number | null } {
  const yearMatch = /\((19|20)\d{2}\)|\b(19|20)\d{2}\b/.exec(raw);
  const year = yearMatch ? Number(yearMatch[0].replace(/\D/g, "")) : null;
  let t = raw.split(/\s[|｜•]\s|\s[-–—]\s(?=.*(full|movie|film|free|hd|official))/i)[0];
  t = t
    .replace(/\((19|20)\d{2}\)/g, "")
    .replace(/\[[^\]]*\]|\([^)]*(full|movie|film|free|hd|official|english|subtitle)[^)]*\)/gi, "")
    .replace(/\b(full|free|complete)\s+(movie|film)s?\b|\bofficial\b|\bHD\b|\b4K\b/gi, "")
    .replace(new RegExp(channel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), "")
    .replace(/[\s|:,–—-]+$/g, "")
    .replace(/^[\s|:,–—-]+/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return { title: t || raw.trim(), year };
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, "and")
    .replace(/^the\s+|[^a-z0-9]/g, "");

async function uploadsPlaylist(handle: string): Promise<string | null> {
  const r = await yt<{ items?: { contentDetails: { relatedPlaylists: { uploads: string } } }[] }>(
    "/channels",
    { part: "contentDetails", forHandle: handle },
    7 * 86400,
  );
  return r.items?.[0]?.contentDetails.relatedPlaylists.uploads ?? null;
}

type RawVideo = {
  id: string;
  snippet: { title: string; description: string; publishedAt: string; channelTitle: string; thumbnails: Record<string, { url: string; width: number }> };
  contentDetails: { duration: string; regionRestriction?: { allowed?: string[]; blocked?: string[] } };
  status: { embeddable: boolean; privacyStatus: string };
};

type Cached = FreeFilm & { allowed?: string[]; blocked?: string[] };

/** Recent full-length uploads from one channel (two pages of 50 = 100 videos, 4 quota units, cached 6h). */
async function channelFilms(ch: { handle: string; name: string }): Promise<Cached[]> {
  const uploads = await uploadsPlaylist(ch.handle);
  if (!uploads) return [];
  const ids: string[] = [];
  let pageToken = "";
  for (let i = 0; i < 2; i++) {
    const p = await yt<{ items: { contentDetails: { videoId: string } }[]; nextPageToken?: string }>(
      "/playlistItems",
      { part: "contentDetails", playlistId: uploads, maxResults: "50", ...(pageToken ? { pageToken } : {}) },
      21600,
    );
    ids.push(...p.items.map((x) => x.contentDetails.videoId));
    if (!p.nextPageToken) break;
    pageToken = p.nextPageToken;
  }
  const out: Cached[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const v = await yt<{ items: RawVideo[] }>(
      "/videos",
      { part: "snippet,contentDetails,status", id: ids.slice(i, i + 50).join(","), maxResults: "50" },
      21600,
    );
    for (const x of v.items) {
      const seconds = isoSeconds(x.contentDetails.duration);
      if (seconds < MIN_FILM_SECONDS || !x.status.embeddable || x.status.privacyStatus !== "public") continue;
      const th = x.snippet.thumbnails;
      const { title, year } = cleanTitle(x.snippet.title, ch.name);
      out.push({
        id: x.id,
        title,
        rawTitle: x.snippet.title,
        year,
        channel: ch.name,
        thumb: (th.maxres ?? th.standard ?? th.high ?? th.medium ?? th.default)?.url ?? `https://i.ytimg.com/vi/${x.id}/hqdefault.jpg`,
        seconds,
        publishedAt: x.snippet.publishedAt,
        description: x.snippet.description.slice(0, 400),
        allowed: x.contentDetails.regionRestriction?.allowed,
        blocked: x.contentDetails.regionRestriction?.blocked,
      });
    }
  }
  return out;
}

const playableIn = (f: Cached, region: string) => !f.blocked?.includes(region) && (!f.allowed || f.allowed.includes(region));

/** Every in-app free film playable in a region, interleaved across channels so one doesn't dominate. */
export async function getFreeFilms(region: string, channel?: string): Promise<FreeFilm[]> {
  if (!hasYoutubeKey()) return [];
  const chans = FREE_CHANNELS.filter((c) => !channel || c.name === channel);
  const lists = await Promise.all(
    chans.map((c) =>
      channelFilms(c).catch((e) => {
        console.error("[youtube]", c.handle, e?.message);
        return [] as Cached[];
      }),
    ),
  );
  const ok = lists.map((l) => l.filter((f) => playableIn(f, region)));
  const merged: FreeFilm[] = [];
  const seen = new Set<string>();
  for (let i = 0; ok.some((l) => i < l.length); i++)
    for (const l of ok)
      if (l[i] && !seen.has(l[i].id)) {
        seen.add(l[i].id);
        const { allowed: _a, blocked: _b, ...film } = l[i];
        merged.push(film);
      }
  return merged;
}

export async function getFreeFilm(id: string, region: string): Promise<FreeFilm | null> {
  if (!/^[\w-]{11}$/.test(id)) return null;
  return (await getFreeFilms(region)).find((f) => f.id === id) ?? null;
}

/** Match a TMDB title to an in-app free film by name (and year, when both sides have one). */
export async function findFreeFilm(title: string, date: string | null | undefined, region: string): Promise<FreeFilm | null> {
  const films = await getFreeFilms(region).catch(() => []);
  const key = norm(title);
  const y = date ? Number(date.slice(0, 4)) : null;
  return films.find((f) => norm(f.title) === key && (!f.year || !y || Math.abs(f.year - y) <= 1)) ?? null;
}
