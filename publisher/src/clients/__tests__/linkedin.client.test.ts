import { buildLinkedInClient } from "../linkedin.client";
import { JobError } from "../../errors";

describe("linkedInClient", () => {
  const client = buildLinkedInClient();
  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    fetchSpy = jest.spyOn(global, "fetch");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("initializeImageUpload sends the owner and returns the upload URL and image URN", async () => {
    fetchSpy.mockResolvedValue(
      new Response(
        JSON.stringify({
          value: {
            uploadUrl: "https://upload.example",
            image: "urn:li:image:123",
          },
        }),
        { status: 200 },
      ),
    );

    const result = await client.initializeImageUpload("token-abc", "person-1");
    const [url, options] = fetchSpy.mock.calls[0];

    expect(result).toEqual({
      uploadUrl: "https://upload.example",
      imageUrn: "urn:li:image:123",
    });
    expect(url).toBe(
      "https://api.linkedin.com/rest/images?action=initializeUpload",
    );
    expect(options.method).toBe("POST");
    expect(options.headers.Authorization).toBe("Bearer token-abc");
    expect(JSON.parse(options.body)).toEqual({
      initializeUploadRequest: { owner: "urn:li:person:person-1" },
    });
  });

  it("uploadImage PUTs the bytes to the upload URL with the token", async () => {
    fetchSpy.mockResolvedValue(new Response(null, { status: 201 }));
    const bytes = Buffer.from([1, 2, 3]);

    await client.uploadImage("token-abc", "https://upload.example", bytes);
    const [url, options] = fetchSpy.mock.calls[0];

    expect(url).toBe("https://upload.example");
    expect(options.method).toBe("PUT");
    expect(options.headers.Authorization).toBe("Bearer token-abc");
    expect(options.body).toEqual(new Uint8Array([1, 2, 3]));
  });

  it("post sends the escaped text and no image when there is no imageUrn", async () => {
    fetchSpy.mockResolvedValue(new Response(null, { status: 201 }));

    await client.post("token-abc", "person-1", "Hello @everyone");
    const [url, options] = fetchSpy.mock.calls[0];
    const body = JSON.parse(options.body);

    expect(url).toBe("https://api.linkedin.com/rest/posts");
    expect(options.method).toBe("POST");
    expect(options.headers.Authorization).toBe("Bearer token-abc");
    expect(body.author).toBe("urn:li:person:person-1");
    expect(body.commentary).toBe("Hello \\@everyone");
    expect(body).not.toHaveProperty("content");
  });

  it("post attaches the image when imageUrn is given", async () => {
    fetchSpy.mockResolvedValue(new Response(null, { status: 201 }));

    await client.post("token-abc", "person-1", "Hello", "urn:li:image:123");
    const body = JSON.parse(fetchSpy.mock.calls[0][1].body);

    expect(body.content).toEqual({ media: { id: "urn:li:image:123" } });
  });

  it("post returns the new post's ID from the x-restli-id header", async () => {
    fetchSpy.mockResolvedValue(
      new Response(null, {
        status: 201,
        headers: { "x-restli-id": "urn:li:share:123" },
      }),
    );

    const id = await client.post("token-abc", "person-1", "Hello");

    expect(id).toBe("urn:li:share:123");
  });

  it("post still succeeds when LinkedIn sends no ID", async () => {
    fetchSpy.mockResolvedValue(new Response(null, { status: 201 }));

    const id = await client.post("token-abc", "person-1", "Hello");

    expect(id).toBeUndefined();
  });

  it("throws a JobError with LinkedIn's status and response body when a call fails", async () => {
    fetchSpy.mockResolvedValue(new Response("duplicate post", { status: 422 }));

    const error = await client
      .post("token-abc", "person-1", "Hello")
      .catch((err) => err);

    expect(error).toBeInstanceOf(JobError);
    expect(error.status).toBe(422);
    expect(error.message).toContain("duplicate post");
  });

  it("reads Retry-After in seconds into retryAfterMs", async () => {
    fetchSpy.mockResolvedValue(
      new Response("slow down", {
        status: 429,
        headers: { "Retry-After": "5" },
      }),
    );

    const error = await client
      .post("token-abc", "person-1", "Hello")
      .catch((err) => err);

    expect(error.retryAfterMs).toBe(5000);
  });

  it.each([
    ["missing", undefined],
    ["not a number", "soon"],
  ])("leaves retryAfterMs undefined when Retry-After is %s", async (_, header) => {
    fetchSpy.mockResolvedValue(
      new Response("slow down", {
        status: 429,
        headers: header ? { "Retry-After": header } : {},
      }),
    );

    const error = await client
      .post("token-abc", "person-1", "Hello")
      .catch((err) => err);

    expect(error).toBeInstanceOf(JobError);
    expect(error.retryAfterMs).toBeUndefined();
  });
});
