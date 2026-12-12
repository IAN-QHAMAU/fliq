import { NextResponse } from "next/server";
import { getSeason } from "@/lib/tmdb";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const tv = sp.get("tv");
  const s = Number(sp.get("s"));
  if (!tv || !/^\d+$/.test(tv) || !Number.isInteger(s) || s < 0) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  try {
    return NextResponse.json(await getSeason(tv, s), { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
