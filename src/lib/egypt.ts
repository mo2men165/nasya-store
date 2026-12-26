import type { Text, Zone } from "./types";

export const GOVERNORATES: { key: string; name: Text; zone: Zone }[] = [
  { key: "cairo", name: { en: "Cairo", ar: "القاهرة" }, zone: "cairo" },
  { key: "giza", name: { en: "Giza", ar: "الجيزة" }, zone: "cairo" },
  { key: "qalyubia", name: { en: "Qalyubia", ar: "القليوبية" }, zone: "cairo" },
  { key: "alexandria", name: { en: "Alexandria", ar: "الإسكندرية" }, zone: "delta" },
  { key: "beheira", name: { en: "Beheira", ar: "البحيرة" }, zone: "delta" },
  { key: "dakahlia", name: { en: "Dakahlia", ar: "الدقهلية" }, zone: "delta" },
  { key: "damietta", name: { en: "Damietta", ar: "دمياط" }, zone: "delta" },
  { key: "gharbia", name: { en: "Gharbia", ar: "الغربية" }, zone: "delta" },
  { key: "kafr-el-sheikh", name: { en: "Kafr El Sheikh", ar: "كفر الشيخ" }, zone: "delta" },
  { key: "monufia", name: { en: "Monufia", ar: "المنوفية" }, zone: "delta" },
  { key: "sharqia", name: { en: "Sharqia", ar: "الشرقية" }, zone: "delta" },
  { key: "ismailia", name: { en: "Ismailia", ar: "الإسماعيلية" }, zone: "canal" },
  { key: "port-said", name: { en: "Port Said", ar: "بورسعيد" }, zone: "canal" },
  { key: "suez", name: { en: "Suez", ar: "السويس" }, zone: "canal" },
  { key: "fayoum", name: { en: "Fayoum", ar: "الفيوم" }, zone: "upper" },
  { key: "beni-suef", name: { en: "Beni Suef", ar: "بني سويف" }, zone: "upper" },
  { key: "minya", name: { en: "Minya", ar: "المنيا" }, zone: "upper" },
  { key: "assiut", name: { en: "Assiut", ar: "أسيوط" }, zone: "upper" },
  { key: "sohag", name: { en: "Sohag", ar: "سوهاج" }, zone: "upper" },
  { key: "qena", name: { en: "Qena", ar: "قنا" }, zone: "upper" },
  { key: "luxor", name: { en: "Luxor", ar: "الأقصر" }, zone: "upper" },
  { key: "aswan", name: { en: "Aswan", ar: "أسوان" }, zone: "upper" },
  { key: "red-sea", name: { en: "Red Sea", ar: "البحر الأحمر" }, zone: "frontier" },
  { key: "matrouh", name: { en: "Matrouh", ar: "مطروح" }, zone: "frontier" },
  { key: "new-valley", name: { en: "New Valley", ar: "الوادي الجديد" }, zone: "frontier" },
  { key: "north-sinai", name: { en: "North Sinai", ar: "شمال سيناء" }, zone: "frontier" },
  { key: "south-sinai", name: { en: "South Sinai", ar: "جنوب سيناء" }, zone: "frontier" },
];

export const ZONE_NAMES: Record<Zone, string> = {
  cairo: "Greater Cairo",
  delta: "Alexandria & Delta",
  canal: "Canal cities",
  upper: "Upper Egypt",
  frontier: "Red Sea, Sinai & borders",
};

export const governorate = (key: string) => GOVERNORATES.find((g) => g.key === key);

export const latinDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));

/** Accepts 010…, +2010…, 002010…, spaces and Arabic digits; returns 01XXXXXXXXX or null. */
export function normalizePhone(input: string): string | null {
  const digits = latinDigits(input)
    .replace(/\D/g, "")
    .replace(/^(00)?20(?=1)/, "0");
  return /^01[0125]\d{8}$/.test(digits) ? digits : null;
}

export const waLink = (phone: string, text: string) =>
  `https://wa.me/2${phone}?text=${encodeURIComponent(text)}`;
