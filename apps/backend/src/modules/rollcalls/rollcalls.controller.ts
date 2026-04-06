import { Body, Controller, ForbiddenException, Get, Param, Post, Query, Req } from "@nestjs/common";
import { list, ok } from "../../common/api-response";
import type { AppRequest } from "../../common/http-request";
import { getRequestId, resolveRequesterForRequest } from "../../common/requester";
import { hakobinRepository } from "../../data/hakobin-repository";
import { CreateRollcallDto, RollcallListQueryDto } from "./rollcall.dto";

@Controller("api/v1/rollcalls")
export class RollcallsController {
  @Get()
  async findAll(@Req() req: AppRequest, @Query() query: RollcallListQueryDto) {
    const requester = await resolveRequesterForRequest(req);
    const data = await hakobinRepository.listRollcalls(requester, query);
    return list(data, getRequestId(req.headers));
  }

  @Post()
  async create(
    @Req() req: AppRequest,
    @Body() body: CreateRollcallDto,
  ) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role !== "driver") {
      throw new ForbiddenException("ドライバーのみ点呼登録できます");
    }

    const rollcall = await hakobinRepository.createRollcall(requester, body);
    return ok(rollcall, getRequestId(req.headers));
  }

  @Post(":rollcallId/create-document")
  async createDocument(@Req() req: AppRequest, @Param("rollcallId") rollcallId: string) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role !== "admin") {
      throw new ForbiddenException("管理者のみ点呼記録票を起票できます");
    }

    const document = await hakobinRepository.upsertRollcallDocument(requester, rollcallId);
    return ok(document, getRequestId(req.headers));
  }
}
