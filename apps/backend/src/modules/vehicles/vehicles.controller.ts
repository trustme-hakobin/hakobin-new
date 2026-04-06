import { Body, Controller, ForbiddenException, Get, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { list, ok } from "../../common/api-response";
import type { AppRequest } from "../../common/http-request";
import { getRequestId, resolveRequesterForRequest } from "../../common/requester";
import { hakobinRepository } from "../../data/hakobin-repository";
import { CreateVehicleDto, UpdateVehicleDto, VehicleListQueryDto } from "./vehicle-query.dto";

@Controller("api/v1/vehicles")
export class VehiclesController {
  @Get()
  async findAll(@Req() req: AppRequest, @Query() query: VehicleListQueryDto) {
    const requester = await resolveRequesterForRequest(req);
    const data = await hakobinRepository.listVehicles(requester.tenantId, query);
    return list(data, getRequestId(req.headers));
  }

  @Get(":vehicleId")
  async findOne(@Req() req: AppRequest, @Param("vehicleId") vehicleId: string) {
    const requester = await resolveRequesterForRequest(req);
    const vehicles = await hakobinRepository.listVehicles(requester.tenantId, {});
    const vehicle = vehicles.find((item) => item.vehicleId === vehicleId) ?? null;
    return ok(vehicle, getRequestId(req.headers));
  }

  @Post()
  async create(@Req() req: AppRequest, @Body() body: CreateVehicleDto) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role === "driver") {
      throw new ForbiddenException("管理者のみ車両情報を登録できます");
    }

    const vehicle = await hakobinRepository.createVehicle(requester.tenantId, {
      plateNumber: body.plateNumber.trim(),
      carName: body.carName.trim(),
      status: body.status ?? "active",
      inspectionExpiry: body.inspectionExpiry,
      insuranceExpiry: body.insuranceExpiry,
    });
    return ok(vehicle, getRequestId(req.headers));
  }

  @Patch(":vehicleId")
  async update(
    @Req() req: AppRequest,
    @Param("vehicleId") vehicleId: string,
    @Body() body: UpdateVehicleDto,
  ) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role === "driver") {
      throw new ForbiddenException("管理者のみ車両情報を更新できます");
    }

    const vehicle = await hakobinRepository.updateVehicle(requester.tenantId, vehicleId, {
      plateNumber: body.plateNumber?.trim(),
      carName: body.carName?.trim(),
      status: body.status,
      inspectionExpiry: body.inspectionExpiry,
      insuranceExpiry: body.insuranceExpiry,
    });
    return ok(vehicle, getRequestId(req.headers));
  }
}
