import { Controller, Get, Req } from "@nestjs/common";
import { ok } from "../../common/api-response";
import type { AppRequest } from "../../common/http-request";
import { getRequestId, resolveRequesterForRequest } from "../../common/requester";
import { hakobinRepository } from "../../data/hakobin-repository";

@Controller("api/v1/auth")
export class AuthController {
  @Get("me")
  async me(@Req() req: AppRequest) {
    const requester = await resolveRequesterForRequest(req);
    const companyName = await hakobinRepository.getTenantCompanyName(requester.tenantId);
    const featureFlags = await hakobinRepository.getTenantFeatureFlags(requester.tenantId);

    return ok({
      accountId: requester.accountId,
      tenantId: requester.tenantId,
      role: requester.role,
      roles: [requester.role],
      memberId: requester.memberId,
      name: requester.name,
      companyName,
      featureFlags,
    }, getRequestId(req.headers));
  }
}
