import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Footer } from "@/components/store/footer";
import { Header } from "@/components/store/header";
import { BRAND } from "@/lib/brand";
import { alexandria } from "@/lib/fonts";
import { asLang, dict } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import "../globals.css";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#0f3bbf", viewportFit: "cover" };

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const lang = asLang((await params).lang);
  const t = dict(lang);
  return {
    metadataBase: new URL(BRAND.url),
    title: { default: `${BRAND[lang]} | ${t.heroTitle}`, template: `%s | ${BRAND[lang]}` },
    description: t.heroBody,
    openGraph: { siteName: BRAND[lang], locale: lang === "ar" ? "ar_EG" : "en_US" },
  };
}

export default async function StoreLayout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const raw = (await params).lang;
  if (raw !== "en" && raw !== "ar") notFound();
  const settings = await getSettings();
  return (
    <html lang={raw} dir={dict(raw).dir} className={alexandria.variable}>
      <body>
        <Header announcements={settings.announcements} />
        <main className="min-h-[60vh]">{children}</main>
        <Footer lang={raw} whatsapp={settings.whatsapp} />
      </body>
    </html>
  );
}
