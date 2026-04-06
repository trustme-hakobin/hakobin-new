import { Type } from "class-transformer";
import { IsArray, IsInt, IsOptional, IsString, Max, Min, ValidateNested } from "class-validator";
import type { UpdateCompanySettingsInput } from "../../../../../shared/api-contract";

export class UpdateCompanyInvoiceSettingsDto implements NonNullable<UpdateCompanySettingsInput["invoiceRules"]> {
  @IsOptional()
  @IsString()
  numberPrefix?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  taxRatePercent?: number;

  @IsOptional()
  @IsString()
  dueDay?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(12)
  dueMonthOffset?: number;
}

export class UpdateCompanyDocumentTextSettingsDto implements NonNullable<UpdateCompanySettingsInput["documentTexts"]> {
  @IsOptional()
  @IsString()
  headerNote?: string;

  @IsOptional()
  @IsString()
  contractIntro?: string;

  @IsOptional()
  @IsString()
  contractClosingNote?: string;

  @IsOptional()
  @IsString()
  contractTitleTemplate?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(60)
  contractPeriodMonths?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  contractOfficeOptions?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  contractEmploymentOptions?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  contractCompensationOptions?: string[];

  @IsOptional()
  @IsString()
  contractDefaultBody?: string;

  @IsOptional()
  @IsString()
  invoiceIntro?: string;

  @IsOptional()
  @IsString()
  invoiceClosingNote?: string;

  @IsOptional()
  @IsString()
  payrollIntro?: string;

  @IsOptional()
  @IsString()
  payrollClosingNote?: string;

  @IsOptional()
  @IsString()
  noticeIntro?: string;

  @IsOptional()
  @IsString()
  noticeClosingNote?: string;

  @IsOptional()
  @IsString()
  noticeDefaultBody?: string;

  @IsOptional()
  @IsString()
  reportIntro?: string;

  @IsOptional()
  @IsString()
  reportClosingNote?: string;

  @IsOptional()
  @IsString()
  reportDefaultBody?: string;

  @IsOptional()
  @IsString()
  rollcallIntro?: string;

  @IsOptional()
  @IsString()
  rollcallClosingNote?: string;

  @IsOptional()
  @IsString()
  rollcallDefaultBody?: string;

  @IsOptional()
  @IsString()
  otherIntro?: string;

  @IsOptional()
  @IsString()
  otherClosingNote?: string;

  @IsOptional()
  @IsString()
  otherDefaultBody?: string;

  @IsOptional()
  @IsString()
  issuerSignatureNote?: string;

  @IsOptional()
  @IsString()
  recipientSignatureNote?: string;
}

export class UpdateCompanySettingsDto implements UpdateCompanySettingsInput {
  @IsOptional()
  @IsString()
  companyName?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => UpdateCompanyInvoiceSettingsDto)
  invoiceRules?: UpdateCompanyInvoiceSettingsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => UpdateCompanyDocumentTextSettingsDto)
  documentTexts?: UpdateCompanyDocumentTextSettingsDto;
}
