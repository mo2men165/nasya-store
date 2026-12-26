import { NextResponse, type NextRequest } from "next/server";

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (/^\/(en|ar)(\/|$)/.test(pathname)) return;
  const saved = req.cookies.get("lang")?.value;
  const lang = saved === "ar" || saved === "en" ? saved : /^ar/i.test(req.headers.get("accept-language") ?? "") ? "ar" : "en";
  const url = req.nextUrl.clone();
  url.pathname = `/${lang}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/((?!_next|api|admin|.*\\..*).*)"] };
