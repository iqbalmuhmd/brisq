import { retryWithBackoff } from "../retryWithBackoff";
import { JobError } from "../../errors";

const always = () => true;
const never = () => false;

describe("retryWithBackoff", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("returns the result when fn succeeds on the first try", async () => {
    const fn = jest.fn().mockResolvedValue("ok");

    const result = await retryWithBackoff(fn, 3, 10, always);

    expect(result).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("tries again when shouldRetry says yes", async () => {
    const fn = jest
      .fn()
      .mockRejectedValueOnce(new JobError("Service unavailable", 503))
      .mockResolvedValueOnce("ok");

    const result = await retryWithBackoff(fn, 3, 10, always);

    expect(result).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("tries only once when shouldRetry says no", async () => {
    const error = new JobError("Server error", 500);
    const fn = jest.fn().mockRejectedValue(error);

    await expect(retryWithBackoff(fn, 3, 10, never)).rejects.toBe(error);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("asks shouldRetry about the error that was thrown", async () => {
    const error = new JobError("Server error", 500);
    const fn = jest.fn().mockRejectedValue(error);
    const shouldRetry = jest.fn().mockReturnValue(false);

    await expect(retryWithBackoff(fn, 3, 10, shouldRetry)).rejects.toBe(error);
    expect(shouldRetry).toHaveBeenCalledWith(error);
  });

  it("can retry an error that has no response, like a timeout", async () => {
    const fn = jest
      .fn()
      .mockRejectedValueOnce(new Error("timeout"))
      .mockResolvedValueOnce("ok");

    const result = await retryWithBackoff(fn, 3, 10, always);

    expect(result).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("gives up after maxRetries and throws the last error", async () => {
    const error = new JobError("Service unavailable", 503);
    const fn = jest.fn().mockRejectedValue(error);

    await expect(retryWithBackoff(fn, 3, 10, always)).rejects.toBe(error);
    expect(fn).toHaveBeenCalledTimes(4);
  });

  it("throws without waiting when Retry-After is longer than the max wait", async () => {
    const error = new JobError("Too many requests", 429, 60000);
    const fn = jest.fn().mockRejectedValue(error);

    await expect(retryWithBackoff(fn, 3, 10, always)).rejects.toBe(error);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("waits for Retry-After instead of the backoff delay", async () => {
    const setTimeoutSpy = jest.spyOn(global, "setTimeout");
    const fn = jest
      .fn()
      .mockRejectedValueOnce(new JobError("Too many requests", 429, 50))
      .mockResolvedValueOnce("ok");

    const result = await retryWithBackoff(fn, 3, 10, always);

    expect(result).toBe("ok");
    expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 50);
  });
});
