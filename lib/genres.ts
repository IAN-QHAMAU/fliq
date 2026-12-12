import type { MediaType } from "./types";

export const GENRES: Record<number, string> = {
  28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime", 99: "Documentary",
  18: "Drama", 10751: "Family", 14: "Fantasy", 36: "History", 27: "Horror", 10402: "Music",
  9648: "Mystery", 10749: "Romance", 878: "Sci-Fi", 10770: "TV Movie", 53: "Thriller", 10752: "War",
  37: "Western", 10759: "Action & Adventure", 10762: "Kids", 10763: "News", 10764: "Reality",
  10765: "Sci-Fi & Fantasy", 10766: "Soap", 10767: "Talk", 10768: "War & Politics",
};

export const genreName = (ids: number[]) => ids.map((i) => GENRES[i]).filter(Boolean)[0] ?? "";

export type Mood = {
  slug: string;
  label: string;
  emoji: string;
  blurb: string;
  /** TMDB discover params per media type */
  movie: Record<string, string | number>;
  tv: Record<string, string | number>;
  hue: number;
};

export const MOODS: Mood[] = [
  { slug: "adrenaline", label: "Adrenaline", emoji: "⚡", blurb: "Car chases, heists and wall-to-wall action.", hue: 12,
    movie: { with_genres: "28|53" }, tv: { with_genres: "10759" } },
  { slug: "feel-good", label: "Feel-good", emoji: "☀️", blurb: "Warm, funny and easy on the heart.", hue: 45,
    movie: { with_genres: "35|10751", without_genres: "27,53" }, tv: { with_genres: "35", without_genres: "80" } },
  { slug: "mind-bending", label: "Mind-bending", emoji: "🌀", blurb: "Twists, puzzles and big ideas.", hue: 265,
    movie: { with_genres: "878,9648" }, tv: { with_genres: "10765|9648" } },
  { slug: "after-dark", label: "After dark", emoji: "🕯️", blurb: "Horror and dread for brave nights.", hue: 0,
    movie: { with_genres: "27" }, tv: { with_genres: "9648", with_keywords: "9882|6152" } },
  { slug: "heart-eyes", label: "Heart eyes", emoji: "💘", blurb: "Romance, swoons and slow burns.", hue: 330,
    movie: { with_genres: "10749" }, tv: { with_genres: "18", with_keywords: "9840" } },
  { slug: "edge-of-seat", label: "Edge of seat", emoji: "🔪", blurb: "Crime and thrillers you can't pause.", hue: 200,
    movie: { with_genres: "80|53" }, tv: { with_genres: "80" } },
  { slug: "epic-worlds", label: "Epic worlds", emoji: "🐉", blurb: "Fantasy, sci-fi and grand adventures.", hue: 150,
    movie: { with_genres: "14|12" }, tv: { with_genres: "10765" } },
  { slug: "animated", label: "Animated", emoji: "🎨", blurb: "Gorgeous animation for every age.", hue: 290,
    movie: { with_genres: "16" }, tv: { with_genres: "16" } },
  { slug: "true-stories", label: "True stories", emoji: "📽️", blurb: "Documentaries and history.", hue: 30,
    movie: { with_genres: "99|36" }, tv: { with_genres: "99" } },
  { slug: "cry-it-out", label: "Cry it out", emoji: "🥲", blurb: "Big, moving dramas.", hue: 220,
    movie: { with_genres: "18", without_genres: "35,28,27", "vote_average.gte": 7.2 }, tv: { with_genres: "18", "vote_average.gte": 7.8 } },
];

export const getMood = (slug: string) => MOODS.find((m) => m.slug === slug);

export const hrefFor = (t: { mediaType: MediaType; id: number }) => `/${t.mediaType}/${t.id}`;

export function year(date?: string | null) {
  return date ? date.slice(0, 4) : "";
}

export function runtimeLabel(min?: number | null) {
  if (!min) return "";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}
