"use client";
import { ArrowLeft, ImagePlus, Plus, Trash2, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteProduct, saveProduct, uploadImage, type Result } from "@/actions/admin";
import { CATEGORY_NAMES } from "@/lib/i18n";
import { CATEGORIES, GENDERS, SIZES, type Color, type Product, type Text } from "@/lib/types";

const blank: Text = { en: "", ar: "" };
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Shrinks and re-encodes on the device, so phone photos upload quickly. */
async function shrink(file: File) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("encode"))), "image/jpeg", 0.82));
}

type Row = Color & { uid: string; saved: boolean };
type Cell = { on: boolean; stock: string; was: number | null };

export function ProductForm({ product: p }: { product?: Product }) {
  const router = useRouter();
  const [f, setF] = useState({ name: p?.name ?? blank, description: p?.description ?? blank, fit: p?.fit ?? blank, fabric: p?.fabric ?? blank, category: p?.category ?? "tees", gender: p?.gender ?? "unisex", price: String(p?.price ?? ""), compareAt: String(p?.compareAt ?? ""), fresh: p?.fresh ?? true, active: p?.active ?? true });
  const [colors, setColors] = useState<Row[]>(p?.colors.map((c) => ({ ...c, uid: c.key, saved: true })) ?? [{ uid: "c0", key: "", name: blank, hex: "#17171a", images: [], saved: false }]);
  const [cells, setCells] = useState<Record<string, Cell>>(() => Object.fromEntries((p?.variants ?? []).map((v) => [`${v.color}|${v.size}`, { on: true, stock: String(v.stock), was: v.stock }])));
  const [sizes, setSizes] = useState<string[]>(p ? SIZES.filter((s) => p.variants.some((v) => v.size === s)) : ["S", "M", "L", "XL"]);
  const [link, setLink] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState<string | null>(null);
  const [res, setRes] = useState<Result | null>(null);
  const [pending, start] = useTransition();

  const edit = (uid: string, patch: Partial<Row>) => setColors((cs) => cs.map((c) => (c.uid === uid ? { ...c, ...patch } : c)));
  // New products offer every size; on saved ones, only sizes that exist are ticked.
  const cell = (uid: string, size: string): Cell => cells[`${uid}|${size}`] ?? { on: !p || !colors.find((c) => c.uid === uid)?.saved || !p.variants.some((v) => v.size === size), stock: "0", was: null };
  const setCell = (uid: string, size: string, patch: Partial<Cell>) => setCells((s) => ({ ...s, [`${uid}|${size}`]: { ...cell(uid, size), ...patch } }));

  const upload = async (uid: string, files: FileList | null) => {
    if (!files?.length) return;
    setUploading(uid); setRes(null);
    for (const file of Array.from(files)) {
      try {
        const form = new FormData();
        form.set("file", new File([await shrink(file)], "photo.jpg", { type: "image/jpeg" }));
        const r = await uploadImage(form);
        if (r.url) setColors((cs) => cs.map((c) => (c.uid === uid ? { ...c, images: [...c.images, r.url!] } : c)));
        else setRes({ ok: false, message: r.error ?? "Upload failed." });
      } catch { setRes({ ok: false, message: `${file.name} couldn't be read as a photo.` }); }
    }
    setUploading(null);
  };

  const save = () => start(async () => {
    const keyOf = (c: Row) => (c.saved ? c.key : slug(c.name.en) || c.uid);
    const r = await saveProduct({
      ...f, id: p?.id, price: Number(f.price), compareAt: f.compareAt ? Number(f.compareAt) : null,
      colors: colors.map((c) => ({ key: keyOf(c), name: c.name, hex: c.hex, images: c.images })),
      variants: colors.flatMap((c) => sizes.map((s) => ({ s, x: cell(c.uid, s) })).filter(({ x }) => x.on).map(({ s, x }) => ({ color: keyOf(c), size: s as (typeof SIZES)[number], stock: Number(x.stock) || 0, was: x.was }))),
    });
    setRes(r);
    if (r.ok && !p) router.push(`/admin/products/${r.id}`);
  });

  const pair = (key: "name" | "description" | "fit" | "fabric", label: string, long = false) => (
    <div className="grid gap-3 sm:grid-cols-2">{(["en", "ar"] as const).map((l) => { const props = { className: "field mt-1", dir: l === "ar" ? "rtl" : "ltr", lang: l, value: f[key][l], onChange: (e: { target: { value: string } }) => setF({ ...f, [key]: { ...f[key], [l]: e.target.value } }) }; return <label key={l} className="font-medium">{label} ({l === "en" ? "English" : "Arabic"}){long ? <textarea rows={3} {...props} /> : <input {...props} />}</label>; })}</div>
  );
  const digits = (v: string) => v.replace(/\D/g, "").slice(0, 6);

  return (
    <div className="pb-20">
      <Link href="/admin/products" className="mb-3 inline-flex min-h-10 items-center gap-2 text-muted hover:text-ink"><ArrowLeft className="size-4" />Products</Link>
      <h1 className="mb-6 text-[1.75rem]">{p ? p.name.en : "Add product"}</h1>
      <div className="space-y-4">
        <section className="space-y-4 rounded-lg bg-white p-5">
          <h2 className="text-lg">Basics</h2>{pair("name", "Name")}{pair("description", "Description", true)}
          <div className="grid gap-3 sm:grid-cols-4">
            <label className="font-medium">Category<select className="field mt-1" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as typeof f.category })}>{CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_NAMES[c].en}</option>)}</select></label>
            <label className="font-medium">For<select className="field mt-1 capitalize" value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value as typeof f.gender })}>{GENDERS.map((g) => <option key={g}>{g}</option>)}</select></label>
            <label className="font-medium">Price (EGP)<input className="field mt-1" inputMode="numeric" value={f.price} onChange={(e) => setF({ ...f, price: digits(e.target.value) })} /></label>
            <label className="font-medium">Before discount<input className="field mt-1" inputMode="numeric" placeholder="None" value={f.compareAt} onChange={(e) => setF({ ...f, compareAt: digits(e.target.value) })} /></label>
          </div>
          {pair("fit", "Fit")}{pair("fabric", "Fabric")}
          <div className="flex flex-wrap gap-x-8 gap-y-2">{([["active", "Visible in the store"], ["fresh", "Show as new"]] as const).map(([k, l]) => <label key={k} className="flex min-h-11 items-center gap-3 font-medium"><input type="checkbox" className="size-5 accent-sign" checked={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} />{l}</label>)}</div>
        </section>
        <section className="rounded-lg bg-white p-5">
          <h2 className="mb-1 text-lg">Sizes</h2><p className="mb-3 text-muted">Then set stock per colour below.</p>
          <div className="flex flex-wrap gap-2">{SIZES.map((s) => <button key={s} type="button" aria-pressed={sizes.includes(s)} onClick={() => setSizes(sizes.includes(s) ? sizes.filter((x) => x !== s) : SIZES.filter((x) => x === s || sizes.includes(x)))} className={`min-h-11 min-w-11 rounded-md border px-3 font-medium ${sizes.includes(s) ? "border-sign bg-sign text-white" : "border-ink/25"}`}>{s}</button>)}</div>
        </section>
        {colors.map((c, n) => (
          <section key={c.uid} className="space-y-4 rounded-lg bg-white p-5">
            <div className="flex items-center justify-between"><h2 className="text-lg">{c.name.en || `Colour ${n + 1}`}</h2>{colors.length > 1 && <button className="icon-btn" onClick={() => setColors(colors.filter((x) => x.uid !== c.uid))} aria-label={`Remove ${c.name.en || "colour"}`}><Trash2 className="size-5" /></button>}</div>
            <div className="grid grid-cols-[auto_1fr_1fr] items-end gap-3"><label className="font-medium">Swatch<input type="color" value={c.hex} onChange={(e) => edit(c.uid, { hex: e.target.value })} className="mt-1 block h-12 w-14 rounded-md border border-ink/25 bg-white p-1" /></label><label className="font-medium">Colour (English)<input className="field mt-1" value={c.name.en} onChange={(e) => edit(c.uid, { name: { ...c.name, en: e.target.value } })} /></label><label className="font-medium">Colour (Arabic)<input className="field mt-1" dir="rtl" lang="ar" value={c.name.ar} onChange={(e) => edit(c.uid, { name: { ...c.name, ar: e.target.value } })} /></label></div>
            <div><p className="mb-2 font-medium">Photos <span className="font-normal text-muted">The first one is the cover.</span></p>
              <div className="flex flex-wrap gap-2">
                {c.images.map((src, i) => <div key={src + i} className="relative"><button type="button" onClick={() => edit(c.uid, { images: [src, ...c.images.filter((x) => x !== src)] })} aria-label={i ? "Make cover" : "Cover photo"}><Image src={src} alt="" width={88} height={110} className={`h-[110px] w-[88px] rounded-md bg-wash object-cover ${i ? "" : "outline-3 outline-sign"}`} /></button><button type="button" className="absolute end-1 top-1 grid size-7 place-items-center rounded-full bg-white shadow" onClick={() => edit(c.uid, { images: c.images.filter((_, k) => k !== i) })} aria-label="Remove photo"><X className="size-4" /></button></div>)}
                <label className="grid h-[110px] w-[88px] place-items-center rounded-md border border-dashed border-ink/40 text-center text-sm hover:border-sign focus-within:border-sign"><span className="grid justify-items-center gap-1"><ImagePlus />{uploading === c.uid ? "Uploading…" : "Upload"}</span><input type="file" accept="image/*" multiple className="sr-only" disabled={!!uploading} onChange={(e) => { void upload(c.uid, e.target.files); e.target.value = ""; }} /></label>
              </div>
              <div className="mt-2 flex max-w-lg gap-2"><input className="field" type="url" placeholder="Or paste an image link" aria-label="Image link" value={link[c.uid] ?? ""} onChange={(e) => setLink({ ...link, [c.uid]: e.target.value })} /><button type="button" className="btn-line" disabled={!/^https:\/\/\S+$/.test(link[c.uid] ?? "")} onClick={() => { edit(c.uid, { images: [...c.images, link[c.uid].trim()] }); setLink({ ...link, [c.uid]: "" }); }}>Add</button></div>
            </div>
            <div><p className="mb-2 font-medium">Stock</p><div className="flex flex-wrap gap-3">{sizes.map((s) => { const x = cell(c.uid, s); return <div key={s} className={`w-24 rounded-md border border-line p-2 ${x.on ? "" : "opacity-55"}`}><label className="flex min-h-7 items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-4 accent-sign" checked={x.on} onChange={(e) => setCell(c.uid, s, { on: e.target.checked })} />{s}</label><input aria-label={`${c.name.en} ${s} stock`} className="field !min-h-10 !px-2 !py-1" inputMode="numeric" disabled={!x.on} value={x.stock} onChange={(e) => setCell(c.uid, s, { stock: digits(e.target.value).slice(0, 5) })} /></div>; })}</div></div>
          </section>
        ))}
        <button className="btn-line w-full" onClick={() => setColors([...colors, { uid: `c${Date.now()}`, key: "", name: blank, hex: "#0f3bbf", images: [], saved: false }])}><Plus className="size-5" />Add colour</button>
        {p && <button className="min-h-11 font-medium text-sale underline underline-offset-4" onClick={() => { if (confirm(`Delete ${p.name.en}? Past orders keep their details. To take it off sale for now, untick “Visible in the store” instead.`)) start(() => deleteProduct(p.id)); }}>Delete product</button>}
      </div>
      <div className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-end gap-4 border-t border-line bg-white px-5 py-3 lg:start-60"><p role="status" className={`font-medium ${res?.ok ? "text-ok" : "text-sale"}`}>{res?.message}</p><button className="btn" onClick={save} disabled={pending || !!uploading}>{pending ? "Saving…" : "Save product"}</button></div>
    </div>
  );
}
