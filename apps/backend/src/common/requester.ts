import { UnauthorizedException } from "@nestjs/common";
import { getFirebaseAdminAuth } from "../integrations/firebase-admin";
import { hakobinRepository } from "../data/hakobin-repository";
import type { BackendRole } from "../../../../shared/api-contract";
import type { AppHeaders, AppRequest } from "./http-request";

export type RequesterRole = BackendRole;

export type Requester = {
  accountId: string;
  tenantId: string;
  role: RequesterRole;
  memberId: string | null;
  name: string;
};

type HeadersLike = AppHeaders;

export function readHeader(headers: HeadersLike, name: string) {
  const value = headers[name];
  return Array.isArray(value) ? value[0] : value;
}

export function getRequestId(headers: HeadersLike) {
  return readHeader(headers, "x-request-id") ?? crypto.randomUUID();
}

export function resolveRequester(headers: HeadersLike): Requester {
  const role = (readHeader(headers, "x-dev-role") ?? "admin") as RequesterRole;
  const tenantId = readHeader(headers, "x-dev-tenant-id") ?? "tenant_trustme";
  const memberId = readHeader(headers, "x-dev-member-id") ?? (role === "driver" ? "mem_002" : null);

  return {
    accountId: role === "driver" ? "acc_driver_001" : "acc_admin_001",
    tenantId,
    role,
    memberId,
    name: role === "driver" ? "高橋 剛" : "管理者A",
  };
}

type DecodedClaims = {
  uid: string;
  role?: RequesterRole;
  tenant_id?: string;
  member_id?: string;
  name?: string;
};

export async function resolveRequesterFromHeaders(headers: HeadersLike): Promise<Requester> {
  const authorization = readHeader(headers, "authorization") ?? readHeader(headers, "Authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return resolveRequester(headers);
  }

  const idToken = authorization.replace("Bearer ", "").trim();
  const auth = getFirebaseAdminAuth();
  if (!auth) {
    return resolveRequester(headers);
  }

  const decoded = (await auth.verifyIdToken(idToken)) as DecodedClaims;
  const profile = await hakobinRepository.findAccountByFirebaseUid(decoded.uid);
  if (profile) {
    return {
      accountId: profile.accountId,
      tenantId: profile.tenantId,
      role: profile.role,
      memberId: profile.memberId,
      name: profile.name,
    };
  }

  if (decoded.role && decoded.tenant_id) {
    return {
      accountId: decoded.uid,
      tenantId: decoded.tenant_id,
      role: decoded.role,
      memberId: decoded.member_id ?? null,
      name: decoded.name ?? "Firebase User",
    };
  }

  throw new UnauthorizedException("Firebase トークンは有効ですが、アカウント情報を解決できません");
}

export async function resolveRequesterForRequest(request: AppRequest): Promise<Requester> {
  if (request.requester) {
    return request.requester;
  }

  const requester = await resolveRequesterFromHeaders(request.headers);
  request.requester = requester;
  request.requestId = request.requestId ?? getRequestId(request.headers);
  return requester;
}
