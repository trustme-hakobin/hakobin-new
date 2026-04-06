import { Transform } from "class-transformer";
import { IsBoolean, IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString } from "class-validator";
import type {
  CreateNotificationInput,
  NotificationCategory,
  NotificationListQuery,
  NotificationTargetRole,
  UpdateNotificationInput,
} from "../../../../../shared/api-contract";

const notificationCategories = ["task", "shift", "report", "rollcall", "system"] as const satisfies readonly NotificationCategory[];
const notificationTargetRoles = ["admin", "driver"] as const satisfies readonly NotificationTargetRole[];

export class NotificationListQueryDto implements NotificationListQuery {
  @IsOptional()
  @IsEnum(notificationCategories)
  category?: NotificationCategory;

  @IsOptional()
  @Transform(({ value }) => (value === "true" || value === true ? true : undefined))
  @IsBoolean()
  unreadOnly?: boolean;
}

export class CreateNotificationDto implements CreateNotificationInput {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  body!: string;

  @IsOptional()
  @IsEnum(notificationCategories)
  category?: NotificationCategory;

  @IsEnum(notificationTargetRoles)
  targetRole!: NotificationTargetRole;

  @IsOptional()
  @IsString()
  memberId?: string | null;

  @IsOptional()
  @IsString()
  linkTab?: string | null;
}

export class UpdateNotificationDto implements UpdateNotificationInput {
  @IsOptional()
  @IsDateString()
  readAt?: string | null;
}
