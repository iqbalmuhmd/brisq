import { Router } from "express";
import { authMiddleware } from "@brisq/common";
import { authRateLimit } from "../middleware/rateLimit";
import { forwardToAuth } from "../controllers/auth.controller";

const router = Router();

router.post("/register", authRateLimit, forwardToAuth);
router.post("/login", authRateLimit, forwardToAuth);
router.post("/refresh", forwardToAuth);
router.post("/logout", forwardToAuth);
router.get("/me", authMiddleware, forwardToAuth);
router.get("/linkedin", authMiddleware, forwardToAuth);
router.get("/linkedin/callback", authMiddleware, forwardToAuth);
router.get("/linkedin/status/:platform", authMiddleware, forwardToAuth);

export default router;
