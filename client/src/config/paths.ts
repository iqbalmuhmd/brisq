export type DashboardError =
  | "connection_cancelled"
  | "oauth_failed"
  | "no_page_selected"
  | "too_many_pages";

export const paths = {
  home: {
    getHref: () => "/",
  },
  unavailable: {
    getHref: (next?: string) =>
      `/unavailable${next ? `?next=${encodeURIComponent(next)}` : ""}`,
  },
  auth: {
    login: {
      getHref: (next?: string) =>
        `/login${next ? `?next=${encodeURIComponent(next)}` : ""}`,
    },
    expired: {
      getHref: (next?: string) =>
        `/api/auth/expired${next ? `?next=${encodeURIComponent(next)}` : ""}`,
    },
    refreshRedirect: {
      getHref: (next?: string) =>
        `/api/auth/refresh-redirect${next ? `?next=${encodeURIComponent(next)}` : ""}`,
    },
    register: {
      getHref: (next?: string) =>
        `/register${next ? `?next=${encodeURIComponent(next)}` : ""}`,
    },
  },
  app: {
    dashboard: {
      getHref: (error?: DashboardError) =>
        `/dashboard${error ? `?error=${error}` : ""}`,
    },
    compose: {
      getHref: () => "/compose",
    },
    history: {
      getHref: () => "/history",
    },
    notifications: {
      getHref: () => "/notifications",
    },
    account: {
      getHref: () => "/account",
    },
  },
} as const;
