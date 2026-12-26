"use client";
import { useState, useTransition } from "react";
import { setStock } from "@/actions/admin";

export function StockInput({ productId, color, size, stock, label }: { productId: string; color: string; size: string; stock: number; label: string }) {
  const [was, setWas] = useState(stock);
  const [value, setValue] = useState(String(stock));
  const [note, setNote] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();
  // Pick up orders that came in when the page refreshes itself.
  const [seen, setSeen] = useState(stock);
  if (stock !== seen) { setSeen(stock); setWas(stock); setValue(String(stock)); }
  const save = () => {
    if (value === "" || Number(value) === was) { setValue(String(was)); return; }
    start(async () => {
      const r = await setStock(productId, color, size, Number(value), was);
      setNote(r);
      if (r.stock !== undefined) { setWas(r.stock); setValue(String(r.stock)); setTimeout(() => setNote(null), 1800); }
    });
  };
  const n = Number(value);
  return (
    <div className="w-[4.6rem]">
      <label className="block text-sm font-semibold">{size}
        <input aria-label={`${label}, ${size}`} inputMode="numeric" value={value} disabled={pending} onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, 5))} onBlur={save} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} onFocus={(e) => e.currentTarget.select()}
          className={`field !min-h-11 !px-2 !py-1 text-center !font-semibold ${n === 0 ? "!border-sale !bg-sale/10 text-sale" : n < 5 ? "!border-sun !bg-sun/15" : ""}`} /></label>
      <span role="status" className={`block text-xs ${note?.ok ? "text-ok" : "text-sale"}`}>{note?.message}</span>
    </div>
  );
}
