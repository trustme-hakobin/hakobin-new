import { IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString } from "class-validator";
import type {
  CreateVehicleInput,
  UpdateVehicleInput,
  VehicleListQuery,
  VehicleStatus,
} from "../../../../../shared/api-contract";

const vehicleStatuses = ["active", "scheduled_for_retirement", "retired"] as const satisfies readonly VehicleStatus[];

export class CreateVehicleDto implements CreateVehicleInput {
  @IsString()
  @IsNotEmpty()
  plateNumber!: string;

  @IsString()
  @IsNotEmpty()
  carName!: string;

  @IsOptional()
  @IsEnum(vehicleStatuses)
  status?: VehicleStatus;

  @IsOptional()
  @IsDateString()
  inspectionExpiry?: string;

  @IsOptional()
  @IsDateString()
  insuranceExpiry?: string;
}

export class UpdateVehicleDto implements UpdateVehicleInput {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  plateNumber?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  carName?: string;

  @IsOptional()
  @IsEnum(vehicleStatuses)
  status?: VehicleStatus;

  @IsOptional()
  @IsDateString()
  inspectionExpiry?: string;

  @IsOptional()
  @IsDateString()
  insuranceExpiry?: string;
}

export class VehicleListQueryDto implements VehicleListQuery {
  @IsOptional()
  @IsEnum(vehicleStatuses)
  status?: VehicleStatus;
}
