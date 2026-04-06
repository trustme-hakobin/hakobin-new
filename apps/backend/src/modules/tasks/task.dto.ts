import { IsArray, IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString } from "class-validator";
import type { CreateTaskInput, TaskListQuery, TaskPriority, TaskStatus, UpdateTaskInput } from "../../../../../shared/api-contract";

const taskStatuses = ["todo", "in_progress", "done"] as const satisfies readonly TaskStatus[];
const taskPriorities = ["high", "medium", "low"] as const satisfies readonly TaskPriority[];

export class CreateTaskDto implements CreateTaskInput {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(taskStatuses)
  status?: TaskStatus;

  @IsOptional()
  @IsEnum(taskPriorities)
  priority?: TaskPriority;

  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  assigneeMemberIds?: string[];
}

export class UpdateTaskDto implements UpdateTaskInput {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(taskStatuses)
  status?: TaskStatus;

  @IsOptional()
  @IsEnum(taskPriorities)
  priority?: TaskPriority;

  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  assigneeMemberIds?: string[];
}

export class TaskListQueryDto implements TaskListQuery {
  @IsOptional()
  @IsEnum(taskStatuses)
  status?: TaskStatus;

  @IsOptional()
  @IsEnum(taskPriorities)
  priority?: TaskPriority;

  @IsOptional()
  @IsString()
  assigneeMemberId?: string;

  @IsOptional()
  @IsDateString()
  dueDateFrom?: string;

  @IsOptional()
  @IsDateString()
  dueDateTo?: string;
}
