import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { finalize, type Observable } from "rxjs";
import type { AppRequest } from "./http-request";

type ResponseLike = {
  statusCode: number;
};

@Injectable()
export class ApiLoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<AppRequest>();
    const response = http.getResponse<ResponseLike>();
    const startedAt = Date.now();

    return next.handle().pipe(
      finalize(() => {
        const requester = request.requester;
        console.info(
          JSON.stringify({
            level: "info",
            timestamp: new Date().toISOString(),
            requestId: request.requestId ?? request.headers["x-request-id"] ?? null,
            method: request.method ?? null,
            path: request.url ?? null,
            statusCode: response.statusCode,
            durationMs: Date.now() - startedAt,
            role: requester?.role ?? null,
            tenantId: requester?.tenantId ?? null,
            memberId: requester?.memberId ?? null,
            accountId: requester?.accountId ?? null,
          }),
        );
      }),
    );
  }
}
