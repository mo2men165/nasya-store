import { BRAND } from "@/lib/brand";

export function Logo({ large = false }: { large?: boolean }) {
  return (
    <span className={`sign leading-none ${large ? "px-7 pb-4 pt-3" : "px-3.5 pb-2 pt-1.5"}`}>
      <span lang="ar" className={`font-extrabold ${large ? "text-4xl leading-normal" : "text-lg leading-tight"}`}>{BRAND.ar}</span>
      <span lang="en" className={`font-semibold ${large ? "text-lg" : "text-[0.7rem]"}`}>{BRAND.en}</span>
    </span>
  );
}
