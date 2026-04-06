import { Body, Controller, ForbiddenException, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { list, ok } from "../../common/api-response";
import type { AppRequest } from "../../common/http-request";
import { getRequestId, resolveRequesterForRequest } from "../../common/requester";
import { hakobinRepository } from "../../data/hakobin-repository";
import { CreateNotificationDto, NotificationListQueryDto, UpdateNotificationDto } from "./notification.dto";

@Controller("api/v1/notifications")
export class NotificationsController {
  @Get()
  async findAll(@Req() req: AppRequest, @Query() query: NotificationListQueryDto) {
    const requester = await resolveRequesterForRequest(req);
    const data = await hakobinRepository.listNotifications(requester, query);
    return list(data, getRequestId(req.headers));
  }

  @Post()
  async create(@Req() req: AppRequest, @Body() body: CreateNotificationDto) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role !== "admin") {
      throw new ForbiddenException("管理者のみ通知を送信できます");
    }

    const notification = await hakobinRepository.createNotification(requester.tenantId, {
      title: body.title.trim(),
      body: body.body.trim(),
      category: body.category ?? "system",
      targetRole: body.targetRole,
      memberId: body.memberId ?? null,
      linkTab: body.linkTab ?? null,
    });
    return ok(notification, getRequestId(req.headers));
  }

  @Patch(":notificationId")
  async update(
    @Req() req: AppRequest,
    @Param("notificationId") notificationId: string,
    @Body() body: UpdateNotificationDto,
  ) {
    const requester = await resolveRequesterForRequest(req);
    const notification = await hakobinRepository.updateNotification(requester, notificationId, {
      readAt: body.readAt === undefined ? new Date().toISOString() : body.readAt,
    });
    return ok(notification, getRequestId(req.headers));
  }
}
