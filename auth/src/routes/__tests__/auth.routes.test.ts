import request from "supertest";
import app from "../../app";
import prisma from "../../config/db";

beforeEach(async () => {
  await prisma.platformToken.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function registerAndGetUserId(email = "test@example.com") {
  const res = await request(app)
    .post("/auth/register")
    .send({ name: "Test User", email, password: "password123" });

  return res.body.data.userId as string;
}

describe("POST /auth/register", () => {
  it("returns 201 with userId, email and name on valid data", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password: "password123",
      });

    expect(res.status).toBe(201);
    expect(res.body.data).toHaveProperty("userId");
    expect(res.body.data).toHaveProperty("email", "test@example.com");
    expect(res.body.data).toHaveProperty("name", "Test User");
    expect(res.body.data).not.toHaveProperty("passwordHash");
  });

  it("returns 409 if email already exists", async () => {
    await request(app)
      .post("/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password: "password123",
      });

    const res = await request(app)
      .post("/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password: "password123",
      });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe("An account with this email already exists.");
  });

  it("returns 400 if email is missing", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({ name: "Test User", password: "password123" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Email is required.");
  });

  it("returns 400 if email is invalid", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({
        name: "Test User",
        email: "not-an-email",
        password: "password123",
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Enter a valid email address.");
  });

  it("returns 400 if password is missing", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({ name: "Test User", email: "test@example.com" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Password is required.");
  });

  it("returns 400 if password is shorter than 8 characters", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password: "short",
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Password must be at least 8 characters.");
  });

  it("returns 400 if name is missing", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({ email: "test@example.com", password: "password123" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Enter your name.");
  });

  it("returns 400 if name is over 50 characters", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({
        name: "a".repeat(51),
        email: "test@example.com",
        password: "password123",
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Name must be 50 characters or fewer.");
  });
});

describe("POST /auth/login", () => {
  beforeEach(async () => {
    await request(app)
      .post("/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password: "password123",
      });
  });

  it("returns 200 and sets cookie on valid credentials", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "test@example.com", password: "password123" });

    expect(res.status).toBe(200);
    expect(res.headers["set-cookie"]).toBeDefined();
    expect(res.body.data).toEqual({
      userId: expect.any(String),
      email: "test@example.com",
      name: "Test User",
    });
  });

  it("returns 401 on wrong password", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "test@example.com", password: "wrongpassword" });

    expect(res.status).toBe(401);
  });

  it("returns 401 on unknown email", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "unknown@example.com", password: "password123" });

    expect(res.status).toBe(401);
  });
});

describe("POST /auth/logout", () => {
  it("returns 200 and expires the token cookie", async () => {
    const res = await request(app).post("/auth/logout");

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Logged out");

    const cookies = res.get("Set-Cookie") ?? [];
    const tokenCookie = cookies.find((c) => c.startsWith("token="));

    expect(tokenCookie).toBeDefined();
    expect(tokenCookie).toMatch(/^token=;/);
    expect(tokenCookie).toContain("Expires=Thu, 01 Jan 1970");
  });

  it("works even with an invalid token cookie", async () => {
    const res = await request(app)
      .post("/auth/logout")
      .set("Cookie", "token=garbage");

    expect(res.status).toBe(200);
  });
});

describe("GET /auth/me", () => {
  it("returns 200 with the user for valid inter-service headers", async () => {
    const userId = await registerAndGetUserId();

    const res = await request(app)
      .get("/auth/me")
      .set("x-internal-secret", process.env.INTER_SERVICE_SECRET!)
      .set("x-user-id", userId);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      userId,
      email: "test@example.com",
      name: "Test User",
    });
  });

  it("returns 500 without the inter-service secret", async () => {
    const userId = await registerAndGetUserId();

    const res = await request(app).get("/auth/me").set("x-user-id", userId);

    expect(res.status).toBe(500);
  });

  it("returns 401 when the user does not exist", async () => {
    const res = await request(app)
      .get("/auth/me")
      .set("x-internal-secret", process.env.INTER_SERVICE_SECRET!)
      .set("x-user-id", "user-that-does-not-exist");

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("User not found");
  });
});

describe("GET /auth/oauth/:platform/start", () => {
  it("returns 200 with an auth url and sets a state cookie", async () => {
    const userId = await registerAndGetUserId();

    const res = await request(app)
      .get("/auth/oauth/linkedin/start")
      .set("x-internal-secret", process.env.INTER_SERVICE_SECRET!)
      .set("x-user-id", userId);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty("url");

    const cookies = res.get("Set-Cookie") ?? [];
    expect(cookies.some((c) => c.startsWith("state_linkedin="))).toBe(true);
  });

  it("returns 500 without gateway headers", async () => {
    const res = await request(app).get("/auth/oauth/linkedin/start");

    expect(res.status).toBe(500);
  });
});

describe("GET /auth/oauth/:platform/callback", () => {
  it("saves the token and returns 200 on a valid callback", async () => {
    jest.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        access_token: "the-access-token",
        expires_in: 3600,
      }),
    } as Response);

    const userId = await registerAndGetUserId();

    const res = await request(app)
      .get("/auth/oauth/linkedin/callback?code=some-code&state=test-state")
      .set("Cookie", "state_linkedin=test-state")
      .set("x-internal-secret", process.env.INTER_SERVICE_SECRET!)
      .set("x-user-id", userId);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty("status", "connected");

    const saved = await prisma.platformToken.findFirst();
    expect(saved).not.toBeNull();
    expect(saved?.accessToken).toBe("the-access-token");
    expect(saved?.refreshToken).toBeNull();
  });

  it("returns 403 when the state does not match", async () => {
    const userId = await registerAndGetUserId();

    const res = await request(app)
      .get("/auth/oauth/linkedin/callback?code=some-code&state=wrong-state")
      .set("Cookie", "state_linkedin=test-state")
      .set("x-internal-secret", process.env.INTER_SERVICE_SECRET!)
      .set("x-user-id", userId);

    expect(res.status).toBe(403);
  });

  it("only clears its own state cookie, not another platform's", async () => {
    const userId = await registerAndGetUserId();

    const res = await request(app)
      .get("/auth/oauth/linkedin/callback?code=some-code&state=wrong-state")
      .set("Cookie", "state_linkedin=test-state; state_facebook=other-state")
      .set("x-internal-secret", process.env.INTER_SERVICE_SECRET!)
      .set("x-user-id", userId);

    const cookies = res.get("Set-Cookie") ?? [];

    expect(cookies).toHaveLength(1);
    expect(cookies[0]).toMatch(/^state_linkedin=;/);
    expect(cookies[0]).toContain("Expires=Thu, 01 Jan 1970");
  });
});

describe("unknown platform", () => {
  it.each(["start", "callback", "status"])(
    "returns 400 on /auth/oauth/:platform/%s",
    async (action) => {
      const res = await request(app)
        .get(`/auth/oauth/myspace/${action}`)
        .set("x-internal-secret", process.env.INTER_SERVICE_SECRET!)
        .set("x-user-id", "user-123");

      expect(res.status).toBe(400);
      expect(res.body.message).toBe("Invalid platform: myspace");
    },
  );
});

describe("GET /auth/oauth/:platform/status", () => {
  it("returns not_connected when there is no token", async () => {
    const userId = await registerAndGetUserId();

    const res = await request(app)
      .get("/auth/oauth/linkedin/status")
      .set("x-internal-secret", process.env.INTER_SERVICE_SECRET!)
      .set("x-user-id", userId);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ status: "not_connected" });
  });

  it("returns expired when the token has expired", async () => {
    const userId = await registerAndGetUserId();
    await prisma.platformToken.create({
      data: {
        userId,
        platform: "LINKEDIN",
        accessToken: "expired-access-token",
        expiresAt: new Date(Date.now() - 60 * 60 * 1000),
      },
    });

    const res = await request(app)
      .get("/auth/oauth/linkedin/status")
      .set("x-internal-secret", process.env.INTER_SERVICE_SECRET!)
      .set("x-user-id", userId);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ status: "expired" });
  });

  it("returns connected with expiresAt when a token exists", async () => {
    const userId = await registerAndGetUserId();
    await prisma.platformToken.create({
      data: {
        userId,
        platform: "LINKEDIN",
        accessToken: "the-access-token",
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });

    const res = await request(app)
      .get("/auth/oauth/linkedin/status")
      .set("x-internal-secret", process.env.INTER_SERVICE_SECRET!)
      .set("x-user-id", userId);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("connected");
    expect(res.body.data).toHaveProperty("expiresAt");
  });

  it("returns 500 without gateway headers", async () => {
    const res = await request(app).get("/auth/oauth/linkedin/status");

    expect(res.status).toBe(500);
  });
});

describe("POST /auth/oauth/:platform/disconnect", () => {
  let fetchMock: jest.SpyInstance;

  // Never let these tests call the real LinkedIn.
  beforeEach(() => {
    fetchMock = jest
      .spyOn(global, "fetch")
      .mockResolvedValue({ ok: true } as Response);
  });

  afterEach(() => {
    fetchMock.mockRestore();
  });

  const disconnect = (userId: string, platform = "linkedin") =>
    request(app)
      .post(`/auth/oauth/${platform}/disconnect`)
      .set("x-internal-secret", process.env.INTER_SERVICE_SECRET!)
      .set("x-user-id", userId);

  async function registerAndConnect() {
    const userId = await registerAndGetUserId();
    await prisma.platformToken.create({
      data: {
        userId,
        platform: "LINKEDIN",
        accessToken: "the-access-token",
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });

    return userId;
  }

  it("deletes the saved token", async () => {
    const userId = await registerAndConnect();

    const res = await disconnect(userId);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ revoked: true });
    expect(await prisma.platformToken.count({ where: { userId } })).toBe(0);
  });

  it("still returns 200 when called twice", async () => {
    const userId = await registerAndConnect();

    const first = await disconnect(userId);
    const second = await disconnect(userId);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
  });

  it("returns 400 for an unknown platform", async () => {
    const res = await disconnect("user-123", "myspace");

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid platform: myspace");
  });
});

describe("GET /auth/token/:platform", () => {
  it("returns the access token for a valid inter-service request", async () => {
    const user = await prisma.user.create({
      data: { name: "Worker", email: "worker@example.com", passwordHash: "x" },
    });
    await prisma.platformToken.create({
      data: {
        userId: user.id,
        platform: "LINKEDIN",
        accessToken: "the-access-token",
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });

    const res = await request(app)
      .get("/auth/token/LINKEDIN")
      .set("x-internal-secret", process.env.INTER_SERVICE_SECRET as string)
      .set("x-user-id", user.id);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty("accessToken", "the-access-token");
  });

  it("returns 500 without the inter-service secret", async () => {
    const res = await request(app).get("/auth/token/LINKEDIN");

    expect(res.status).toBe(500);
  });
});
