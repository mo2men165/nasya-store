import { TOP_CHART, WAIST_CHART } from "@/lib/sizing";
import type { Lang } from "@/lib/types";

export function SizeTable({ kind, lang }: { kind: "top" | "waist"; lang: Lang }) {
  const ar = lang === "ar";
  const head = kind === "top" ? (ar ? ["المقاس", "عرض الصدر", "الطول"] : ["Size", "Chest width", "Length"]) : ar ? ["المقاس", "محيط الوسط", "الطول"] : ["Size", "Waist", "Length"];
  return (
    <table className="w-full text-start">
      <caption className="mb-2 text-start font-semibold">{kind === "top" ? (ar ? "الأجزاء العلوية والمقاسات بالحروف (سم)" : "Tops and letter sizes (cm)") : ar ? "البناطيل (سم)" : "Trousers (cm)"}</caption>
      <thead><tr className="border-b border-ink">{head.map((h) => <th key={h} className="py-2 text-start text-sm font-semibold">{h}</th>)}</tr></thead>
      <tbody>{(kind === "top" ? TOP_CHART : WAIST_CHART).map((r) => <tr key={r[0]} className="border-b border-line">{r.map((c, i) => <td key={i} className={`py-2.5 ${i ? "" : "font-bold"}`}>{c}</td>)}</tr>)}</tbody>
    </table>
  );
}
