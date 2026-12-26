import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { governorate } from "@/lib/egypt";
import { OrderModel } from "@/lib/models";

/** Quote every cell, and defuse values a spreadsheet would run as a formula. */
const cell = (v: unknown) => {
  const s = String(v ?? "");
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

export async function GET() {
  await requireAdmin();
  await db();
  const orders = await OrderModel.find().sort({ createdAt: -1 }).lean();
  const rows = [
    ["Order", "Date", "Status", "Name", "Phone", "Second phone", "Governorate", "City", "Address", "Items", "Subtotal", "Discount", "Shipping", "Cash to collect", "Notes"],
    ...orders.map((o) => [
      o.number, o.createdAt.toISOString(), o.status, o.customer.name, `${o.customer.phone} `, o.customer.altPhone, governorate(o.customer.governorate)?.name.en,
      o.customer.city, o.customer.address,
      o.items.map((i: { qty: number; sku: string }) => `${i.qty} x ${i.sku}`).join("; "),
      o.subtotal, o.discount, o.shipping, o.total, o.customer.notes,
    ]),
  ];
  return new Response("\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="orders.csv"' },
  });
}
