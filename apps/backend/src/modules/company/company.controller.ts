import { Body, Controller, ForbiddenException, Get, Patch, Req } from "@nestjs/common";
import { ok } from "../../common/api-response";
import type { AppRequest } from "../../common/http-request";
import { getRequestId, resolveRequesterForRequest } from "../../common/requester";
import { hakobinRepository } from "../../data/hakobin-repository";
import { UpdateCompanySettingsDto } from "./company.dto";

@Controller("api/v1/company-settings")
export class CompanyController {
  @Get()
  async findOne(@Req() req: AppRequest) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role !== "admin") {
      throw new ForbiddenException("管理者のみ会社設定を参照できます");
    }

    const settings = await hakobinRepository.getCompanySettings(requester.tenantId);
    return ok(settings, getRequestId(req.headers));
  }

  @Patch()
  async update(@Req() req: AppRequest, @Body() body: UpdateCompanySettingsDto) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role !== "admin") {
      throw new ForbiddenException("管理者のみ会社設定を更新できます");
    }

    const settings = await hakobinRepository.updateCompanySettings(requester, {
      companyName: body.companyName,
      invoiceRules: body.invoiceRules,
      documentTexts: body.documentTexts,
    });
    return ok(settings, getRequestId(req.headers));
  }
}
