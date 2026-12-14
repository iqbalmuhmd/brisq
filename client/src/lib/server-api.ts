import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { paths } from "@/config/paths";
import { ApiRequestError, type ApiEnvelope } from "@/lib/api";
import { PATHNAME_HEADER } from "@/config/headers";
import { gatewayFetch } from "@/lib/gateway-fetch";

export async function serverFetch<T>(path: string): Promise<T> {
  const cookieStore = await cookies();

  let res: Response;
  try {
    res = await gatewayFetch(path, {
      headers: { cookie: cookieStore.toString() },
      cache: "no-store",
    });
  } catch {
    throw new ApiRequestError(0, "Can't reach the server.");
  }

  if (res.status === 401) {
    const currentPage = (await headers()).get(PATHNAME_HEADER) ?? undefined;
    redirect(paths.auth.refreshRedirect.getHref(currentPage));
  }

  const json = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;

  if (!res.ok) {
    throw new ApiRequestError(
      res.status,
      json?.message ?? `Request failed (${res.status})`,
    );
  }

  if (!json) {
    throw new ApiRequestError(res.status, "Unexpected response from server.");
  }

  return json.data as T;
}
