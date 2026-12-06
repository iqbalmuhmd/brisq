import { BadGatewayError, ServiceUnavailableError } from "@brisq/common";
import { toUpstreamError } from "../toUpstreamError";

const fetchFailed = (code: string) =>
  Object.assign(new TypeError("fetch failed"), { cause: { code } });

beforeEach(() => {
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("toUpstreamError", () => {
  it.each(["ECONNREFUSED", "ENOTFOUND", "UND_ERR_CONNECT_TIMEOUT"])(
    "turns %s into a 503 ServiceUnavailableError",
    (code) => {
      const result = toUpstreamError(fetchFailed(code));

      expect(result).toBeInstanceOf(ServiceUnavailableError);
      expect((result as ServiceUnavailableError).statusCode).toBe(503);
    },
  );

  it("turns an unreadable response (SyntaxError) into a 502 BadGatewayError", () => {
    const result = toUpstreamError(new SyntaxError("Unexpected token <"));

    expect(result).toBeInstanceOf(BadGatewayError);
    expect((result as BadGatewayError).statusCode).toBe(502);
  });

  it("returns any other error unchanged", () => {
    const error = new Error("boom");

    expect(toUpstreamError(error)).toBe(error);
  });

  it("returns a network error with an unlisted code unchanged", () => {
    const error = fetchFailed("ECONNRESET");

    expect(toUpstreamError(error)).toBe(error);
  });
});
