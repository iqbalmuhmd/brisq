import { ApiError } from "./ApiError";

export class ServiceUnavailableError extends ApiError {
  constructor(message: string = "Service unavailable") {
    super(503, message);
  }
}
