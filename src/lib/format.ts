import type { Lang } from "./types";

export function money(amount: number, lang: Lang = "en") {
  const n = Math.round(amount).toLocaleString("en-US");
  return lang === "ar" ? `${n} ج.م` : `EGP ${n}`;
}

export function date(value: string | Date, lang: Lang = "en", withTime = false) {
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", {
    day: "numeric",
    month: "short",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
    timeZone: "Africa/Cairo",
  }).format(new Date(value));
}
