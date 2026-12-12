/**
 * TMDB image URLs. Sizes are picked for sharpness on high-DPI screens:
 * cards use w780 (≈2x a 390px card), heroes use "original".
 */
const BASE = "https://image.tmdb.org/t/p/";

export type ImgSize = "w92" | "w185" | "w300" | "w342" | "w500" | "w780" | "w1280" | "h632" | "original";

export function img(path: string | null | undefined, size: ImgSize = "w780") {
  return path ? `${BASE}${size}${path}` : null;
}

/** srcset so the browser picks the sharpest image the screen can use. */
export function backdropSrcSet(path: string | null | undefined) {
  if (!path) return undefined;
  return `${BASE}w780${path} 780w, ${BASE}w1280${path} 1280w, ${BASE}original${path} 3840w`;
}

export function posterSrcSet(path: string | null | undefined) {
  if (!path) return undefined;
  return `${BASE}w342${path} 342w, ${BASE}w500${path} 500w, ${BASE}w780${path} 780w`;
}
