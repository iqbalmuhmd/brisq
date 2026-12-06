import { buildGetPostsService } from "../getPosts.service";

type Deps = Parameters<typeof buildGetPostsService>;

const postRepository = { findManyByUser: jest.fn() };
const imageSigner = { signImageUrl: jest.fn() };

const getPosts = buildGetPostsService(
  postRepository as unknown as Deps[0],
  imageSigner as unknown as Deps[1],
);

beforeEach(() => {
  jest.clearAllMocks();
  imageSigner.signImageUrl.mockImplementation(
    async (key: string) => `https://signed.example/${key}`,
  );
});

describe("getPostsService", () => {
  it("adds a signed imageUrl to a post that has an imageKey", async () => {
    postRepository.findManyByUser.mockResolvedValue([
      { id: "post-1", content: "Hi", imageKey: "uploads/user-1/a.png" },
    ]);

    const posts = await getPosts("user-1");

    expect(postRepository.findManyByUser).toHaveBeenCalledWith("user-1");
    expect(imageSigner.signImageUrl).toHaveBeenCalledWith("uploads/user-1/a.png");
    expect(posts).toEqual([
      {
        id: "post-1",
        content: "Hi",
        imageKey: "uploads/user-1/a.png",
        imageUrl: "https://signed.example/uploads/user-1/a.png",
      },
    ]);
  });

  it("sets imageUrl to null for a post without an imageKey", async () => {
    postRepository.findManyByUser.mockResolvedValue([
      { id: "post-2", content: "Text only", imageKey: null },
    ]);

    const posts = await getPosts("user-1");

    expect(imageSigner.signImageUrl).not.toHaveBeenCalled();
    expect(posts[0].imageUrl).toBeNull();
  });
});
