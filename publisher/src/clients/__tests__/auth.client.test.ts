import { Platform } from "@brisq/common";
import { buildAuthClient } from "../auth.client";
import { JobError } from "../../errors";

describe("authClient", () => {
  const client = buildAuthClient();
  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    fetchSpy = jest.spyOn(global, "fetch");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("getToken asks auth for the user's token and returns it", async () => {
    fetchSpy.mockResolvedValue(
      new Response(
        JSON.stringify({
          data: { accessToken: "token-abc", personUrn: "person-1" },
        }),
        { status: 200 },
      ),
    );

    const result = await client.getToken("user-1", Platform.LINKEDIN);
    const [url, options] = fetchSpy.mock.calls[0];

    expect(result).toEqual({ accessToken: "token-abc", personUrn: "person-1" });
    expect(url).toBe(`${process.env.AUTH_SERVICE_URL}/auth/token/LINKEDIN`);
    expect(options.headers["x-internal-secret"]).toBe(
      process.env.INTER_SERVICE_SECRET,
    );
    expect(options.headers["x-user-id"]).toBe("user-1");
  });

  it("getToken puts the error code from a JSON error body on the JobError", async () => {
    fetchSpy.mockResolvedValue(
      new Response(JSON.stringify({ code: "TOKEN_DEAD" }), { status: 404 }),
    );

    const error = await client
      .getToken("user-1", Platform.LINKEDIN)
      .catch((err) => err);

    expect(error).toBeInstanceOf(JobError);
    expect(error.status).toBe(404);
    expect(error.code).toBe("TOKEN_DEAD");
  });

  it("getToken leaves the code empty when the error body isn't JSON", async () => {
    fetchSpy.mockResolvedValue(new Response("Bad Gateway", { status: 502 }));

    const error = await client
      .getToken("user-1", Platform.LINKEDIN)
      .catch((err) => err);

    expect(error).toBeInstanceOf(JobError);
    expect(error.status).toBe(502);
    expect(error.code).toBeUndefined();
  });

  it("invalidateToken sends the dead token to auth", async () => {
    fetchSpy.mockResolvedValue(new Response(null, { status: 204 }));

    await client.invalidateToken("user-1", "LINKEDIN", "token-abc");
    const [url, options] = fetchSpy.mock.calls[0];

    expect(url).toBe(
      `${process.env.AUTH_SERVICE_URL}/auth/token/LINKEDIN/invalidate`,
    );
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({ accessToken: "token-abc" });
  });

  it("invalidateToken throws a JobError when auth rejects it", async () => {
    fetchSpy.mockResolvedValue(new Response("nope", { status: 500 }));

    await expect(
      client.invalidateToken("user-1", "LINKEDIN", "token-abc"),
    ).rejects.toMatchObject({ status: 500 });
  });
});
