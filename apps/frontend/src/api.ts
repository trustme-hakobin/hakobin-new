import type { ApiEnvelope, ApiErrorEnvelope, Role } from "./types";
import { createRequestId } from "./request-id";

type RequestOptions = {
  accessToken?: string | null;
  method?: "GET" | "POST" | "PATCH";
  body?: unknown;
};

function devHeaders(role: Role) {
  return {
    "x-dev-role": role,
    "x-dev-tenant-id": "tenant_trustme",
    ...(role === "driver" ? { "x-dev-member-id": "mem_002" } : {}),
  };
}

function resolveErrorMessage(payload: unknown, fallback: string) {
  if (typeof payload === "object" && payload !== null) {
    const maybeApiError = "error" in payload ? payload.error : undefined;
    if (typeof maybeApiError === "object" && maybeApiError !== null) {
      const errorMessage = "message" in maybeApiError ? maybeApiError.message : undefined;
      if (typeof errorMessage === "string") {
        const details = "details" in maybeApiError ? maybeApiError.details : undefined;
        if (Array.isArray(details) && typeof details[0] === "string") {
          return `${errorMessage}: ${details[0]}`;
        }
        return errorMessage;
      }
    }

    const maybeMessage = "message" in payload ? payload.message : undefined;
    if (typeof maybeMessage === "string") {
      return maybeMessage;
    }
    if (Array.isArray(maybeMessage) && typeof maybeMessage[0] === "string") {
      return maybeMessage[0];
    }
    const maybeError = "error" in payload ? payload.error : undefined;
    if (typeof maybeError === "object" && maybeError !== null && "message" in maybeError) {
      const nestedMessage = maybeError.message;
      if (typeof nestedMessage === "string") {
        return nestedMessage;
      }
    }
  }

  return fallback;
}

function resolveResponseRequestId(payload: unknown) {
  if (typeof payload !== "object" || payload === null) {
    return null;
  }

  const maybeMeta = "meta" in payload ? payload.meta : undefined;
  if (typeof maybeMeta === "object" && maybeMeta !== null && "requestId" in maybeMeta) {
    const requestId = maybeMeta.requestId;
    return typeof requestId === "string" ? requestId : null;
  }

  return null;
}

function buildHeaders(role: Role, options: RequestOptions, requestId: string) {
  return {
    "x-request-id": requestId,
    ...(options.accessToken ? { Authorization: `Bearer ${options.accessToken}` } : devHeaders(role)),
    ...(options.body ? { "Content-Type": "application/json" } : {}),
  };
}

export async function requestJson<T>(path: string, role: Role, options: RequestOptions = {}): Promise<T> {
  const requestId = createRequestId();
  const response = await fetch(path, {
    method: options.method ?? "GET",
    headers: buildHeaders(role, options, requestId),
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  });

  const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | ApiErrorEnvelope | null;
  if (!response.ok) {
    const resolvedRequestId = resolveResponseRequestId(payload) ?? requestId;
    throw new Error(`${resolveErrorMessage(payload, `request failed: ${path}`)} [requestId: ${resolvedRequestId}]`);
  }

  if (payload && "data" in payload) {
    return payload.data;
  }

  throw new Error(`response payload is invalid: ${path} [requestId: ${requestId}]`);
}

export async function openFile(path: string, role: Role, options: Pick<RequestOptions, "accessToken"> = {}): Promise<void> {
  const requestId = createRequestId();
  const response = await fetch(path, {
    method: "GET",
    headers: buildHeaders(role, options, requestId),
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as ApiEnvelope<unknown> | ApiErrorEnvelope | null;
    const resolvedRequestId = resolveResponseRequestId(payload) ?? requestId;
    throw new Error(`${resolveErrorMessage(payload, `request failed: ${path}`)} [requestId: ${resolvedRequestId}]`);
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  window.open(objectUrl, "_blank", "noopener,noreferrer");
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}

export async function openDocumentPreview(path: string, role: Role, options: Pick<RequestOptions, "accessToken"> = {}): Promise<void> {
  const requestId = createRequestId();
  const response = await fetch(path, {
    method: "GET",
    headers: buildHeaders(role, options, requestId),
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as ApiEnvelope<unknown> | ApiErrorEnvelope | null;
    const resolvedRequestId = resolveResponseRequestId(payload) ?? requestId;
    throw new Error(`${resolveErrorMessage(payload, `request failed: ${path}`)} [requestId: ${resolvedRequestId}]`);
  }

  const html = await response.text();
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const objectUrl = URL.createObjectURL(blob);
  window.open(objectUrl, "_blank", "noopener,noreferrer");
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}

export async function openDocumentPrintPreview(path: string, role: Role, options: Pick<RequestOptions, "accessToken"> = {}): Promise<void> {
  await openDocumentPreview(`${path}${path.includes("?") ? "&" : "?"}print=1`, role, options);
}
