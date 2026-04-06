import { Controller, Get, Req } from "@nestjs/common";
import { ok } from "../../common/api-response";
import type { AppRequest } from "../../common/http-request";
import { getRequestId, resolveRequesterForRequest } from "../../common/requester";
import { hakobinRepository } from "../../data/hakobin-repository";

@Controller("api/v1/dashboard")
export class DashboardController {
  @Get("summary")
  async summary(@Req() req: AppRequest) {
    const requester = await resolveRequesterForRequest(req);
    const summary = await hakobinRepository.getDashboardSummary(requester.tenantId);
    return ok(summary, getRequestId(req.headers));
  }
}
