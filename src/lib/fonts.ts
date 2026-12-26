import { Alexandria } from "next/font/google";

/** One variable family drawn for both Arabic and Latin, so the two languages match and phones load one font. */
export const alexandria = Alexandria({ subsets: ["arabic", "latin"], variable: "--font-alexandria", display: "swap" });
