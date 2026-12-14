import { Request } from "express";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";

export const authRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  keyGenerator: (req: Request) => {
    const realIp = req.headers["x-real-ip"];
    const ip = typeof realIp === "string" ? realIp : (req.ip ?? "");
    return ipKeyGenerator(ip);
  },
  message: {
    success: false,
    message: "Too many attempts. Try again in a minute.",
  },
  standardHeaders: "draft-8",
  legacyHeaders: false,
});
