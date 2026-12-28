import { JobError } from "../errors";

const GRAPH_URL = "https://graph.facebook.com/v27.0";

async function throwIfNotOk(response: Response, action: string): Promise<void> {
  if (response.ok) return;

  // Only the codes, because Facebook's message can repeat the token.
  const { error } = await response.json().catch(() => ({}));

  throw new JobError(
    `Failed to ${action}: status ${response.status}, code ${error?.code}, subcode ${error?.error_subcode}`,
    response.status,
    undefined,
    error?.code?.toString(),
  );
}

export function buildFacebookClient() {
  return {
    async post(accessToken: string, pageId: string, content: string) {
      const response = await fetch(`${GRAPH_URL}/${pageId}/feed`, {
        method: "POST",
        signal: AbortSignal.timeout(10000),
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: content }),
      });

      await throwIfNotOk(response, "post to Facebook");

      const data = (await response.json()) as { id: string };
      return data.id;
    },
  };
}
