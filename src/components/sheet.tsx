"use client";
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

/** A native <dialog>: focus trap, Escape and background inertness come with the browser. */
export function Sheet({ open, onClose, title, closeLabel, side = "end", children, footer }: { open: boolean; onClose: () => void; title: string; closeLabel: string; side?: "start" | "end"; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d?.open) d?.showModal();
    if (!open && d?.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()} className={`sheet ${side === "start" ? "sheet-start" : ""}`}>
      {open && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-line py-2 pe-2 ps-5">
            <h2 className="text-lg">{title}</h2>
            <button type="button" className="icon-btn" onClick={onClose} aria-label={closeLabel}><X /></button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
          {footer && <div className="border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
