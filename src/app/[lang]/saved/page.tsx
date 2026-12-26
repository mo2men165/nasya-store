import type { Metadata } from "next";
import { SavedList } from "@/components/store/saved-list";
import { asLang, dict } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { return { title: dict(asLang((await params).lang)).savedTitle, robots: { index: false } }; }
export default async function Saved({ params }: Props) {
  return <div className="wrap pt-8 lg:pt-12"><h1 className="mb-7 text-[2rem] lg:text-5xl">{dict(asLang((await params).lang)).savedTitle}</h1><SavedList /></div>;
}
