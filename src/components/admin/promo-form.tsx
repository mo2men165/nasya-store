"use client";
import { useActionState, useState, useTransition } from "react";
import { createPromo, togglePromo } from "@/actions/admin";

export function PromoForm() {
  const [res, action, pending] = useActionState(createPromo, null);
  const [type, setType] = useState("percent");
  return (
    <form action={action} className="space-y-4 rounded-lg bg-white p-5">
      <h2 className="text-lg">New code</h2>
      <label className="block font-medium">Code<input name="code" required maxLength={20} placeholder="SUMMER15" className="field mt-1 uppercase" /></label>
      <label className="block font-medium">Gives<select name="type" className="field mt-1" value={type} onChange={(e) => setType(e.target.value)}><option value="percent">Percentage off</option><option value="fixed">Fixed amount off</option><option value="shipping">Free delivery</option></select></label>
      {type === "shipping" ? <input type="hidden" name="value" value="0" /> : <label className="block font-medium">{type === "percent" ? "Percent" : "Amount (EGP)"}<input name="value" required type="number" min={1} max={type === "percent" ? 90 : undefined} className="field mt-1" /></label>}
      <label className="block font-medium">Smallest order (EGP)<input name="minSubtotal" type="number" min={0} defaultValue={0} className="field mt-1" /></label>
      <div className="grid grid-cols-2 gap-3"><label className="font-medium">Total uses<input name="maxUses" type="number" min={1} placeholder="No limit" className="field mt-1" /></label><label className="font-medium">Last day<input name="expiresAt" type="date" className="field mt-1" /></label></div>
      {res && <p role="status" className={`font-medium ${res.ok ? "text-ok" : "text-sale"}`}>{res.message}</p>}
      <button className="btn w-full" disabled={pending}>Create code</button>
    </form>
  );
}
export function PromoToggle({ id, active }: { id: string; active: boolean }) {
  const [pending, start] = useTransition();
  return <button className="btn-line !min-h-11 !py-1.5" disabled={pending} onClick={() => start(() => togglePromo(id, !active))}>{active ? "Turn off" : "Turn on"}</button>;
}
