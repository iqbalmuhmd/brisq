import { ConfirmChannel, ConsumeMessage } from "amqplib";
import { Platform } from "@brisq/common";
import { buildJobConsumer } from "../jobConsumer";
import { StatusSyncError, UnknownOutcomeError } from "../../errors";

type ConsumerDeps = Parameters<typeof buildJobConsumer>;

const job = {
  jobId: "job-1",
  postId: "post-1",
  userId: "user-1",
  platform: Platform.LINKEDIN,
  content: "Hello LinkedIn",
};

const handler = jest.fn();
const publishStatusUpdate = jest.fn();
const postClient = { getStatus: jest.fn() };

let deliver: (msg: ConsumeMessage | null) => void;
const channel = {
  prefetch: jest.fn(),
  consume: jest.fn(async (_queue: string, onMessage: typeof deliver) => {
    deliver = onMessage;
    return { consumerTag: "tag-1" };
  }),
  ack: jest.fn(),
  nack: jest.fn(),
};

const consumer = buildJobConsumer(
  { [Platform.LINKEDIN]: handler, [Platform.FACEBOOK]: handler },
  publishStatusUpdate,
  () => channel as unknown as ConfirmChannel,
  postClient as unknown as ConsumerDeps[3],
);

function message(body: unknown, redelivered = false): ConsumeMessage {
  const content = typeof body === "string" ? body : JSON.stringify(body);
  return {
    content: Buffer.from(content),
    fields: { redelivered },
  } as unknown as ConsumeMessage;
}

async function receive(msg: ConsumeMessage) {
  deliver(msg);
  await consumer.getInFlight();
}

function failedUpdate(errorCode: string) {
  return expect.objectContaining({
    postId: "post-1",
    platform: Platform.LINKEDIN,
    status: "FAILED",
    errorCode,
  });
}

beforeAll(async () => {
  await consumer.start();
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, "error").mockImplementation(() => {});
  jest.spyOn(console, "log").mockImplementation(() => {});
  postClient.getStatus.mockResolvedValue({ status: "PENDING", errorCode: null });
  handler.mockResolvedValue(undefined);
  publishStatusUpdate.mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("jobConsumer: before the handler runs", () => {
  it("nacks an unreadable message without requeueing it", async () => {
    const msg = message("not json");

    await receive(msg);

    expect(channel.nack).toHaveBeenCalledWith(msg, false, false);
    expect(postClient.getStatus).not.toHaveBeenCalled();
    expect(handler).not.toHaveBeenCalled();
  });

  it("fails the post and nacks when the status check fails", async () => {
    postClient.getStatus.mockRejectedValue(new Error("post service down"));
    const msg = message(job);

    await receive(msg);

    expect(publishStatusUpdate).toHaveBeenCalledWith(
      failedUpdate("STATUS_CHECK_FAILED"),
    );
    expect(channel.nack).toHaveBeenCalledWith(msg, false, false);
    expect(handler).not.toHaveBeenCalled();
  });

  it("acks and skips a job that is already resolved", async () => {
    postClient.getStatus.mockResolvedValue({
      status: "SUCCEEDED",
      errorCode: null,
    });
    const msg = message(job);

    await receive(msg);

    expect(channel.ack).toHaveBeenCalledWith(msg);
    expect(handler).not.toHaveBeenCalled();
    expect(publishStatusUpdate).not.toHaveBeenCalled();
  });

  it("abandons a redelivered PENDING job instead of posting it again", async () => {
    const msg = message(job, true);

    await receive(msg);

    expect(handler).not.toHaveBeenCalled();
    expect(publishStatusUpdate).toHaveBeenCalledWith(
      failedUpdate("UNKNOWN_OUTCOME"),
    );
    expect(channel.nack).toHaveBeenCalledWith(msg, false, false);
  });
});

describe("jobConsumer: after the handler runs", () => {
  it("runs the platform's handler and acks when it succeeds", async () => {
    const msg = message(job);

    await receive(msg);

    expect(handler).toHaveBeenCalledWith(job);
    expect(channel.ack).toHaveBeenCalledWith(msg);
    expect(channel.nack).not.toHaveBeenCalled();
  });

  it("acks without failing the post when only the status sync failed", async () => {
    handler.mockRejectedValue(new StatusSyncError("sync failed"));
    const msg = message(job);

    await receive(msg);

    expect(channel.ack).toHaveBeenCalledWith(msg);
    expect(channel.nack).not.toHaveBeenCalled();
    expect(publishStatusUpdate).not.toHaveBeenCalled();
  });

  it("fails the post as UNKNOWN_OUTCOME and nacks on UnknownOutcomeError", async () => {
    handler.mockRejectedValue(new UnknownOutcomeError("outcome unknown"));
    const msg = message(job);

    await receive(msg);

    expect(publishStatusUpdate).toHaveBeenCalledWith(
      failedUpdate("UNKNOWN_OUTCOME"),
    );
    expect(channel.nack).toHaveBeenCalledWith(msg, false, false);
  });

  it("fails the post as PUBLISH_FAILED and nacks on any other error", async () => {
    handler.mockRejectedValue(new Error("boom"));
    const msg = message(job);

    await receive(msg);

    expect(publishStatusUpdate).toHaveBeenCalledWith(
      failedUpdate("PUBLISH_FAILED"),
    );
    expect(channel.nack).toHaveBeenCalledWith(msg, false, false);
  });

  it("still nacks when the FAILED update itself can't be published", async () => {
    handler.mockRejectedValue(new Error("boom"));
    publishStatusUpdate.mockRejectedValue(new Error("broker down"));
    const msg = message(job);

    await receive(msg);

    expect(channel.nack).toHaveBeenCalledWith(msg, false, false);
  });
});
