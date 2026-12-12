import "server-only";
import { cookies } from "next/headers";

export async function getRegion() {
  const c = (await cookies()).get("fliq_region")?.value;
  return (c && /^[A-Z]{2}$/.test(c) ? c : process.env.NEXT_PUBLIC_DEFAULT_REGION || "KE").toUpperCase();
}

/** TMDB provider ids picked under Settings → My services. */
export async function getServices(): Promise<number[]> {
  const c = (await cookies()).get("fliq_services")?.value ?? "";
  return c.split(".").filter((x) => /^\d{1,6}$/.test(x)).map(Number).slice(0, 40);
}
