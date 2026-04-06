import { BadRequestException, Body, Controller, ForbiddenException, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { list, ok } from "../../common/api-response";
import type { AppRequest } from "../../common/http-request";
import { getRequestId, resolveRequesterForRequest } from "../../common/requester";
import { hakobinRepository } from "../../data/hakobin-repository";
import { CreatePayrollDto, PayrollListQueryDto, UpdatePayrollDto } from "./payroll.dto";

@Controller("api/v1/payrolls")
export class PayrollsController {
  @Get()
  async findAll(@Req() req: AppRequest, @Query() query: PayrollListQueryDto) {
    const requester = await resolveRequesterForRequest(req);
    const data = await hakobinRepository.listPayrolls(requester, query);
    return list(data, getRequestId(req.headers));
  }

  @Post()
  async create(@Req() req: AppRequest, @Body() body: CreatePayrollDto) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role !== "admin") {
      throw new ForbiddenException("管理者のみ給与明細を登録できます");
    }

    const payroll = await hakobinRepository.createPayroll(requester.tenantId, {
      memberId: body.memberId,
      payrollMonth: body.payrollMonth.trim(),
      baseAmount: body.baseAmount,
      allowanceAmount: body.allowanceAmount ?? 0,
      deductionAmount: body.deductionAmount ?? 0,
      note: body.note?.trim() ?? "",
      status: body.status ?? "draft",
    });
    return ok(payroll, getRequestId(req.headers));
  }

  @Patch(":payrollId")
  async update(
    @Req() req: AppRequest,
    @Param("payrollId") payrollId: string,
    @Body() body: UpdatePayrollDto,
  ) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role === "driver") {
      if (body.status !== "confirmed") {
        throw new BadRequestException("driver は confirmed のみ更新できます");
      }
      const payroll = await hakobinRepository.updatePayroll(requester, payrollId, { status: "confirmed" });
      return ok(payroll, getRequestId(req.headers));
    }

    const payroll = await hakobinRepository.updatePayroll(requester, payrollId, {
      payrollMonth: body.payrollMonth?.trim(),
      baseAmount: body.baseAmount,
      allowanceAmount: body.allowanceAmount,
      deductionAmount: body.deductionAmount,
      note: body.note?.trim(),
      status: body.status,
    });
    return ok(payroll, getRequestId(req.headers));
  }

  @Post(":payrollId/create-document")
  async createDocument(@Req() req: AppRequest, @Param("payrollId") payrollId: string) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role !== "admin") {
      throw new ForbiddenException("管理者のみ給与明細書類を起票できます");
    }

    const document = await hakobinRepository.upsertPayrollStatementDocument(requester, payrollId);
    return ok(document, getRequestId(req.headers));
  }

  @Post(":payrollId/create-invoice")
  async createInvoice(@Req() req: AppRequest, @Param("payrollId") payrollId: string) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role !== "admin") {
      throw new ForbiddenException("管理者のみ請求書を起票できます");
    }

    const document = await hakobinRepository.upsertPayrollInvoiceDocument(requester, payrollId);
    return ok(document, getRequestId(req.headers));
  }
}
