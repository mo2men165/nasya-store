import Link from "next/link";
import type { ReactNode } from "react";
import type { OrderStatus } from "@/lib/types";

export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-[1.75rem]">{title}</h1><div className="no-print flex flex-wrap gap-2">{children}</div></div>;
}
export const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => <section className={`rounded-lg bg-white p-5 ${className}`}>{children}</section>;
export const Empty = ({ children }: { children: ReactNode }) => <p className="px-5 py-12 text-center text-muted">{children}</p>;

export const STATUS_LABEL: Record<OrderStatus, string> = { pending: "To confirm", confirmed: "To ship", shipped: "On the way", delivered: "Delivered", cancelled: "Cancelled", refused: "Refused at door" };
const TONE: Record<OrderStatus, string> = { pending: "bg-sun/20 text-[#7a4700]", confirmed: "bg-sign/10 text-sign", shipped: "bg-sign/10 text-sign", delivered: "bg-ok/12 text-ok", cancelled: "bg-line text-ink", refused: "bg-sale/12 text-sale" };
export const Status = ({ s }: { s: OrderStatus }) => <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-sm font-semibold ${TONE[s]}`}>{STATUS_LABEL[s]}</span>;

export function Tabs({ items, current }: { items: { href: string; label: string; value: string; count?: number }[]; current: string }) {
  return <div className="rail mb-4 !gap-1.5">{items.map((i) => <Link key={i.value} href={i.href} aria-current={i.value === current ? "page" : undefined} className={`flex min-h-11 items-center gap-2 rounded-md px-3.5 font-medium ${i.value === current ? "bg-ink text-white" : "bg-white hover:bg-line"}`}>{i.label}{i.count !== undefined && <span className="text-sm opacity-75">{i.count}</span>}</Link>)}</div>;
}

export function SearchBox({ q, placeholder, hidden = {} }: { q: string; placeholder: string; hidden?: Record<string, string> }) {
  return <form className="mb-4 flex gap-2">{Object.entries(hidden).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}<input type="search" name="q" defaultValue={q} placeholder={placeholder} aria-label={placeholder} className="field max-w-md" /><button className="btn-line">Search</button></form>;
}

export function Pager({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages < 2) return null;
  return <nav aria-label="Pages" className="mt-4 flex items-center justify-between">{page > 1 ? <Link className="btn-line" href={href(page - 1)}>Previous</Link> : <span />}<span className="text-muted">Page {page} of {pages}</span>{page < pages ? <Link className="btn-line" href={href(page + 1)}>Next</Link> : <span />}</nav>;
}
export const escapeRegex = (s: string) => s.slice(0, 60).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
