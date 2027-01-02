import { NextRequest, NextResponse } from "next/server";
import { type DashboardError, paths } from "@/config/paths";
import { gatewayFetch } from "@/lib/gateway-fetch";

const CANCEL_ERRORS = [
  "user_cancelled_login",
  "user_cancelled_authorize",
  "access_denied",
];

// Only these codes get their own message. Anything else stays oauth_failed.
const ERRORS_BY_CODE = new Map<string, DashboardError>([
  ["NO_PAGE_SELECTED", "no_page_selected"],
  ["TOO_MANY_PAGES", "too_many_pages"],
]);

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ platform: string }> },
) {
  const { platform } = await params;

  const dashboard = (error?: DashboardError) =>
    NextResponse.redirect(new URL(paths.app.dashboard.getHref(error), req.url));

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const error = req.nextUrl.searchParams.get("error");

  if (error && CANCEL_ERRORS.includes(error)) {
    return dashboard("connection_cancelled");
  }

  if (error || !code || !state) {
    return dashboard("oauth_failed");
  }

  try {
    const response = await gatewayFetch(
      `/auth/oauth/${encodeURIComponent(platform)}/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`,
      {
        headers: { cookie: req.headers.get("cookie") ?? "" },
        redirect: "manual",
      },
    );

    if (!response.ok) {
      // The body might not be JSON, like a proxy's HTML error page.
      const errorBody = await response.json().catch(() => null);
      return dashboard(ERRORS_BY_CODE.get(errorBody?.code) ?? "oauth_failed");
    }

    const body = await response.json();

    const redirect =
      body?.data?.status === "connected"
        ? dashboard()
        : dashboard("oauth_failed");

    for (const cookie of response.headers.getSetCookie()) {
      redirect.headers.append("set-cookie", cookie);
    }

    return redirect;
  } catch {
    return dashboard("oauth_failed");
  }
}
