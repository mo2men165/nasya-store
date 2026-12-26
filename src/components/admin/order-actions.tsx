"use client";
import { Printer } from "lucide-react";
import { useState, useTransition } from "react";
import { saveOrderNote, setOrderStatus, type Result } from "@/actions/admin";
import { NEXT_STATUS, type OrderStatus } from "@/lib/types";

const VERB: Partial<Record<OrderStatus, string>> = { confirmed: "Confirm order", shipped: "Mark as shipped", delivered: "Mark as delivered", cancelled: "Cancel order", refused: "Refused at door" };

export function OrderActions({ id, status }: { id: string; status: OrderStatus }) {
  const [pending, start] = useTransition();
  const [res, setRes] = useState<Result | null>(null);
  const go = (to: OrderStatus) => {
    if ((to === "cancelled" || to === "refused") && !confirm(`${VERB[to]}? This can't be undone. The items go back into stock.`)) return;
    start(async () => setRes(await setOrderStatus(id, to)));
  };
  return (
    <div className="no-print">
      <div className="flex flex-wrap gap-2">
        {NEXT_STATUS[status].map((s, i) => <button key={s} className={i ? "btn-line" : "btn"} disabled={pending} onClick={() => go(s)}>{VERB[s]}</button>)}
        <button className="btn-line" onClick={() => window.print()}><Printer className="size-5" />Print slip</button>
      </div>
      <p role="status" className={`mt-2 text-sm font-medium ${res?.ok ? "text-ok" : "text-sale"}`}>{res?.message}</p>
    </div>
  );
}

export function OrderNote({ id, note }: { id: string; note: string }) {
  const [value, setValue] = useState(note);
  const [saved, setSaved] = useState(note);
  const [pending, start] = useTransition();
  return (
    <div>
      <label className="font-semibold" htmlFor="note">Team note</label><p className="text-sm text-muted">Only your team sees this.</p>
      <textarea id="note" rows={3} maxLength={1000} className="field mt-2" value={value} onChange={(e) => setValue(e.target.value)} />
      <button className="btn-line mt-2" disabled={pending || value === saved} onClick={() => start(async () => { if ((await saveOrderNote(id, value)).ok) setSaved(value); })}>{pending ? "Saving…" : value === saved && saved ? "Saved" : "Save note"}</button>
    </div>
  );
}
