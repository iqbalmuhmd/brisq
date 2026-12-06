import { Platform } from "@brisq/common";
import { buildPostClient } from "../post.client";
import { JobError } from "../../errors";

describe("postClient", () => {
  const client = buildPostClient();
  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    fetchSpy = jest.spyOn(global, "fetch");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("getStatus returns the platform's status for the post", async () => {
    fetchSpy.mockResolvedValue(
      new Response(
        JSON.stringify({ data: { status: "PENDING", errorCode: null } }),
        { status: 200 },
      ),
    );

    const result = await client.getStatus("post-1", Platform.LINKEDIN);
    const [url, options] = fetchSpy.mock.calls[0];

    expect(result).toEqual({ status: "PENDING", errorCode: null });
    expect(url).toBe(
      `${process.env.POST_SERVICE_URL}/posts/post-1/platforms/LINKEDIN/status`,
    );
    expect(options.headers["x-internal-secret"]).toBe(
      process.env.INTER_SERVICE_SECRET,
    );
  });

  it("getStatus throws a JobError with the status when post service fails", async () => {
    fetchSpy.mockResolvedValue(new Response("not found", { status: 404 }));

    const error = await client
      .getStatus("post-1", Platform.LINKEDIN)
      .catch((err) => err);

    expect(error).toBeInstanceOf(JobError);
    expect(error.status).toBe(404);
  });
});
