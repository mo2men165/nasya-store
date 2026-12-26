import type { Metadata } from "next";
import { TrackForm } from "@/components/store/track-form";
import { asLang, dict } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { return { title: dict(asLang((await params).lang)).track }; }
export default async function Track({ params }: Props) {
  const t = dict(asLang((await params).lang));
  return <div className="wrap max-w-lg pt-10 lg:pt-20"><h1 className="text-[2rem] lg:text-5xl">{t.trackTitle}</h1><p className="mt-3">{t.trackBody}</p><TrackForm /></div>;
}
