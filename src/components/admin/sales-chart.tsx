"use client";
import { useState } from "react";
import { money } from "@/lib/format";

export type Day = { day: string; label: string; total: number; orders: number };

function niceMax(v: number) {
  const p = 10 ** Math.floor(Math.log10(Math.max(v, 100)));
  return [1, 2, 4, 5, 8, 10].map((m) => m * p).find((m) => m >= v)!;
}

/** One series, so one colour and no legend. Hover, tap or arrow through days; the table holds every value. */
export function SalesChart({ days }: { days: Day[] }) {
  const [at, setAt] = useState<number | null>(null);
  const max = niceMax(Math.max(...days.map((d) => d.total)));
  const cur = at === null ? null : days[at];
  return (
    <div>
      <div className="flex gap-3">
        <div className="flex h-56 w-9 shrink-0 flex-col justify-between text-end text-xs text-muted" aria-hidden>{[max, max / 2, 0].map((v) => <span key={v} className="-my-2">{v >= 1000 ? `${v / 1000}K` : v}</span>)}</div>
        <div className="relative h-56 min-w-0 flex-1" onMouseLeave={() => setAt(null)}>
          {[0, 50, 100].map((y) => <span key={y} className="absolute inset-x-0 border-t border-line" style={{ top: `${y}%` }} />)}
          <div className="absolute inset-0 flex" role="group" aria-label="Sales per day">
            {days.map((d, i) => (
              <button key={d.day} type="button" className="flex h-full min-w-0 flex-1 items-end justify-center px-px outline-offset-0" onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} onClick={() => setAt(i)} aria-label={`${d.label}: ${money(d.total)}, ${d.orders} orders`}>
                <span className={`block w-full max-w-6 rounded-t bg-sign transition-opacity ${at !== null && at !== i ? "opacity-40" : ""}`} style={{ height: `${(d.total / max) * 100}%` }} />
              </button>
            ))}
          </div>
          {cur && at !== null && <div className="pointer-events-none absolute -top-2 z-10 w-36 rounded-md bg-ink px-3 py-2 text-sm text-white" style={{ left: `clamp(0px, calc(${((at + 0.5) / days.length) * 100}% - 4.5rem), calc(100% - 9rem))` }}><b className="block">{money(cur.total)}</b>{cur.label}, {cur.orders} {cur.orders === 1 ? "order" : "orders"}</div>}
        </div>
      </div>
      <div className="ms-12 mt-2 flex justify-between text-xs text-muted" aria-hidden>{[0, Math.floor(days.length / 2), days.length - 1].map((i) => <span key={i}>{days[i].label}</span>)}</div>
      <details className="mt-3"><summary className="cursor-pointer text-sm text-muted">Show as table</summary><div className="mt-2 max-h-64 overflow-auto"><table className="w-full text-sm"><thead><tr className="text-start text-muted"><th className="text-start font-medium">Day</th><th className="text-end font-medium">Orders</th><th className="text-end font-medium">Sales</th></tr></thead><tbody>{days.map((d) => <tr key={d.day} className="border-t border-line"><td className="py-1">{d.label}</td><td className="text-end">{d.orders}</td><td className="text-end">{money(d.total)}</td></tr>)}</tbody></table></div></details>
    </div>
  );
}
