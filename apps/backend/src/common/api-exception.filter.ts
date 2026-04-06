import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from "@nestjs/common";
import type { ApiError } from "../../../../shared/api-contract";
import { readHeader } from "./requester";
import { errorResponse } from "./api-response";

type HttpExceptionPayload = {
  message?: string | string[];
  error?: string;
  statusCode?: number;
};

function normalizeCode(value: string) {
  return value
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toUpperCase();
}

function normalizeHttpError(exception: HttpException, path: string): ApiError {
  const status = exception.getStatus();
  const response = exception.getResponse();

  if (typeof response === "string") {
    return {
      code: status === HttpStatus.BAD_REQUEST ? "BAD_REQUEST" : normalizeCode(exception.name),
      message: response,
      status,
      path,
    };
  }

  const payload = response as HttpExceptionPayload;
  const details = Array.isArray(payload.message) ? payload.message : undefined;
  const message = typeof payload.message === "string" ? payload.message : details?.[0] ?? exception.message;
  const sourceCode =
    details && details.length > 0
      ? "VALIDATION_ERROR"
      : payload.error
        ? normalizeCode(payload.error)
        : normalizeCode(exception.name);

  return {
    code: sourceCode,
    message,
    ...(details && details.length > 0 ? { details } : {}),
    status,
    path,
  };
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const context = host.switchToHttp();
    const response = context.getResponse<{ status: (code: number) => { json: (body: unknown) => void } }>();
    const request = context.getRequest<{ headers: Record<string, string | string[] | undefined>; url: string }>();
    const requestId = readHeader(request.headers, "x-request-id");
    const path = request.url;

    if (exception instanceof HttpException) {
      const normalized = normalizeHttpError(exception, path);
      response.status(normalized.status).json(errorResponse(normalized, requestId));
      return;
    }

    console.error(exception);
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(
      errorResponse(
        {
          code: "INTERNAL_SERVER_ERROR",
          message: "予期しないエラーが発生しました",
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          path,
        },
        requestId,
      ),
    );
  }
}
