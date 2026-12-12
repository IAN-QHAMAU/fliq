import { NextResponse } from "next/server";
import { getRegionServices, hasTmdbKey } from "@/lib/tmdb";

export async function GET(req: Request) {
  const region = (new URL(req.url).searchParams.get("region") ?? "").toUpperCase();
  if (!/^[A-Z]{2}$/.test(region) || !hasTmdbKey()) return NextResponse.json({ services: [] }, { status: 400 });
  const services = await getRegionServices(region).catch(() => []);
  return NextResponse.json({ services }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
}
