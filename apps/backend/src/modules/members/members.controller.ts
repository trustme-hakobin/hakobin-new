import { Body, Controller, ForbiddenException, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { list, ok } from "../../common/api-response";
import type { AppRequest } from "../../common/http-request";
import { getRequestId, resolveRequesterForRequest } from "../../common/requester";
import { hakobinRepository } from "../../data/hakobin-repository";
import { CreateMemberDto, MemberListQueryDto, UpdateMemberDto } from "./member-query.dto";

@Controller("api/v1/members")
export class MembersController {
  @Get()
  async findAll(@Req() req: AppRequest, @Query() query: MemberListQueryDto) {
    const requester = await resolveRequesterForRequest(req);
    const data = await hakobinRepository.listMembers(requester, query);
    return list(data, getRequestId(req.headers));
  }

  @Get(":memberId")
  async findOne(
    @Req() req: AppRequest,
    @Param("memberId") memberId: string,
  ) {
    const requester = await resolveRequesterForRequest(req);
    const members = await hakobinRepository.listMembers(requester, { memberId });
    const member = members.find((item) => item.memberId === memberId) ?? null;
    return ok(member, getRequestId(req.headers));
  }

  @Post()
  async create(@Req() req: AppRequest, @Body() body: CreateMemberDto) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role === "driver") {
      throw new ForbiddenException("管理者のみドライバー情報を登録できます");
    }

    const member = await hakobinRepository.createMember(requester.tenantId, {
      name: body.name.trim(),
      officeNames: body.officeNames ?? [],
      position: body.position ?? "",
      contractEmploymentType: body.contractEmploymentType?.trim() ?? "",
      contractCategory: body.contractCategory?.trim() ?? "",
      contractCompensationType: body.contractCompensationType?.trim() ?? "",
      licenseExpiry: body.licenseExpiry,
      employmentStatus: body.employmentStatus ?? "active",
    });
    return ok(member, getRequestId(req.headers));
  }

  @Patch(":memberId")
  async update(
    @Req() req: AppRequest,
    @Param("memberId") memberId: string,
    @Body() body: UpdateMemberDto,
  ) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role === "driver") {
      throw new ForbiddenException("管理者のみドライバー情報を更新できます");
    }

    const member = await hakobinRepository.updateMember(requester, memberId, {
      name: body.name?.trim(),
      officeNames: body.officeNames,
      position: body.position,
      contractEmploymentType: body.contractEmploymentType?.trim(),
      contractCategory: body.contractCategory?.trim(),
      contractCompensationType: body.contractCompensationType?.trim(),
      licenseExpiry: body.licenseExpiry,
      employmentStatus: body.employmentStatus,
    });
    return ok(member, getRequestId(req.headers));
  }
}
