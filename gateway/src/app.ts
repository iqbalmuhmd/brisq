import express from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import authRouter from "./routes/auth.routes";
import postRouter from "./routes/post.routes";
import assetRouter from "./routes/asset.routes";
import { errorHandler } from "@brisq/common";
import { originSecretCheck } from "./middleware/originSecret";
import { config } from "./config/env";

const app = express();

app.use(helmet());

if (process.env.NODE_ENV === "production") {
  app.use(originSecretCheck(config.origin_secret!));
}

app.use(express.json());
app.use(cookieParser());

app.use("/auth", authRouter);
app.use("/posts", postRouter);
app.use("/assets", assetRouter);

app.use(errorHandler);

export default app;
