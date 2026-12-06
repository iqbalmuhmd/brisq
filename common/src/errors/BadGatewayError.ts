import { ApiError } from "./ApiError";

export class BadGatewayError extends ApiError {
  constructor(message: string = "Bad Gateway") {
    super(502, message);
  }
}
