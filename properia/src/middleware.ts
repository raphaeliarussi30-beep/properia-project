import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";

const advertiserOnly = [
  "/anunciante",
  "/my-properties",
  "/add-property",
  "/leads",
];

function isAdvertiserRoute(pathname: string) {
  return advertiserOnly.some((prefix) =>
    pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!isAdvertiserRoute(pathname)) {
    return NextResponse.next();
  }

  const token = await getToken({ req: request });
  if (!token) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  const role = String(token.role ?? "CLIENT");
  if (role !== "ADVERTISER" && role !== "ADMIN") {
    const url = request.nextUrl.clone();
    url.pathname = "/imoveis";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/anunciante/:path*", "/my-properties", "/add-property", "/leads"],
};
