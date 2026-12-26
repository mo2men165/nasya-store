"use client";
import { Boxes, ExternalLink, LayoutDashboard, LogOut, MessageSquareText, Package, Settings, ShoppingCart, TicketPercent, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { logout } from "@/actions/admin";

const ITEMS = [["", "Overview", LayoutDashboard], ["/orders", "Orders", ShoppingCart], ["/products", "Products", Package], ["/inventory", "Inventory", Boxes], ["/customers", "Customers", Users], ["/promos", "Discounts", TicketPercent], ["/reviews", "Reviews", MessageSquareText], ["/settings", "Settings", Settings]] as const;

export function AdminNav({ pending, reviews }: { pending: number; reviews: number }) {
  const path = usePathname().replace("/admin", "");
  const bar = useRef<HTMLElement>(null);
  useEffect(() => { bar.current?.querySelector("[aria-current]")?.scrollIntoView({ inline: "center", block: "nearest" }); }, [path]);
  return (
    <>
      <nav ref={bar} aria-label="Dashboard" className="rail !gap-1 px-3 pb-2 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
        {ITEMS.map(([to, label, Icon]) => {
          const on = to ? path.startsWith(to) : path === "";
          const n = to === "/orders" ? pending : to === "/reviews" ? reviews : 0;
          return <Link key={to} href={`/admin${to}`} aria-current={on ? "page" : undefined} className={`flex min-h-11 items-center gap-2.5 rounded-md px-3 font-medium ${on ? "bg-sign text-white" : "hover:bg-wash"}`}><Icon className="size-5" />{label}{n > 0 && <span className={`ms-auto grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs font-bold ${on ? "bg-white text-sign" : "bg-sign text-white"}`}>{n}</span>}</Link>;
        })}
      </nav>
      <div className="absolute end-3 top-2 flex lg:static lg:mt-auto lg:flex-col">
        <a href="/en" target="_blank" className="flex min-h-11 items-center gap-2.5 rounded-md px-3 hover:bg-wash"><ExternalLink className="size-5" /><span className="max-lg:sr-only">View store</span></a>
        <form action={logout}><button className="flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 hover:bg-wash"><LogOut className="size-5" /><span className="max-lg:sr-only">Sign out</span></button></form>
      </div>
    </>
  );
}
