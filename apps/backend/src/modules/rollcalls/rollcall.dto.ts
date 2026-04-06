import { IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString } from "class-validator";
import type {
  CreateRollcallInput,
  RollcallAlertStatus,
  RollcallListQuery,
  RollcallType,
} from "../../../../../shared/api-contract";

const rollcallTypes = ["業務前点呼", "業務後点呼", "日常点検"] as const satisfies readonly RollcallType[];
const rollcallAlertStatuses = ["normal", "alerted", "resolved"] as const satisfies readonly RollcallAlertStatus[];

export class CreateRollcallDto implements CreateRollcallInput {
  @IsEnum(rollcallTypes)
  type!: RollcallType;

  @IsDateString()
  executedAt!: string;

  @IsString()
  @IsNotEmpty()
  vehicleNumber!: string;

  @IsString()
  @IsNotEmpty()
  conditionStatus!: string;
}

export class RollcallListQueryDto implements RollcallListQuery {
  @IsOptional()
  @IsEnum(rollcallTypes)
  type?: RollcallType;

  @IsOptional()
  @IsEnum(rollcallAlertStatuses)
  alertStatus?: RollcallAlertStatus;

  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @IsOptional()
  @IsDateString()
  dateTo?: string;
}
