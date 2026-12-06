import { BadRequestError } from "@brisq/common";
import { PostEntity } from "../PostEntity";

const create = (content: unknown) =>
  new PostEntity("user-1", content, ["LINKEDIN"]);

describe("PostEntity content", () => {
  it("rejects empty content", () => {
    expect(() => create("")).toThrow(BadRequestError);
  });

  it("rejects content that is only whitespace", () => {
    expect(() => create("   ")).toThrow(BadRequestError);
  });

  it("accepts exactly 3,000 characters", () => {
    expect(create("a".repeat(3000)).content).toHaveLength(3000);
  });

  it("rejects 3,001 characters", () => {
    expect(() => create("a".repeat(3001))).toThrow(BadRequestError);
  });
});
