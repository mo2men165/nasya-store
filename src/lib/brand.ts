/** Placeholder brand. Change it here and it changes everywhere. */
export const BRAND = {
  en: "Nasya",
  ar: "ناصية",
  email: "hello@nasya.example",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
};
