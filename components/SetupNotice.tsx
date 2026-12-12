import Link from "next/link";
import * as I from "./Icons";
import { Stub } from "./Stub";

export function SetupNotice() {
  return (
    <div className="page" style={{ maxWidth: 760 }}>
      <div className="mood-head" style={{ marginBottom: 8 }}>
        <Stub mood="searching" size={90} tilt={-6} />
        <div>
          <p className="eyebrow">One quick step</p>
          <h1 className="page-title display" style={{ margin: "6px 0 0" }}>Connect TMDB</h1>
        </div>
      </div>
      <p className="muted" style={{ fontSize: 17 }}>
        fliq gets posters, trailers and “where to watch” data from The Movie Database. It needs a free API key.
      </p>
      <ol style={{ lineHeight: 2, paddingLeft: 20 }}>
        <li>Create a free account at <a href="https://www.themoviedb.org/signup" target="_blank" rel="noreferrer" style={{ color: "var(--accent)" }}>themoviedb.org</a>.</li>
        <li>Open <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noreferrer" style={{ color: "var(--accent)" }}>Settings → API</a> and copy the <b>API Read Access Token</b> (or the API Key).</li>
        <li>On Vercel: Project → Settings → Environment Variables → add <code>TMDB_API_KEY</code>, then redeploy. Locally, put it in <code>.env.local</code>.</li>
      </ol>
      <div className="notice" style={{ marginTop: 20 }}>
        <I.Info />
        <span>You don’t need a key for <b>My Library</b> or <b>Classics</b>. Those work right now.</span>
      </div>
      <div className="hero-cta" style={{ marginTop: 24 }}>
        <Link href="/library" className="btn btn-primary"><I.Library /> Open My Library</Link>
        <Link href="/classics" className="btn btn-line"><I.Film /> Browse classics</Link>
      </div>
    </div>
  );
}
