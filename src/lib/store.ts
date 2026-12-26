"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartLine, Text } from "./types";

export type CartItem = CartLine & { slug: string; name: Text; colorName: Text; image: string; price: number };
const same = (a: CartLine, b: CartLine) => a.productId === b.productId && a.color === b.color && a.size === b.size;

type Store = {
  items: CartItem[];
  saved: string[];
  governorate: string;
  add: (item: CartItem) => void;
  setQty: (line: CartLine, qty: number) => void;
  replace: (items: CartItem[]) => void;
  toggleSaved: (id: string) => void;
  setGovernorate: (key: string) => void;
};

export const useStore = create<Store>()(
  persist(
    (set) => ({
      items: [],
      saved: [],
      governorate: "cairo",
      add: (item) =>
        set((s) => {
          const hit = s.items.find((i) => same(i, item));
          return { items: hit ? s.items.map((i) => (i === hit ? { ...item, qty: Math.min(10, i.qty + item.qty) } : i)) : [...s.items, item] };
        }),
      setQty: (line, qty) => set((s) => ({ items: qty < 1 ? s.items.filter((i) => !same(i, line)) : s.items.map((i) => (same(i, line) ? { ...i, qty: Math.min(10, qty) } : i)) })),
      replace: (items) => set({ items }),
      toggleSaved: (id) => set((s) => ({ saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [id, ...s.saved] })),
      setGovernorate: (governorate) => set({ governorate }),
    }),
    { name: "nasya-store", skipHydration: true },
  ),
);

type Ui = { panel: "cart" | "search" | "menu" | null; open: (p: Ui["panel"]) => void };
/** Which overlay is showing. Kept apart from the persisted store. */
export const useUi = create<Ui>()((set) => ({ panel: null, open: (panel) => set({ panel }) }));
