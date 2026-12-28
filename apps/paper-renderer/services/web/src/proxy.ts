import { NextResponse, type NextRequest } from "next/server";
import { parseAllowedOrigins } from "@/embed/protocol";

/** Only `/embed` may be framed, and only by the origins listed in PAPER_RENDERER_EMBED_ALLOWED_ORIGINS. */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const ancestors = request.nextUrl.pathname.startsWith("/embed")
    ? ["'self'", ...parseAllowedOrigins(process.env.PAPER_RENDERER_EMBED_ALLOWED_ORIGINS)].join(" ")
    : "'none'";
  response.headers.set("Content-Security-Policy", `frame-ancestors ${ancestors}`);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
