import { IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString } from "class-validator";
import type { CreateReportInput, ReportListQuery, ReportStatus, UpdateReportInput } from "../../../../../shared/api-contract";

const reportStatuses = ["submitted", "reviewed", "closed"] as const satisfies readonly ReportStatus[];

export class CreateReportDto implements CreateReportInput {
  @IsString()
  @IsNotEmpty()
  type!: string;

  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsDateString()
  occurredAt!: string;
}

export class UpdateReportDto implements UpdateReportInput {
  @IsOptional()
  @IsEnum(reportStatuses)
  status?: ReportStatus;

  @IsOptional()
  @IsDateString()
  seenAt?: string | null;
}

export class ReportListQueryDto implements ReportListQuery {
  @IsOptional()
  @IsEnum(reportStatuses)
  status?: ReportStatus;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @IsOptional()
  @IsDateString()
  dateTo?: string;
}
