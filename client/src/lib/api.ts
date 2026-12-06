export class ApiRequestError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

type ApiFetchOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
};

export type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data?: T;
};

const NO_REFRESH_PATHS = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/logout",
];

async function refreshSession(): Promise<void> {
  let res: Response;
  try {
    res = await fetch("/api/auth/refresh", { method: "POST" });
  } catch {
    throw new ApiRequestError(
      0,
      "Can't reach the server. Check your connection.",
    );
  }

  if (!res.ok) {
    throw new ApiRequestError(res.status, "Your session has expired.");
  }
}

let refreshPromise: Promise<void> | null = null;

function refreshOnce(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = refreshSession().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const url = `/api${path}`;

  const headers: Record<string, string> = {};
  let requestBody: BodyInit | undefined;

  if (options.body instanceof FormData) {
    requestBody = options.body;
  } else if (options.body !== undefined) {
    requestBody = JSON.stringify(options.body);
    headers["Content-Type"] = "application/json";
  }

  async function send(): Promise<Response> {
    try {
      return await fetch(url, {
        method: options.method,
        headers,
        body: requestBody,
      });
    } catch {
      throw new ApiRequestError(
        0,
        "Can't reach the server. Check your connection.",
      );
    }
  }

  let res = await send();

  if (res.status === 401 && !NO_REFRESH_PATHS.includes(path)) {
    await refreshOnce();
    res = await send();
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
