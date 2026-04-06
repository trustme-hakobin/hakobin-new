import { Transform, Type } from "class-transformer";
import { IsArray, IsEnum, IsNotEmpty, IsOptional, IsString, ValidateNested } from "class-validator";
import type {
  CreateDocumentInput,
  DocumentDetailItem,
  DocumentListQuery,
  DocumentStatus,
  DocumentTargetRole,
  DocumentType,
  UpdateDocumentInput,
} from "../../../../../shared/api-contract";

const documentTypes = ["contract", "invoice", "payroll_statement", "notice", "other"] as const satisfies readonly DocumentType[];
const documentStatuses = ["draft", "issued", "acknowledged", "archived"] as const satisfies readonly DocumentStatus[];
const documentTargetRoles = ["admin", "driver"] as const satisfies readonly DocumentTargetRole[];

export class DocumentDetailItemDto implements DocumentDetailItem {
  @IsString()
  @IsNotEmpty()
  label!: string;

  @IsString()
  @IsNotEmpty()
  value!: string;
}

export class DocumentListQueryDto implements DocumentListQuery {
  @IsOptional()
  @IsString()
  memberId?: string;

  @IsOptional()
  @IsEnum(documentTypes)
  documentType?: DocumentType;

  @IsOptional()
  @IsEnum(documentStatuses)
  status?: DocumentStatus;

  @IsOptional()
  @IsEnum(documentTargetRoles)
  targetRole?: DocumentTargetRole;
}

export class CreateDocumentDto implements CreateDocumentInput {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsEnum(documentTypes)
  documentType!: DocumentType;

  @IsEnum(documentTargetRoles)
  targetRole!: DocumentTargetRole;

  @IsOptional()
  @Transform(({ value }) => (value === "" ? null : value))
  @IsString()
  memberId?: string | null;

  @IsString()
  @IsNotEmpty()
  documentDate!: string;

  @IsString()
  @IsNotEmpty()
  fileName!: string;

  @IsOptional()
  @Transform(({ value }) => (value === "" ? null : value))
  @IsString()
  downloadUrl?: string | null;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DocumentDetailItemDto)
  detailItems?: DocumentDetailItemDto[];

  @IsOptional()
  @IsEnum(documentStatuses)
  status?: DocumentStatus;
}

export class UpdateDocumentDto implements UpdateDocumentInput {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsEnum(documentTypes)
  documentType?: DocumentType;

  @IsOptional()
  @IsEnum(documentTargetRoles)
  targetRole?: DocumentTargetRole;

  @IsOptional()
  @Transform(({ value }) => (value === "" ? null : value))
  @IsString()
  memberId?: string | null;

  @IsOptional()
  @IsString()
  documentDate?: string;

  @IsOptional()
  @IsString()
  fileName?: string;

  @IsOptional()
  @Transform(({ value }) => (value === "" ? null : value))
  @IsString()
  downloadUrl?: string | null;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DocumentDetailItemDto)
  detailItems?: DocumentDetailItemDto[];

  @IsOptional()
  @Transform(({ value }) => (value === "" ? undefined : value))
  @IsEnum(documentStatuses)
  status?: DocumentStatus;
}
