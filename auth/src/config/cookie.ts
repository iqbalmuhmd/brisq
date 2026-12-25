import type { CookieOptions } from "express";
import { Platform } from "@brisq/common";

export const TOKEN_COOKIE_NAME = "token";
export const REFRESH_COOKIE_NAME = "refresh_token";

export const getStateCookieName = (platform: Platform) =>
  `state_${platform.toLowerCase()}`;

export const tokenCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

export const stateCookieOptions: CookieOptions = {
  ...tokenCookieOptions,
  maxAge: 10 * 60 * 1000,
};
