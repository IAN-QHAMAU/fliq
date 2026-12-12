export type MediaType = "movie" | "tv";

export type Title = {
  id: number;
  mediaType: MediaType;
  title: string;
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  date: string;
  voteAverage: number;
  genreIds: number[];
};

export type Person = { id: number; name: string; role: string; profilePath: string | null };
export type Video = { key: string; name: string; type: string };
export type Season = { number: number; name: string; episodeCount: number; posterPath: string | null; airDate: string | null };
export type Episode = {
  number: number;
  name: string;
  overview: string;
  stillPath: string | null;
  airDate: string | null;
  runtime: number | null;
  voteAverage: number;
};

export type TitleDetail = Title & {
  tagline: string;
  runtime: number | null;
  genres: string[];
  status: string;
  certification: string | null;
  director: string | null;
  logoPath: string | null;
  cast: Person[];
  videos: Video[];
  recommendations: Title[];
  seasons: Season[];
};

export type Provider = { id: number; name: string; logoPath: string };
export type Providers = { link: string; stream: Provider[]; free: Provider[]; rent: Provider[]; buy: Provider[] };

/** Minimal shape kept on-device for watchlist / history. */
export type SavedTitle = Pick<Title, "id" | "mediaType" | "title" | "posterPath" | "backdropPath" | "date" | "voteAverage"> & {
  savedAt: number;
};
