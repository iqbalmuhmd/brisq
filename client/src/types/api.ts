export type Platform = "LINKEDIN";

export type PostStatus = "PENDING" | "SUCCEEDED" | "FAILED";

export type PostPlatformStatus = {
  id: string;
  postId: string;
  platform: Platform;
  status: PostStatus;
  errorCode: string | null;
  errorMessage: string | null;
  updatedAt: string;
};

export type Post = {
  id: string;
  userId: string;
  content: string;
  imageKey: string | null;
  createdAt: string;
  platformStatuses: PostPlatformStatus[];
  imageUrl: string | null;
};

export type User = {
  userId: string;
  email: string;
  name: string;
};

export type LinkedInStatus =
  | { status: "connected"; expiresAt: string | null }
  | { status: "expired" }
  | { status: "revoked" }
  | { status: "not_connected" };

export type DisconnectResult = {
  revoked: boolean;
};

export type UploadResult = {
  key: string;
};

export type PublishPostInput = {
  content: string;
  platforms: Platform[];
  imageKey?: string;
};
