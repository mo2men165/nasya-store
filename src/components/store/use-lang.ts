"use client";
import { useParams } from "next/navigation";
import { asLang, dict } from "@/lib/i18n";

export function useLang() {
  const lang = asLang(String(useParams().lang));
  return { lang, t: dict(lang) };
}
