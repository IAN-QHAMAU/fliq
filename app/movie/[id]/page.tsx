import { notFound } from "next/navigation";
import { TitleView } from "@/components/TitleView";
import { SetupNotice } from "@/components/SetupNotice";
import { getDetail, getProviders, hasTmdbKey } from "@/lib/tmdb";
import { getRegion } from "@/lib/region";
import { img } from "@/lib/images";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  if (!hasTmdbKey() || !/^\d+$/.test(id)) return {};
  const d = await getDetail("movie", id).catch(() => null);
  if (!d) return {};
  const og = img(d.backdropPath, "w1280");
  return { title: d.title, description: d.overview.slice(0, 160), openGraph: { title: d.title, description: d.overview.slice(0, 160), images: og ? [og] : [] } };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  if (!hasTmdbKey()) return <SetupNotice />;
  const region = await getRegion();
  const [d, providers] = await Promise.all([getDetail("movie", id, region).catch(() => null), getProviders("movie", id, region).catch(() => null)]);
  if (!d) notFound();
  return <TitleView d={d} providers={providers} region={region} />;
}
