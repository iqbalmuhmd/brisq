import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/config/env";
import { paths } from "@/config/paths";
import { safeNext } from "@/features/auth/utils/safe-next";

export async function GET(req: NextRequest) {
  const next = safeNext(req.nextUrl.searchParams.get("next") ?? undefined);
  const goTo = (href: string) => NextResponse.redirect(new URL(href, req.url));
  let res: Response;
  try {
    res = await fetch(`${env.gatewayUrl}/auth/refresh`, {
      method: "POST",
      headers: { cookie: req.headers.get("cookie") ?? "" },
      cache: "no-store",
    });
  } catch {
    return goTo(paths.unavailable.getHref(next));
  }
  if (res.status === 401) return goTo(paths.auth.expired.getHref(next));
  if (!res.ok) return goTo(paths.unavailable.getHref(next));
  const response = goTo(next);
  for (const cookie of res.headers.getSetCookie()) {
    response.headers.append("set-cookie", cookie);
  }
  return response;
}
