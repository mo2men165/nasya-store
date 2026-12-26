"use client";
import { useTransition } from "react";
import { moderateReview } from "@/actions/admin";
import type { Review } from "@/lib/types";

export function ReviewButtons({ id, status }: { id: string; status: Review["status"] }) {
  const [pending, start] = useTransition();
  return <div className="flex gap-2">{status !== "approved" && <button className="btn !min-h-11 !py-1.5" disabled={pending} onClick={() => start(() => moderateReview(id, "approved"))}>Publish</button>}{status !== "rejected" && <button className="btn-line !min-h-11 !py-1.5" disabled={pending} onClick={() => start(() => moderateReview(id, "rejected"))}>{status === "approved" ? "Take down" : "Reject"}</button>}</div>;
}
