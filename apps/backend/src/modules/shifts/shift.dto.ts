import { IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString } from "class-validator";
import type {
  CreateConfirmedShiftInput,
  CreateShiftRequestInput,
  ReviewShiftRequestInput,
  ShiftListQuery,
  ShiftRequestStatus,
} from "../../../../../shared/api-contract";

const reviewStatuses = ["approved", "rejected"] as const satisfies readonly Extract<
  ShiftRequestStatus,
  "approved" | "rejected"
>[];

export class CreateShiftRequestDto implements CreateShiftRequestInput {
  @IsDateString()
  date!: string;

  @IsString()
  @IsNotEmpty()
  shiftType!: string;

  @IsOptional()
  @IsString()
  memo?: string;
}

export class ReviewShiftRequestDto implements ReviewShiftRequestInput {
  @IsEnum(reviewStatuses)
  status!: Extract<ShiftRequestStatus, "approved" | "rejected">;
}

export class CreateConfirmedShiftDto implements CreateConfirmedShiftInput {
  @IsString()
  @IsNotEmpty()
  memberId!: string;

  @IsDateString()
  date!: string;

  @IsString()
  @IsNotEmpty()
  shiftType!: string;

  @IsOptional()
  @IsString()
  courseName?: string;

  @IsOptional()
  @IsString()
  memo?: string;
}

export class ShiftListQueryDto implements ShiftListQuery {
  @IsOptional()
  @IsString()
  memberId?: string;

  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @IsOptional()
  @IsDateString()
  dateTo?: string;

  @IsOptional()
  @IsEnum(["requested", "approved", "rejected"] as const satisfies readonly ShiftRequestStatus[])
  requestStatus?: ShiftRequestStatus;
}
