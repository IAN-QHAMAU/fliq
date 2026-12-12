import "server-only";
import { cookies } from "next/headers";

export async function getRegion() {
  const c = (await cookies()).get("fliq_region")?.value;
  return (c && /^[A-Z]{2}$/.test(c) ? c : process.env.NEXT_PUBLIC_DEFAULT_REGION || "KE").toUpperCase();
}
