import { ApiError } from "./ApiError";

export class BadRequestError extends ApiError {
  constructor(message: string = "Bad Request", code?: string) {
    super(400, message, code);
  }
}
