# fliq

Your pocket movie house. An installable PWA for discovering films and series, watching your own movies in full quality offline, and finding where to stream new releases.

## Features

- **Discover**: trending, in theaters, top rated, mood-based browsing, search, full detail pages with cast, trailers and seasons.
- **Where to watch**: legal streaming, rent and buy options for your country (JustWatch data via TMDB).
- **My Library**: add your own video files. They are stored on the device at their original quality and play offline.
- **Classics**: public-domain films from the Internet Archive. Stream them or save them offline.
- **Player**: resume, subtitles (.srt/.vtt), speed, fit/fill, picture-in-picture, keyboard shortcuts, double-tap to seek, lock-screen controls.
- **PWA**: installable, offline app shell, "Open with fliq" for video files, share-to-fliq on Android.

## Run locally

```bash
npm install
cp .env.example .env.local   # then add your TMDB key
npm run dev
```

## Deploy (Vercel)

1. Import the repo on Vercel.
2. Settings → Environments → Production → Branch Tracking: set the branch to deploy (e.g. `fliq-updates`).
3. Settings → Environment Variables: add `TMDB_API_KEY`, optionally `YOUTUBE_API_KEY` (YouTube Data API v3, turns on "Free in fliq") and `NEXT_PUBLIC_DEFAULT_REGION` (default `KE`).
4. Redeploy.

Library and Classics work without a TMDB key.

## Credits

Film & TV data from [TMDB](https://www.themoviedb.org). This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability by JustWatch. Classics from the [Internet Archive](https://archive.org).
