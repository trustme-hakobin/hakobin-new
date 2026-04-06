import { BadRequestException, Body, Controller, ForbiddenException, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { list, ok } from "../../common/api-response";
import type { AppRequest } from "../../common/http-request";
import { getRequestId, resolveRequesterForRequest } from "../../common/requester";
import { hakobinRepository } from "../../data/hakobin-repository";
import { CreateTaskDto, TaskListQueryDto, UpdateTaskDto } from "./task.dto";

@Controller("api/v1/tasks")
export class TasksController {
  @Get()
  async findAll(@Req() req: AppRequest, @Query() query: TaskListQueryDto) {
    const requester = await resolveRequesterForRequest(req);
    const data = await hakobinRepository.listTasks(requester, query);
    return list(data, getRequestId(req.headers));
  }

  @Post()
  async create(
    @Req() req: AppRequest,
    @Body() body: CreateTaskDto,
  ) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role !== "admin") {
      throw new ForbiddenException("管理者のみタスク作成できます");
    }

    const task = await hakobinRepository.createTask(requester.tenantId, {
      title: body.title.trim(),
      description: body.description ?? "",
      status: body.status ?? "todo",
      priority: body.priority ?? "medium",
      dueDate: body.dueDate ?? new Date().toISOString().slice(0, 10),
      assigneeMemberIds: body.assigneeMemberIds ?? [],
    });

    return ok(task, getRequestId(req.headers));
  }

  @Patch(":taskId")
  async update(
    @Req() req: AppRequest,
    @Param("taskId") taskId: string,
    @Body() body: UpdateTaskDto,
  ) {
    const requester = await resolveRequesterForRequest(req);
    const visibleTasks = await hakobinRepository.listTasks(requester, {});
    const task = visibleTasks.find((item) => item.taskId === taskId);
    if (!task) {
      throw new BadRequestException("タスクが見つかりません");
    }

    if (requester.role === "driver") {
      if (!body.status) {
        throw new BadRequestException("driver は status のみ更新できます");
      }
      const updated = await hakobinRepository.updateTask(requester, taskId, { status: body.status });
      return ok(updated, getRequestId(req.headers));
    }

    const updated = await hakobinRepository.updateTask(requester, taskId, {
      title: body.title,
      description: body.description,
      status: body.status,
      priority: body.priority,
      due_date: body.dueDate,
      assignee_member_ids: body.assigneeMemberIds,
    });
    return ok(updated, getRequestId(req.headers));
  }
}
