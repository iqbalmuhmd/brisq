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
router.get("/oauth/:platform/start", authMiddleware, forwardToAuth);
router.get("/oauth/:platform/callback", authMiddleware, forwardToAuth);
router.get("/oauth/:platform/status", authMiddleware, forwardToAuth);
router.post("/oauth/:platform/disconnect", authMiddleware, forwardToAuth);

export default router;
