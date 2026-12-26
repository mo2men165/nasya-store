"use client";
import { useLang } from "@/components/store/use-lang";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const { t } = useLang();
  return <div className="wrap grid justify-items-center gap-4 py-24 text-center"><h1 className="text-3xl">{t.errorTitle}</h1><p className="text-muted">{t.errorBody}</p><button className="btn" onClick={reset}>{t.retry}</button></div>;
}
