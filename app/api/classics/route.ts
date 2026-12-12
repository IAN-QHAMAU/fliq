import { NextResponse } from "next/server";
import { searchClassics } from "@/lib/archive";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  try {
    const data = await searchClassics({
      shelf: searchParams.get("shelf") ?? undefined,
      q: searchParams.get("q") ?? undefined,
      page: Number(searchParams.get("page")) || 1,
    });
    return NextResponse.json(data, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message, items: [], total: 0 }, { status: 502 });
  }
}
