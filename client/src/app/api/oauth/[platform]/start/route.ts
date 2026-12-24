import { NextRequest, NextResponse } from "next/server";
import { gatewayFetch } from "@/lib/gateway-fetch";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ platform: string }> },
) {
  const { platform } = await params;

  const failed = () =>
    NextResponse.redirect(new URL("/dashboard?error=oauth_failed", req.url));

  try {
    const res = await gatewayFetch(
      `/auth/oauth/${encodeURIComponent(platform)}/start`,
      { headers: { cookie: req.headers.get("cookie") ?? "" } },
    );

    if (!res.ok) return failed();

    const body = await res.json();
    const url = body?.data?.url;

    if (!url) return failed();

    const redirect = NextResponse.redirect(url);

    for (const cookie of res.headers.getSetCookie()) {
      redirect.headers.append("set-cookie", cookie);
    }

    return redirect;
  } catch {
    return failed();
  }
}
