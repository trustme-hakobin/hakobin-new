import { Body, Controller, ForbiddenException, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { ok } from "../../common/api-response";
import type { AppRequest } from "../../common/http-request";
import { getRequestId, resolveRequesterForRequest } from "../../common/requester";
import { hakobinRepository } from "../../data/hakobin-repository";
import { CreateConfirmedShiftDto, CreateShiftRequestDto, ReviewShiftRequestDto, ShiftListQueryDto } from "./shift.dto";

@Controller("api/v1")
export class ShiftsController {
  @Get("shifts")
  async findAll(@Req() req: AppRequest, @Query() query: ShiftListQueryDto) {
    const requester = await resolveRequesterForRequest(req);
    const data = await hakobinRepository.listShiftBundle(requester, query);
    return ok(data, getRequestId(req.headers));
  }

  @Post("shift-requests")
  async createShiftRequest(
    @Req() req: AppRequest,
    @Body() body: CreateShiftRequestDto,
  ) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role !== "driver") {
      throw new ForbiddenException("ドライバーのみ希望シフトを提出できます");
    }

    const request = await hakobinRepository.createShiftRequest(requester, body);
    return ok(request, getRequestId(req.headers));
  }

  @Patch("shift-requests/:requestId")
  async reviewShiftRequest(
    @Req() req: AppRequest,
    @Param("requestId") requestId: string,
    @Body() body: ReviewShiftRequestDto,
  ) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role !== "admin") {
      throw new ForbiddenException("管理者のみ希望シフトを承認できます");
    }

    const request = await hakobinRepository.reviewShiftRequest(requester.tenantId, requestId, body.status);
    return ok(request, getRequestId(req.headers));
  }

  @Post("confirmed-shifts")
  async createConfirmedShift(
    @Req() req: AppRequest,
    @Body() body: CreateConfirmedShiftDto,
  ) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role !== "admin") {
      throw new ForbiddenException("管理者のみ確定シフトを登録できます");
    }

    const confirmedShift = await hakobinRepository.createConfirmedShift(requester.tenantId, body);
    return ok(confirmedShift, getRequestId(req.headers));
  }

  @Post("confirmed-shifts/:confirmedShiftId/create-document")
  async createConfirmedShiftDocument(
    @Req() req: AppRequest,
    @Param("confirmedShiftId") confirmedShiftId: string,
  ) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role !== "admin") {
      throw new ForbiddenException("管理者のみシフト通知書を起票できます");
    }

    const document = await hakobinRepository.upsertConfirmedShiftDocument(requester, confirmedShiftId);
    return ok(document, getRequestId(req.headers));
  }
}
