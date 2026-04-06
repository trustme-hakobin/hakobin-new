import { Body, Controller, ForbiddenException, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { list, ok } from "../../common/api-response";
import type { AppRequest } from "../../common/http-request";
import { getRequestId, resolveRequesterForRequest } from "../../common/requester";
import { hakobinRepository } from "../../data/hakobin-repository";
import { CreateReportDto, ReportListQueryDto, UpdateReportDto } from "./report.dto";

@Controller("api/v1/reports")
export class ReportsController {
  @Get()
  async findAll(@Req() req: AppRequest, @Query() query: ReportListQueryDto) {
    const requester = await resolveRequesterForRequest(req);
    const data = await hakobinRepository.listReports(requester, query);
    return list(data, getRequestId(req.headers));
  }

  @Post()
  async create(
    @Req() req: AppRequest,
    @Body() body: CreateReportDto,
  ) {
    const requester = await resolveRequesterForRequest(req);

    const report = await hakobinRepository.createReport(requester, {
      type: body.type.trim(),
      title: body.title.trim(),
      occurredAt: body.occurredAt,
    });
    return ok(report, getRequestId(req.headers));
  }

  @Patch(":reportId")
  async update(
    @Req() req: AppRequest,
    @Param("reportId") reportId: string,
    @Body() body: UpdateReportDto,
  ) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role !== "admin") {
      throw new ForbiddenException("管理者のみ報告更新できます");
    }

    const report = await hakobinRepository.updateReport(requester.tenantId, reportId, {
      status: body.status,
      seen_at: body.seenAt,
    });
    return ok(report, getRequestId(req.headers));
  }

  @Post(":reportId/create-document")
  async createDocument(@Req() req: AppRequest, @Param("reportId") reportId: string) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role !== "admin") {
      throw new ForbiddenException("管理者のみ報告書類を起票できます");
    }

    const document = await hakobinRepository.upsertReportDocument(requester, reportId);
    return ok(document, getRequestId(req.headers));
  }
}
