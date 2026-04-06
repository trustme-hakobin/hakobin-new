import { Transform, Type } from "class-transformer";
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Min } from "class-validator";
import type {
  CreatePayrollInput,
  PayrollListQuery,
  PayrollStatus,
  UpdatePayrollInput,
} from "../../../../../shared/api-contract";

const payrollStatuses = ["draft", "sent", "confirmed", "paid"] as const satisfies readonly PayrollStatus[];

export class PayrollListQueryDto implements PayrollListQuery {
  @IsOptional()
  @IsString()
  memberId?: string;

  @IsOptional()
  @IsString()
  payrollMonth?: string;

  @IsOptional()
  @IsEnum(payrollStatuses)
  status?: PayrollStatus;
}

export class CreatePayrollDto implements CreatePayrollInput {
  @IsString()
  @IsNotEmpty()
  memberId!: string;

  @IsString()
  @IsNotEmpty()
  payrollMonth!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  baseAmount!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  allowanceAmount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  deductionAmount?: number;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsEnum(payrollStatuses)
  status?: PayrollStatus;
}

export class UpdatePayrollDto implements UpdatePayrollInput {
  @IsOptional()
  @IsString()
  payrollMonth?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  baseAmount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  allowanceAmount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  deductionAmount?: number;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @Transform(({ value }) => (value === "" ? undefined : value))
  @IsEnum(payrollStatuses)
  status?: PayrollStatus;
}
