import { IsArray, IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString } from "class-validator";
import type {
  CreateMemberInput,
  EmploymentStatus,
  MemberListQuery,
  UpdateMemberInput,
} from "../../../../../shared/api-contract";

const employmentStatuses = ["active", "inactive"] as const satisfies readonly EmploymentStatus[];

export class CreateMemberDto implements CreateMemberInput {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  officeNames?: string[];

  @IsOptional()
  @IsString()
  position?: string;

  @IsOptional()
  @IsString()
  contractEmploymentType?: string;

  @IsOptional()
  @IsString()
  contractCategory?: string;

  @IsOptional()
  @IsString()
  contractCompensationType?: string;

  @IsOptional()
  @IsDateString()
  licenseExpiry?: string;

  @IsOptional()
  @IsEnum(employmentStatuses)
  employmentStatus?: EmploymentStatus;
}

export class UpdateMemberDto implements UpdateMemberInput {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  officeNames?: string[];

  @IsOptional()
  @IsString()
  position?: string;

  @IsOptional()
  @IsString()
  contractEmploymentType?: string;

  @IsOptional()
  @IsString()
  contractCategory?: string;

  @IsOptional()
  @IsString()
  contractCompensationType?: string;

  @IsOptional()
  @IsDateString()
  licenseExpiry?: string;

  @IsOptional()
  @IsEnum(employmentStatuses)
  employmentStatus?: EmploymentStatus;
}

export class MemberListQueryDto implements MemberListQuery {
  @IsOptional()
  @IsString()
  memberId?: string;

  @IsOptional()
  @IsEnum(employmentStatuses)
  employmentStatus?: EmploymentStatus;

  @IsOptional()
  @IsString()
  officeName?: string;
}
