import { defineConfig } from "prisma/config";
import dotenv from "dotenv";

// Not using env.ts here: it crashes when env vars are missing,
// and the Docker build has none. We only need to load the .env file.
dotenv.config({
  path: process.env.NODE_ENV === "test" ? ".env.test" : ".env.development",
});

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
