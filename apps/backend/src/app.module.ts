import { Module } from "@nestjs/common";
import { AuthController } from "./modules/auth/auth.controller";
import { CompanyController } from "./modules/company/company.controller";
import { DashboardController } from "./modules/dashboard/dashboard.controller";
import { DocumentsController } from "./modules/documents/documents.controller";
import { MembersController } from "./modules/members/members.controller";
import { NotificationsController } from "./modules/notifications/notifications.controller";
import { PayrollsController } from "./modules/payrolls/payrolls.controller";
import { ReportsController } from "./modules/reports/reports.controller";
import { RollcallsController } from "./modules/rollcalls/rollcalls.controller";
import { ShiftsController } from "./modules/shifts/shifts.controller";
import { TasksController } from "./modules/tasks/tasks.controller";
import { VehiclesController } from "./modules/vehicles/vehicles.controller";

@Module({
  controllers: [
    AuthController,
    CompanyController,
    DashboardController,
    DocumentsController,
    TasksController,
    VehiclesController,
    MembersController,
    NotificationsController,
    PayrollsController,
    ReportsController,
    ShiftsController,
    RollcallsController,
  ],
})
export class AppModule {}
