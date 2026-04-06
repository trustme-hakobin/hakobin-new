import type { ApiEnvelope, ApiError, ApiErrorEnvelope, ApiListMeta, ApiMeta } from "../../../../shared/api-contract";

export function responseMeta(requestId?: string): ApiMeta {
  return {
    requestId: requestId ?? crypto.randomUUID(),
    timestamp: new Date().toISOString(),
  };
}

export function ok<T>(data: T, requestId?: string): ApiEnvelope<T> {
  return {
    data,
    meta: responseMeta(requestId),
  };
}

export function list<T>(data: T[], requestId?: string): ApiEnvelope<T[]> {
  const meta: ApiListMeta = {
    page: 1,
    limit: data.length,
    total: data.length,
    ...responseMeta(requestId),
  };
  return {
    data,
    meta,
  };
}

export function errorResponse(error: ApiError, requestId?: string): ApiErrorEnvelope {
  return {
    error,
    meta: responseMeta(requestId),
  };
}
