import type { CookieOptions } from "express";

export const TOKEN_COOKIE_NAME = "token";
export const REFRESH_COOKIE_NAME = "refresh_token";

export const tokenCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};
