import { BadRequestException } from "@nestjs/common";
import type { RequesterRole } from "../common/requester";
import { getSupabaseAdminClient, type SupabaseAdminClient } from "../integrations/supabase";
import type { Json, TableInsert, TableName, TableRow, TableUpdate } from "../integrations/database.types";
import {
  buildPayrollInvoiceNumber,
  calculateInvoiceTaxAmount,
  describeInvoiceRule,
  resolveInvoiceDueDate,
  resolveInvoiceIssueDate,
} from "../modules/documents/invoice-rules";
import type {
  AuthProfile,
  CompanyDocumentTextSettings,
  CompanyInvoiceSettings,
  CompanySettings,
  CreateConfirmedShiftInput,
  CreateDocumentInput,
  CreateMemberInput,
  CreateNotificationInput,
  CreatePayrollInput,
  CreateReportInput,
  CreateRollcallInput,
  CreateShiftRequestInput,
  CreateTaskInput,
  CreateVehicleInput,
  DashboardSummary,
  Document as DocumentSummary,
  DocumentDetailItem,
  DocumentListQuery,
  DocumentStatus,
  DocumentTargetRole,
  DocumentType,
  EmploymentStatus,
  FeatureFlags,
  Member as MemberSummary,
  MemberListQuery,
  Notification as NotificationSummary,
  NotificationCategory,
  NotificationListQuery,
  NotificationTargetRole,
  Payroll as PayrollSummary,
  PayrollListQuery,
  PayrollStatus,
  Report as ReportSummary,
  ReportListQuery,
  ReportStatus,
  Rollcall as RollcallSummary,
  RollcallAlertStatus,
  RollcallListQuery,
  RollcallType,
  ShiftBundle,
  ShiftItem as ConfirmedShiftSummary,
  ShiftListQuery,
  ShiftRequestItem as ShiftRequestSummary,
  ShiftRequestStatus,
  Task as TaskSummary,
  TaskListQuery,
  TaskPriority,
  TaskStatus,
  UpdateCompanySettingsInput,
  UpdateDocumentInput,
  UpdateMemberInput,
  UpdateNotificationInput,
  UpdatePayrollInput,
  UpdateVehicleInput,
  Vehicle as VehicleSummary,
  VehicleListQuery,
  VehicleStatus,
} from "../../../../shared/api-contract";
import {
  confirmedShifts,
  documents,
  members,
  notifications,
  payrolls,
  reports,
  rollcalls,
  shiftRequests,
  tasks,
  tenants,
  vehicles,
} from "./mock-db";

type TenantRow = TableRow<"tenants">;
type DocumentRow = TableRow<"documents">;
type MemberRow = TableRow<"members">;
type NotificationRow = TableRow<"notifications">;
type PayrollRow = TableRow<"payrolls">;
type VehicleRow = TableRow<"vehicles">;
type TaskRow = TableRow<"tasks">;
type ShiftRequestRow = TableRow<"shift_requests">;
type ConfirmedShiftRow = TableRow<"confirmed_shifts">;
type RollcallRow = TableRow<"rollcall_records">;
type ReportRow = TableRow<"reports">;

type MemoryTenant = (typeof tenants)[number];
type MemoryDocument = (typeof documents)[number];
type MemoryMember = (typeof members)[number];
type MemoryNotification = (typeof notifications)[number];
type MemoryPayroll = (typeof payrolls)[number];
type MemoryVehicle = (typeof vehicles)[number];
type MemoryTask = (typeof tasks)[number];
type MemoryShiftRequest = (typeof shiftRequests)[number];
type MemoryConfirmedShift = (typeof confirmedShifts)[number];
type MemoryRollcall = (typeof rollcalls)[number];
type MemoryReport = (typeof reports)[number];

type RequesterLike = {
  role: RequesterRole;
  tenantId: string;
  memberId: string | null;
  name?: string;
};

type ResultLike<T> = {
  data: T | null;
  error: { message: string } | null;
  count?: number | null;
};

function unwrapMany<T>(result: ResultLike<T[]>): T[] {
  if (result.error) {
    throw new BadRequestException(result.error.message);
  }
  return result.data ?? [];
}

function unwrapSingle<T>(result: ResultLike<T>): T | null {
  if (result.error) {
    throw new BadRequestException(result.error.message);
  }
  return result.data;
}

function unwrapCount(result: ResultLike<null>): number {
  if (result.error) {
    throw new BadRequestException(result.error.message);
  }
  return result.count ?? 0;
}

function toStringArray(value: Json | string[] | null | undefined): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const result: string[] = [];
  for (const item of value) {
    if (typeof item === "string") {
      result.push(item);
    }
  }
  return result;
}

function toDocumentDetailItems(value: Json | Array<{ label: string; value: string }> | null | undefined): DocumentDetailItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const result: DocumentDetailItem[] = [];
  for (const item of value) {
    if (typeof item === "object" && item !== null && "label" in item && "value" in item) {
      const label = item.label;
      const valueText = item.value;
      if (typeof label === "string" && typeof valueText === "string") {
        result.push({ label, value: valueText });
      }
    }
  }
  return result;
}

function isSupabaseEnabled(client: SupabaseAdminClient | null): client is SupabaseAdminClient {
  return client !== null;
}

function matchesDateRange(value: string | null | undefined, dateFrom?: string, dateTo?: string) {
  if (!dateFrom && !dateTo) {
    return true;
  }
  if (!value) {
    return false;
  }

  const comparable = value.slice(0, 10);
  if (dateFrom && comparable < dateFrom) {
    return false;
  }
  if (dateTo && comparable > dateTo) {
    return false;
  }
  return true;
}

function memoryTenantToRow(tenant: MemoryTenant): TenantRow {
  return {
    tenant_id: tenant.tenantId,
    tenant_name: tenant.tenantName,
    company_name: tenant.companyName,
    status: "active",
    plan_code: "standard",
    billing_status: "active",
    feature_flags: (tenant.featureFlags ?? {}) as Json,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  };
}

function memoryDocumentToRow(document: MemoryDocument): DocumentRow {
  return {
    document_id: document.documentId,
    tenant_id: document.tenantId,
    title: document.title,
    document_type: document.documentType,
    target_role: document.targetRole,
    member_id: document.memberId,
    document_date: document.documentDate,
    file_name: document.fileName,
    download_url: document.downloadUrl,
    storage_path: document.storagePath,
    detail_items: document.detailItems,
    status: document.status,
    note: document.note,
    issued_at: document.issuedAt,
    acknowledged_at: document.acknowledgedAt,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  };
}

function memoryMemberToRow(member: MemoryMember): MemberRow {
  return {
    member_id: member.memberId,
    tenant_id: member.tenantId,
    account_id: null,
    name: member.name,
    office_names: member.officeNames,
    position: member.position,
    contract_employment_type: member.contractEmploymentType,
    contract_category: member.contractCategory,
    contract_compensation_type: member.contractCompensationType,
    phone: null,
    license_number: null,
    license_expiry: member.licenseExpiry,
    license_images: [],
    invoice_number: null,
    employment_status: member.employmentStatus,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  };
}

function memoryNotificationToRow(notification: MemoryNotification): NotificationRow {
  return {
    notification_id: notification.notificationId,
    tenant_id: notification.tenantId,
    target_role: notification.targetRole,
    member_id: notification.memberId,
    category: notification.category,
    title: notification.title,
    body: notification.body,
    link_tab: notification.linkTab,
    read_at: notification.readAt,
    created_at: notification.createdAt,
    updated_at: notification.createdAt,
  };
}

function memoryVehicleToRow(vehicle: MemoryVehicle): VehicleRow {
  return {
    vehicle_id: vehicle.vehicleId,
    tenant_id: vehicle.tenantId,
    car_name: vehicle.carName,
    plate_number: vehicle.plateNumber,
    inspection_expiry: vehicle.inspectionExpiry,
    insurance_expiry: vehicle.insuranceExpiry,
    status: vehicle.status,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  };
}

function memoryTaskToRow(task: MemoryTask): TaskRow {
  return {
    task_id: task.taskId,
    tenant_id: task.tenantId,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    due_date: task.dueDate,
    assignee_member_ids: task.assigneeMemberIds,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  };
}

function memoryShiftRequestToRow(request: MemoryShiftRequest): ShiftRequestRow {
  return {
    request_id: request.requestId,
    tenant_id: request.tenantId,
    member_id: request.memberId,
    date: request.date,
    shift_type: request.shiftType,
    status: request.status,
    memo: request.memo,
    requested_at: new Date(0).toISOString(),
    reviewed_at: null,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  };
}

function memoryConfirmedShiftToRow(shift: MemoryConfirmedShift): ConfirmedShiftRow {
  return {
    confirmed_shift_id: shift.confirmedShiftId,
    tenant_id: shift.tenantId,
    member_id: shift.memberId,
    date: shift.date,
    shift_type: shift.shiftType,
    course_name: shift.courseName,
    memo: shift.memo,
    confirmed_at: new Date(0).toISOString(),
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  };
}

function memoryRollcallToRow(rollcall: MemoryRollcall): RollcallRow {
  return {
    rollcall_id: rollcall.rollcallId,
    tenant_id: rollcall.tenantId,
    member_id: rollcall.memberId,
    type: rollcall.type,
    executed_at: rollcall.executedAt,
    vehicle_number: rollcall.vehicleNumber,
    condition_status: rollcall.conditionStatus,
    alert_status: rollcall.alertStatus,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  };
}

function memoryReportToRow(report: MemoryReport): ReportRow {
  return {
    report_id: report.reportId,
    tenant_id: report.tenantId,
    member_id: report.memberId,
    type: report.type,
    title: report.title,
    occurred_at: report.occurredAt,
    status: report.status,
    seen_at: report.seenAt,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  };
}

function memoryPayrollToRow(payroll: MemoryPayroll): PayrollRow {
  return {
    payroll_id: payroll.payrollId,
    tenant_id: payroll.tenantId,
    member_id: payroll.memberId,
    payroll_month: payroll.payrollMonth,
    base_amount: payroll.baseAmount,
    allowance_amount: payroll.allowanceAmount,
    deduction_amount: payroll.deductionAmount,
    net_amount: payroll.netAmount,
    status: payroll.status,
    note: payroll.note,
    sent_at: payroll.sentAt,
    confirmed_at: payroll.confirmedAt,
    paid_at: payroll.paidAt,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
  };
}

function mapMember(row: MemberRow): MemberSummary {
  return {
    memberId: row.member_id,
    name: row.name,
    officeNames: toStringArray(row.office_names),
    position: row.position ?? "",
    contractEmploymentType: row.contract_employment_type ?? "",
    contractCategory: row.contract_category ?? "",
    contractCompensationType: row.contract_compensation_type ?? "",
    licenseExpiry: row.license_expiry ?? "",
    employmentStatus: row.employment_status as EmploymentStatus,
  };
}

function mapDocument(row: DocumentRow, memberName: string | null): DocumentSummary {
  return {
    documentId: row.document_id,
    title: row.title,
    documentType: row.document_type as DocumentType,
    targetRole: row.target_role as DocumentTargetRole,
    memberId: row.member_id,
    memberName,
    documentDate: row.document_date,
    fileName: row.file_name,
    downloadUrl: row.download_url,
    status: row.status as DocumentStatus,
    note: row.note ?? "",
    detailItems: toDocumentDetailItems(row.detail_items),
    issuedAt: row.issued_at,
    acknowledgedAt: row.acknowledged_at,
  };
}

function mapNotification(row: NotificationRow): NotificationSummary {
  return {
    notificationId: row.notification_id,
    title: row.title,
    body: row.body,
    category: row.category as NotificationCategory,
    targetRole: row.target_role as NotificationTargetRole,
    memberId: row.member_id,
    linkTab: row.link_tab,
    createdAt: row.created_at,
    readAt: row.read_at,
  };
}

function mapVehicle(row: VehicleRow): VehicleSummary {
  return {
    vehicleId: row.vehicle_id,
    plateNumber: row.plate_number,
    carName: row.car_name,
    status: row.status as VehicleStatus,
    inspectionExpiry: row.inspection_expiry ?? "",
    insuranceExpiry: row.insurance_expiry ?? "",
  };
}

function mapTask(row: TaskRow, namesMap: Record<string, string>): TaskSummary {
  const assigneeIds = toStringArray(row.assignee_member_ids);
  return {
    taskId: row.task_id,
    title: row.title,
    description: row.description ?? "",
    status: row.status as TaskStatus,
    priority: row.priority as TaskPriority,
    dueDate: row.due_date ?? "",
    assigneeNames: assigneeIds.map((memberId) => namesMap[memberId] ?? "未設定"),
  };
}

function mapShiftRequest(row: ShiftRequestRow, memberName: string): ShiftRequestSummary {
  return {
    requestId: row.request_id,
    memberName,
    date: row.date,
    shiftType: row.shift_type,
    status: row.status as ShiftRequestStatus,
    memo: row.memo ?? "",
  };
}

function mapConfirmedShift(row: ConfirmedShiftRow, memberName: string): ConfirmedShiftSummary {
  return {
    confirmedShiftId: row.confirmed_shift_id,
    memberName,
    date: row.date,
    shiftType: row.shift_type,
    courseName: row.course_name ?? "-",
    memo: row.memo ?? "",
  };
}

function mapRollcall(row: RollcallRow, memberName: string): RollcallSummary {
  return {
    rollcallId: row.rollcall_id,
    memberName,
    type: row.type as RollcallType,
    executedAt: row.executed_at,
    alertStatus: row.alert_status as RollcallAlertStatus,
    conditionStatus: row.condition_status ?? "",
    vehicleNumber: row.vehicle_number ?? "",
  };
}

function mapReport(row: ReportRow, memberName: string): ReportSummary {
  return {
    reportId: row.report_id,
    memberName,
    type: row.type,
    title: row.title,
    occurredAt: row.occurred_at,
    status: row.status as ReportStatus,
    seenAt: row.seen_at,
  };
}

function mapPayroll(row: PayrollRow, memberName: string): PayrollSummary {
  return {
    payrollId: row.payroll_id,
    memberId: row.member_id,
    memberName,
    payrollMonth: row.payroll_month,
    baseAmount: row.base_amount,
    allowanceAmount: row.allowance_amount,
    deductionAmount: row.deduction_amount,
    netAmount: row.net_amount,
    status: row.status as PayrollStatus,
    note: row.note ?? "",
    sentAt: row.sent_at,
    confirmedAt: row.confirmed_at,
    paidAt: row.paid_at,
  };
}

function memoryMemberName(memberId: string): string {
  return members.find((member) => member.memberId === memberId)?.name ?? "未設定";
}

function isJsonRecord(value: Json | null | undefined): value is Record<string, Json> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCompanyInvoiceSettings(value: Json | null | undefined): value is Record<string, Json> {
  return isJsonRecord(value);
}

function readCompanyInvoiceSettings(value: Json | null | undefined): Partial<CompanyInvoiceSettings> {
  if (!isCompanyInvoiceSettings(value)) {
    return {};
  }

  return Object.fromEntries(
    [
      ["numberPrefix", typeof value.numberPrefix === "string" ? value.numberPrefix : undefined],
      ["taxRatePercent", typeof value.taxRatePercent === "number" ? value.taxRatePercent : undefined],
      ["dueDay", typeof value.dueDay === "string" ? value.dueDay : undefined],
      ["dueMonthOffset", typeof value.dueMonthOffset === "number" ? value.dueMonthOffset : undefined],
    ].filter((entry): entry is [string, string | number] => entry[1] !== undefined),
  ) as Partial<CompanyInvoiceSettings>;
}

function readCompanyDocumentTextSettings(value: Json | null | undefined): Partial<CompanyDocumentTextSettings> {
  if (!isJsonRecord(value)) {
    return {};
  }

  return Object.fromEntries(
    [
      ["headerNote", typeof value.headerNote === "string" ? value.headerNote : undefined],
      ["contractIntro", typeof value.contractIntro === "string" ? value.contractIntro : undefined],
      ["contractClosingNote", typeof value.contractClosingNote === "string" ? value.contractClosingNote : undefined],
      ["contractTitleTemplate", typeof value.contractTitleTemplate === "string" ? value.contractTitleTemplate : undefined],
      ["contractPeriodMonths", typeof value.contractPeriodMonths === "number" ? value.contractPeriodMonths : undefined],
      ["contractOfficeOptions", toStringArray(value.contractOfficeOptions)],
      ["contractEmploymentOptions", toStringArray(value.contractEmploymentOptions)],
      ["contractCompensationOptions", toStringArray(value.contractCompensationOptions)],
      ["contractDefaultBody", typeof value.contractDefaultBody === "string" ? value.contractDefaultBody : undefined],
      ["invoiceIntro", typeof value.invoiceIntro === "string" ? value.invoiceIntro : undefined],
      ["invoiceClosingNote", typeof value.invoiceClosingNote === "string" ? value.invoiceClosingNote : undefined],
      ["payrollIntro", typeof value.payrollIntro === "string" ? value.payrollIntro : undefined],
      ["payrollClosingNote", typeof value.payrollClosingNote === "string" ? value.payrollClosingNote : undefined],
      ["noticeIntro", typeof value.noticeIntro === "string" ? value.noticeIntro : undefined],
      ["noticeClosingNote", typeof value.noticeClosingNote === "string" ? value.noticeClosingNote : undefined],
      ["noticeDefaultBody", typeof value.noticeDefaultBody === "string" ? value.noticeDefaultBody : undefined],
      ["reportIntro", typeof value.reportIntro === "string" ? value.reportIntro : undefined],
      ["reportClosingNote", typeof value.reportClosingNote === "string" ? value.reportClosingNote : undefined],
      ["reportDefaultBody", typeof value.reportDefaultBody === "string" ? value.reportDefaultBody : undefined],
      ["rollcallIntro", typeof value.rollcallIntro === "string" ? value.rollcallIntro : undefined],
      ["rollcallClosingNote", typeof value.rollcallClosingNote === "string" ? value.rollcallClosingNote : undefined],
      ["rollcallDefaultBody", typeof value.rollcallDefaultBody === "string" ? value.rollcallDefaultBody : undefined],
      ["otherIntro", typeof value.otherIntro === "string" ? value.otherIntro : undefined],
      ["otherClosingNote", typeof value.otherClosingNote === "string" ? value.otherClosingNote : undefined],
      ["otherDefaultBody", typeof value.otherDefaultBody === "string" ? value.otherDefaultBody : undefined],
      ["issuerSignatureNote", typeof value.issuerSignatureNote === "string" ? value.issuerSignatureNote : undefined],
      ["recipientSignatureNote", typeof value.recipientSignatureNote === "string" ? value.recipientSignatureNote : undefined],
    ].filter((entry) => entry[1] !== undefined),
  ) as Partial<CompanyDocumentTextSettings>;
}

function defaultCompanyDocumentTexts(): CompanyDocumentTextSettings {
  return {
    headerNote: "社内配布および保管用の帳票です。内容を確認のうえ、必要な対応を進めてください。",
    contractIntro: "{{recipientName}} 様との契約条件を確認するための文書です。期間、条件、備考を確認してください。",
    contractClosingNote: "契約内容を確認のうえ、署名対応をお願いします。差し戻しがある場合は管理者へ連絡してください。",
    contractTitleTemplate: "{{recipientName}} 契約更新書",
    contractPeriodMonths: 12,
    contractOfficeOptions: ["豊川営業所", "豊橋本社"],
    contractEmploymentOptions: ["業務委託", "契約社員", "正社員"],
    contractCompensationOptions: ["月額固定", "日額固定", "出来高制"],
    contractDefaultBody: [
      "契約期間: {{contractStartDate}} から {{contractEndDate}}",
      "対象者: {{recipientName}}",
      "所属: {{defaultOfficeName}}",
      "雇用形態: {{defaultEmploymentType}}",
      "契約種別: {{memberContractCategory}}",
      "報酬条件: {{defaultCompensationType}}",
      "支払日: 毎月末締め翌月末払い",
    ].join("\n"),
    invoiceIntro: "{{recipientName}} 様向けの請求内容です。請求情報と内訳を確認してください。",
    invoiceClosingNote: "請求情報と支払期限を確認してください。入金確認後に書類を保管します。",
    payrollIntro: "{{recipientName}} 様の給与明細です。支給項目、控除項目、差引支給額を確認してください。",
    payrollClosingNote: "支給内容に差異がある場合は管理者へ連絡してください。確認後は受領欄で対応状況を管理します。",
    noticeIntro: "{{recipientName}} 様への通知文書です。日付、対象内容、運行情報を確認してください。",
    noticeClosingNote: "通知内容を確認し、必要な運行準備または社内共有を行ってください。",
    noticeDefaultBody: "通知内容に未記入箇所がある場合は、管理者へ確認のうえ対応してください。",
    reportIntro: "{{recipientName}} 様の報告控えです。発生内容と提出情報を確認してください。",
    reportClosingNote: "報告内容に追記が必要な場合は管理者へ連絡し、必要に応じて再提出してください。",
    reportDefaultBody: "報告控えの詳細が未記入の場合は、原本報告データを参照して確認してください。",
    rollcallIntro: "{{recipientName}} 様の点呼記録票です。実施状況と体調申告を確認してください。",
    rollcallClosingNote: "点呼内容に異常がある場合は、運行管理者へ速やかに報告してください。",
    rollcallDefaultBody: "点呼記録の補足が未記入の場合は、点呼原票または管理者指示を確認してください。",
    otherIntro: "{{recipientName}} 様向けの記録文書です。内容を確認してください。",
    otherClosingNote: "記録内容を確認し、必要に応じて関係者へ共有してください。",
    otherDefaultBody: "詳細未記入の項目は、元データまたは管理者の案内を参照してください。",
    issuerSignatureNote: "会社側確認欄",
    recipientSignatureNote: "受領者確認欄",
  };
}

function trimDocumentTextSettings(
  value: Partial<CompanyDocumentTextSettings> | undefined,
): Partial<CompanyDocumentTextSettings> {
  if (!value) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, itemValue]) => [key, typeof itemValue === "string" ? itemValue.trim() : itemValue]),
  ) as Partial<CompanyDocumentTextSettings>;
}

type TenantFeatureFlagState = {
  companyTab: boolean;
  companySettings?: {
    companyName?: string;
    invoiceRules?: Partial<CompanyInvoiceSettings>;
    documentTexts?: Partial<CompanyDocumentTextSettings>;
  };
};

function readTenantFeatureFlags(value: Json | null | undefined): TenantFeatureFlagState {
  if (!isJsonRecord(value)) {
    return { companyTab: true };
  }

  const companySettings = isJsonRecord(value.companySettings)
    ? {
        companyName: typeof value.companySettings.companyName === "string" ? value.companySettings.companyName : undefined,
        invoiceRules: readCompanyInvoiceSettings(value.companySettings.invoiceRules),
        documentTexts: readCompanyDocumentTextSettings(value.companySettings.documentTexts),
      }
    : undefined;

  return {
    companyTab: typeof value.companyTab === "boolean" ? value.companyTab : true,
    ...(companySettings ? { companySettings } : {}),
  };
}

function buildTenantFeatureFlagsJson(
  currentFeatureFlags: Json | null | undefined,
  companySettings: CompanySettings,
  companyTab = true,
): Json {
  const base = isJsonRecord(currentFeatureFlags) ? currentFeatureFlags : {};
  return {
    ...base,
    companyTab,
    companySettings: {
      companyName: companySettings.companyName,
      invoiceRules: {
        numberPrefix: companySettings.invoiceRules.numberPrefix,
        taxRatePercent: companySettings.invoiceRules.taxRatePercent,
        dueDay: companySettings.invoiceRules.dueDay,
        dueMonthOffset: companySettings.invoiceRules.dueMonthOffset,
      },
      documentTexts: {
        headerNote: companySettings.documentTexts.headerNote,
        contractIntro: companySettings.documentTexts.contractIntro,
        contractClosingNote: companySettings.documentTexts.contractClosingNote,
        contractTitleTemplate: companySettings.documentTexts.contractTitleTemplate,
        contractPeriodMonths: companySettings.documentTexts.contractPeriodMonths,
        contractOfficeOptions: companySettings.documentTexts.contractOfficeOptions,
        contractEmploymentOptions: companySettings.documentTexts.contractEmploymentOptions,
        contractCompensationOptions: companySettings.documentTexts.contractCompensationOptions,
        contractDefaultBody: companySettings.documentTexts.contractDefaultBody,
        invoiceIntro: companySettings.documentTexts.invoiceIntro,
        invoiceClosingNote: companySettings.documentTexts.invoiceClosingNote,
        payrollIntro: companySettings.documentTexts.payrollIntro,
        payrollClosingNote: companySettings.documentTexts.payrollClosingNote,
        noticeIntro: companySettings.documentTexts.noticeIntro,
        noticeClosingNote: companySettings.documentTexts.noticeClosingNote,
        noticeDefaultBody: companySettings.documentTexts.noticeDefaultBody,
        reportIntro: companySettings.documentTexts.reportIntro,
        reportClosingNote: companySettings.documentTexts.reportClosingNote,
        reportDefaultBody: companySettings.documentTexts.reportDefaultBody,
        rollcallIntro: companySettings.documentTexts.rollcallIntro,
        rollcallClosingNote: companySettings.documentTexts.rollcallClosingNote,
        rollcallDefaultBody: companySettings.documentTexts.rollcallDefaultBody,
        otherIntro: companySettings.documentTexts.otherIntro,
        otherClosingNote: companySettings.documentTexts.otherClosingNote,
        otherDefaultBody: companySettings.documentTexts.otherDefaultBody,
        issuerSignatureNote: companySettings.documentTexts.issuerSignatureNote,
        recipientSignatureNote: companySettings.documentTexts.recipientSignatureNote,
      },
    },
  };
}

async function getTenantRow(tenantId: string): Promise<TenantRow | null> {
  const client = getSupabaseAdminClient();
  if (!isSupabaseEnabled(client)) {
    const tenant = tenants.find((item) => item.tenantId === tenantId);
    return tenant ? memoryTenantToRow(tenant) : null;
  }

  const result = await client
    .from("tenants")
    .select("tenant_id,tenant_name,company_name,status,plan_code,billing_status,feature_flags,created_at,updated_at")
    .eq("tenant_id", tenantId)
    .maybeSingle();
  return unwrapSingle(result);
}

async function getMemberNameMap(client: SupabaseAdminClient | null, memberIds: string[]): Promise<Record<string, string>> {
  const uniqueIds = Array.from(new Set(memberIds.filter(Boolean)));
  if (uniqueIds.length === 0) {
    return {};
  }

  if (!isSupabaseEnabled(client)) {
    return Object.fromEntries(uniqueIds.map((memberId) => [memberId, memoryMemberName(memberId)]));
  }

  const result = await client.from("members").select("member_id,name").in("member_id", uniqueIds);
  const rows = unwrapMany(result);
  return Object.fromEntries(rows.map((row) => [row.member_id, row.name]));
}

async function getMemberInvoiceNumber(tenantId: string, memberId: string): Promise<string | null> {
  const client = getSupabaseAdminClient();
  if (!isSupabaseEnabled(client)) {
    const member = members.find((item) => item.memberId === memberId && item.tenantId === tenantId);
    return member ? null : null;
  }

  const result = await client
    .from("members")
    .select("invoice_number")
    .eq("tenant_id", tenantId)
    .eq("member_id", memberId)
    .maybeSingle();
  const row = unwrapSingle(result);
  return row?.invoice_number ?? null;
}

function isNotificationVisible(requester: RequesterLike, notification: MemoryNotification) {
  if (notification.tenantId !== requester.tenantId) {
    return false;
  }

  if (requester.role === "driver") {
    return (
      notification.targetRole === "driver" &&
      (notification.memberId === null || notification.memberId === requester.memberId)
    );
  }

  return notification.targetRole === "admin";
}

function isDocumentVisible(requester: RequesterLike, document: MemoryDocument) {
  if (document.tenantId !== requester.tenantId) {
    return false;
  }

  if (requester.role === "driver") {
    return (
      document.targetRole === "driver" &&
      (document.memberId === null || document.memberId === requester.memberId)
    );
  }

  return true;
}

function payrollTimestampsForStatus(status: PayrollStatus, current?: { sentAt: string | null; confirmedAt: string | null; paidAt: string | null }) {
  const now = new Date().toISOString();
  return {
    sentAt: status === "sent" || status === "confirmed" || status === "paid" ? current?.sentAt ?? now : null,
    confirmedAt: status === "confirmed" || status === "paid" ? current?.confirmedAt ?? now : null,
    paidAt: status === "paid" ? current?.paidAt ?? now : null,
  };
}

function documentTimestampsForStatus(
  status: DocumentStatus,
  current?: { issuedAt: string | null; acknowledgedAt: string | null },
) {
  const now = new Date().toISOString();
  return {
    issuedAt: status === "issued" || status === "acknowledged" || status === "archived" ? current?.issuedAt ?? now : null,
    acknowledgedAt: status === "acknowledged" || status === "archived" ? current?.acknowledgedAt ?? now : null,
  };
}

function calcNetAmount(baseAmount: number, allowanceAmount: number, deductionAmount: number) {
  return baseAmount + allowanceAmount - deductionAmount;
}

async function countByTenant(
  client: SupabaseAdminClient,
  table: TableName,
  tenantId: string,
  filter: (query: any) => any = (query) => query,
): Promise<number> {
  const query = filter(client.from(table).select("*", { count: "exact", head: true }).eq("tenant_id", tenantId));
  const result = await query;
  return unwrapCount(result as ResultLike<null>);
}

export const hakobinRepository = {
  async findAccountByFirebaseUid(firebaseUid: string): Promise<AuthProfile | null> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      return null;
    }

    const accountResult = await client
      .from("accounts")
      .select("account_id,tenant_id,firebase_uid,name,email,phone,role,status,last_login_at,created_at,updated_at")
      .eq("firebase_uid", firebaseUid)
      .eq("status", "active")
      .maybeSingle();
    const account = unwrapSingle(accountResult);
    if (!account) {
      return null;
    }

    const tenant = await getTenantRow(account.tenant_id);
    const memberResult = await client.from("members").select("member_id").eq("account_id", account.account_id).maybeSingle();
    const member = unwrapSingle(memberResult);

    return {
      accountId: account.account_id,
      tenantId: account.tenant_id,
      role: account.role as RequesterRole,
      roles: [account.role as RequesterRole],
      memberId: member?.member_id ?? null,
      name: account.name,
      companyName: tenant?.company_name ?? "未設定テナント",
      featureFlags: {
        companyTab: true,
      },
    };
  },

  async getTenantCompanyName(tenantId: string): Promise<string> {
    const tenant = await getTenantRow(tenantId);
    return tenant?.company_name ?? "未設定テナント";
  },

  async getTenantFeatureFlags(tenantId: string): Promise<FeatureFlags> {
    const tenant = await getTenantRow(tenantId);
    const flags = readTenantFeatureFlags(tenant?.feature_flags);
    return {
      companyTab: flags.companyTab,
    };
  },

  async getCompanySettings(tenantId: string): Promise<CompanySettings> {
    const tenant = await getTenantRow(tenantId);
    const defaultInvoiceRules = describeInvoiceRule();
    const defaultDocumentTexts = defaultCompanyDocumentTexts();
    const flags = readTenantFeatureFlags(tenant?.feature_flags);
    return {
      companyName: tenant?.company_name ?? "未設定テナント",
      invoiceRules: describeInvoiceRule({
        ...defaultInvoiceRules,
        ...(flags.companySettings?.invoiceRules ?? {}),
      }),
      documentTexts: {
        ...defaultDocumentTexts,
        ...(flags.companySettings?.documentTexts ?? {}),
      },
    };
  },

  async updateCompanySettings(requester: RequesterLike, input: UpdateCompanySettingsInput): Promise<CompanySettings> {
    const current = await this.getCompanySettings(requester.tenantId);
    const next: CompanySettings = {
      companyName: input.companyName?.trim() || current.companyName,
      invoiceRules: describeInvoiceRule({
        ...current.invoiceRules,
        ...(input.invoiceRules ?? {}),
      }),
      documentTexts: {
        ...current.documentTexts,
        ...trimDocumentTextSettings(input.documentTexts),
      },
    };

    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const tenant = tenants.find((item) => item.tenantId === requester.tenantId);
      if (!tenant) {
        throw new BadRequestException("テナントが見つかりません");
      }

      tenant.companyName = next.companyName;
      tenant.featureFlags = {
        ...(tenant.featureFlags ?? {}),
        companyTab: true,
        companySettings: next,
      };
      return this.getCompanySettings(requester.tenantId);
    }

    const currentTenant = await getTenantRow(requester.tenantId);
    if (!currentTenant) {
      throw new BadRequestException("テナントが見つかりません");
    }

    const payload: TableUpdate<"tenants"> = {
      company_name: next.companyName,
      feature_flags: buildTenantFeatureFlagsJson(currentTenant.feature_flags, next, true),
    };

    const result = await client
      .from("tenants")
      .update(payload)
      .eq("tenant_id", requester.tenantId)
      .select("tenant_id,tenant_name,company_name,status,plan_code,billing_status,feature_flags,created_at,updated_at")
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("会社設定の更新に失敗しました");
    }

    return this.getCompanySettings(row.tenant_id);
  },

  async getDashboardSummary(tenantId: string): Promise<DashboardSummary> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      return {
        overdueTasks: tasks.filter((task) => task.tenantId === tenantId && task.status !== "done").length,
        pendingShiftRequests: shiftRequests.filter((request) => request.tenantId === tenantId && request.status === "requested")
          .length,
        unreadReports: reports.filter((report) => report.tenantId === tenantId && report.seenAt === null).length,
        unreadNotifications: notifications.filter(
          (notification) => notification.tenantId === tenantId && notification.targetRole === "admin" && notification.readAt === null,
        ).length,
        pendingPayrolls: payrolls.filter((payroll) => payroll.tenantId === tenantId && payroll.status !== "paid").length,
        pendingDocuments: documents.filter(
          (document) => document.tenantId === tenantId && (document.status === "draft" || document.status === "issued"),
        ).length,
        expiringVehicles: vehicles.filter((vehicle) => vehicle.tenantId === tenantId && vehicle.status !== "retired").length,
        activeDrivers: members.filter((member) => member.tenantId === tenantId && member.employmentStatus === "active").length,
      };
    }

    const [overdueTasks, pendingShiftRequests, unreadReports, unreadNotifications, pendingPayrolls, pendingDocuments, expiringVehicles, activeDrivers] = await Promise.all([
      countByTenant(client, "tasks", tenantId, (query) => query.neq("status", "done")),
      countByTenant(client, "shift_requests", tenantId, (query) => query.eq("status", "requested")),
      countByTenant(client, "reports", tenantId, (query) => query.is("seen_at", null)),
      countByTenant(client, "notifications", tenantId, (query) => query.eq("target_role", "admin").is("read_at", null)),
      countByTenant(client, "payrolls", tenantId, (query) => query.neq("status", "paid")),
      countByTenant(client, "documents", tenantId, (query) => query.in("status", ["draft", "issued"])),
      countByTenant(client, "vehicles", tenantId, (query) => query.neq("status", "retired")),
      countByTenant(client, "members", tenantId, (query) => query.eq("employment_status", "active")),
    ]);

    return {
      overdueTasks,
      pendingShiftRequests,
      unreadReports,
      unreadNotifications,
      pendingPayrolls,
      pendingDocuments,
      expiringVehicles,
      activeDrivers,
    };
  },

  async listNotifications(requester: RequesterLike, filters: NotificationListQuery = {}): Promise<NotificationSummary[]> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      return notifications
        .filter((notification) => isNotificationVisible(requester, notification))
        .filter((notification) => (filters.category ? notification.category === filters.category : true))
        .filter((notification) => (filters.unreadOnly ? notification.readAt === null : true))
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
        .map((notification) => mapNotification(memoryNotificationToRow(notification)));
    }

    let query = client
      .from("notifications")
      .select("notification_id,tenant_id,target_role,member_id,category,title,body,link_tab,read_at,created_at,updated_at")
      .eq("tenant_id", requester.tenantId)
      .order("created_at", { ascending: false });

    if (requester.role === "driver") {
      query = query.eq("target_role", "driver");
      if (requester.memberId) {
        query = query.or(`member_id.is.null,member_id.eq.${requester.memberId}`);
      } else {
        query = query.is("member_id", null);
      }
    } else {
      query = query.eq("target_role", "admin");
    }
    if (filters.category) {
      query = query.eq("category", filters.category);
    }
    if (filters.unreadOnly) {
      query = query.is("read_at", null);
    }

    return unwrapMany(await query).map(mapNotification);
  },

  async createNotification(tenantId: string, input: CreateNotificationInput): Promise<NotificationSummary> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const notification: MemoryNotification = {
        notificationId: `ntf_${String(notifications.length + 1).padStart(3, "0")}`,
        tenantId,
        targetRole: input.targetRole,
        memberId: input.memberId ?? null,
        category: input.category ?? "system",
        title: input.title,
        body: input.body,
        linkTab: input.linkTab ?? null,
        createdAt: new Date().toISOString(),
        readAt: null,
      };
      notifications.unshift(notification);
      return mapNotification(memoryNotificationToRow(notification));
    }

    const payload: TableInsert<"notifications"> = {
      tenant_id: tenantId,
      target_role: input.targetRole,
      member_id: input.memberId ?? null,
      category: input.category ?? "system",
      title: input.title,
      body: input.body,
      link_tab: input.linkTab ?? null,
      read_at: null,
    };

    const result = await client
      .from("notifications")
      .insert(payload)
      .select("notification_id,tenant_id,target_role,member_id,category,title,body,link_tab,read_at,created_at,updated_at")
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("通知作成に失敗しました");
    }

    return mapNotification(row);
  },

  async updateNotification(
    requester: RequesterLike,
    notificationId: string,
    input: UpdateNotificationInput,
  ): Promise<NotificationSummary> {
    const visibleNotifications = await this.listNotifications(requester, {});
    const visible = visibleNotifications.find((notification) => notification.notificationId === notificationId);
    if (!visible) {
      throw new BadRequestException("通知が見つかりません");
    }

    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const notification = notifications.find((item) => item.notificationId === notificationId);
      if (!notification) {
        throw new BadRequestException("通知が見つかりません");
      }
      if (input.readAt !== undefined) {
        notification.readAt = input.readAt;
      }
      return mapNotification(memoryNotificationToRow(notification));
    }

    const payload: TableUpdate<"notifications"> = {};
    if (input.readAt !== undefined) {
      payload.read_at = input.readAt;
    }

    const result = await client
      .from("notifications")
      .update(payload)
      .eq("tenant_id", requester.tenantId)
      .eq("notification_id", notificationId)
      .select("notification_id,tenant_id,target_role,member_id,category,title,body,link_tab,read_at,created_at,updated_at")
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("通知が見つかりません");
    }

    return mapNotification(row);
  },

  async listPayrolls(requester: RequesterLike, filters: PayrollListQuery = {}): Promise<PayrollSummary[]> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      return payrolls
        .filter((payroll) => payroll.tenantId === requester.tenantId)
        .filter((payroll) => requester.role !== "driver" || payroll.memberId === requester.memberId)
        .filter((payroll) => (filters.memberId ? payroll.memberId === filters.memberId : true))
        .filter((payroll) => (filters.payrollMonth ? payroll.payrollMonth === filters.payrollMonth : true))
        .filter((payroll) => (filters.status ? payroll.status === filters.status : true))
        .sort((left, right) => right.payrollMonth.localeCompare(left.payrollMonth))
        .map((payroll) => mapPayroll(memoryPayrollToRow(payroll), memoryMemberName(payroll.memberId)));
    }

    let query = client
      .from("payrolls")
      .select(
        "payroll_id,tenant_id,member_id,payroll_month,base_amount,allowance_amount,deduction_amount,net_amount,status,note,sent_at,confirmed_at,paid_at,created_at,updated_at",
      )
      .eq("tenant_id", requester.tenantId)
      .order("payroll_month", { ascending: false })
      .order("created_at", { ascending: false });

    if (requester.role === "driver" && requester.memberId) {
      query = query.eq("member_id", requester.memberId);
    }
    if (filters.memberId) {
      query = query.eq("member_id", filters.memberId);
    }
    if (filters.payrollMonth) {
      query = query.eq("payroll_month", filters.payrollMonth);
    }
    if (filters.status) {
      query = query.eq("status", filters.status);
    }

    const rows = unwrapMany(await query);
    const namesMap = await getMemberNameMap(client, rows.map((row) => row.member_id));
    return rows.map((row) => mapPayroll(row, namesMap[row.member_id] ?? "未設定"));
  },

  async createPayroll(tenantId: string, input: CreatePayrollInput): Promise<PayrollSummary> {
    const status = input.status ?? "draft";
    const timestamps = payrollTimestampsForStatus(status);
    const netAmount = calcNetAmount(input.baseAmount, input.allowanceAmount ?? 0, input.deductionAmount ?? 0);
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const payroll: MemoryPayroll = {
        payrollId: `pay_${String(payrolls.length + 1).padStart(3, "0")}`,
        tenantId,
        memberId: input.memberId,
        payrollMonth: input.payrollMonth,
        baseAmount: input.baseAmount,
        allowanceAmount: input.allowanceAmount ?? 0,
        deductionAmount: input.deductionAmount ?? 0,
        netAmount,
        status,
        note: input.note ?? "",
        sentAt: timestamps.sentAt,
        confirmedAt: timestamps.confirmedAt,
        paidAt: timestamps.paidAt,
      };
      payrolls.unshift(payroll);
      const summary = mapPayroll(memoryPayrollToRow(payroll), memoryMemberName(payroll.memberId));
      if (status !== "draft") {
        await this.createNotification(tenantId, {
          title: "給与明細が更新されました",
          body: `${input.payrollMonth} の給与明細が ${status} になりました。`,
          category: "system",
          targetRole: "driver",
          memberId: input.memberId,
          linkTab: "driver",
        });
      }
      return summary;
    }

    const payload: TableInsert<"payrolls"> = {
      tenant_id: tenantId,
      member_id: input.memberId,
      payroll_month: input.payrollMonth,
      base_amount: input.baseAmount,
      allowance_amount: input.allowanceAmount ?? 0,
      deduction_amount: input.deductionAmount ?? 0,
      net_amount: netAmount,
      status,
      note: input.note ?? "",
      sent_at: timestamps.sentAt,
      confirmed_at: timestamps.confirmedAt,
      paid_at: timestamps.paidAt,
    };

    const result = await client
      .from("payrolls")
      .insert(payload)
      .select(
        "payroll_id,tenant_id,member_id,payroll_month,base_amount,allowance_amount,deduction_amount,net_amount,status,note,sent_at,confirmed_at,paid_at,created_at,updated_at",
      )
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("給与明細の登録に失敗しました");
    }

    const namesMap = await getMemberNameMap(client, [row.member_id]);
    const summary = mapPayroll(row, namesMap[row.member_id] ?? "未設定");
    if (status !== "draft") {
      await this.createNotification(tenantId, {
        title: "給与明細が更新されました",
        body: `${row.payroll_month} の給与明細が ${status} になりました。`,
        category: "system",
        targetRole: "driver",
        memberId: row.member_id,
        linkTab: "driver",
      });
    }
    return summary;
  },

  async updatePayroll(
    requester: RequesterLike,
    payrollId: string,
    input: UpdatePayrollInput,
  ): Promise<PayrollSummary> {
    const currentList = await this.listPayrolls(requester, {});
    const visible = currentList.find((payroll) => payroll.payrollId === payrollId);
    if (!visible) {
      throw new BadRequestException("給与明細が見つかりません");
    }

    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const payroll = payrolls.find((item) => item.payrollId === payrollId && item.tenantId === requester.tenantId);
      if (!payroll) {
        throw new BadRequestException("給与明細が見つかりません");
      }

      if (input.payrollMonth !== undefined) payroll.payrollMonth = input.payrollMonth;
      if (input.baseAmount !== undefined) payroll.baseAmount = input.baseAmount;
      if (input.allowanceAmount !== undefined) payroll.allowanceAmount = input.allowanceAmount;
      if (input.deductionAmount !== undefined) payroll.deductionAmount = input.deductionAmount;
      if (input.note !== undefined) payroll.note = input.note;
      if (input.status !== undefined) {
        payroll.status = input.status;
        const timestamps = payrollTimestampsForStatus(input.status, payroll);
        payroll.sentAt = timestamps.sentAt;
        payroll.confirmedAt = timestamps.confirmedAt;
        payroll.paidAt = timestamps.paidAt;
      }
      payroll.netAmount = calcNetAmount(payroll.baseAmount, payroll.allowanceAmount, payroll.deductionAmount);

      const summary = mapPayroll(memoryPayrollToRow(payroll), memoryMemberName(payroll.memberId));
      if (input.status && input.status !== visible.status) {
        await this.createNotification(requester.tenantId, {
          title: requester.role === "driver" ? "給与明細を確認しました" : "給与明細が更新されました",
          body:
            requester.role === "driver"
              ? `${payroll.payrollMonth} の給与明細を確認しました。`
              : `${payroll.payrollMonth} の給与明細が ${input.status} になりました。`,
          category: "system",
          targetRole: requester.role === "driver" ? "admin" : "driver",
          memberId: requester.role === "driver" ? undefined : payroll.memberId,
          linkTab: requester.role === "driver" ? "payrolls" : "driver",
        });
      }
      return summary;
    }

    const existingRowResult = await client
      .from("payrolls")
      .select(
        "payroll_id,tenant_id,member_id,payroll_month,base_amount,allowance_amount,deduction_amount,net_amount,status,note,sent_at,confirmed_at,paid_at,created_at,updated_at",
      )
      .eq("tenant_id", requester.tenantId)
      .eq("payroll_id", payrollId)
      .single();
    const existingRow = unwrapSingle(existingRowResult);
    if (!existingRow) {
      throw new BadRequestException("給与明細が見つかりません");
    }

    const nextBase = input.baseAmount ?? existingRow.base_amount;
    const nextAllowance = input.allowanceAmount ?? existingRow.allowance_amount;
    const nextDeduction = input.deductionAmount ?? existingRow.deduction_amount;
    const nextStatus = input.status ?? (existingRow.status as PayrollStatus);
    const timestamps = payrollTimestampsForStatus(nextStatus, {
      sentAt: existingRow.sent_at,
      confirmedAt: existingRow.confirmed_at,
      paidAt: existingRow.paid_at,
    });

    const payload: TableUpdate<"payrolls"> = {
      payroll_month: input.payrollMonth ?? existingRow.payroll_month,
      base_amount: nextBase,
      allowance_amount: nextAllowance,
      deduction_amount: nextDeduction,
      net_amount: calcNetAmount(nextBase, nextAllowance, nextDeduction),
      note: input.note ?? existingRow.note,
      status: nextStatus,
      sent_at: timestamps.sentAt,
      confirmed_at: timestamps.confirmedAt,
      paid_at: timestamps.paidAt,
    };

    const result = await client
      .from("payrolls")
      .update(payload)
      .eq("tenant_id", requester.tenantId)
      .eq("payroll_id", payrollId)
      .select(
        "payroll_id,tenant_id,member_id,payroll_month,base_amount,allowance_amount,deduction_amount,net_amount,status,note,sent_at,confirmed_at,paid_at,created_at,updated_at",
      )
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("給与明細が見つかりません");
    }

    const namesMap = await getMemberNameMap(client, [row.member_id]);
    const summary = mapPayroll(row, namesMap[row.member_id] ?? "未設定");
    if (input.status && input.status !== visible.status) {
      await this.createNotification(requester.tenantId, {
        title: requester.role === "driver" ? "給与明細を確認しました" : "給与明細が更新されました",
        body:
          requester.role === "driver"
            ? `${row.payroll_month} の給与明細を確認しました。`
            : `${row.payroll_month} の給与明細が ${input.status} になりました。`,
        category: "system",
        targetRole: requester.role === "driver" ? "admin" : "driver",
        memberId: requester.role === "driver" ? undefined : row.member_id,
        linkTab: requester.role === "driver" ? "payrolls" : "driver",
      });
    }
    return summary;
  },

  async getPayrollAsset(requester: RequesterLike, payrollId: string): Promise<PayrollSummary> {
    const payrolls = await this.listPayrolls(requester, {});
    const payroll = payrolls.find((item) => item.payrollId === payrollId);
    if (!payroll) {
      throw new BadRequestException("給与明細が見つかりません");
    }
    return payroll;
  },

  async upsertPayrollStatementDocument(requester: RequesterLike, payrollId: string): Promise<DocumentSummary> {
    const payroll = await this.getPayrollAsset(requester, payrollId);
    const documentDate = `${payroll.payrollMonth}-01`;
    const title = `${payroll.memberName} ${payroll.payrollMonth} 給与明細`;
    const fileName = `payroll-${payroll.payrollMonth}-${payroll.memberName}`;
    const grossAmount = payroll.baseAmount + payroll.allowanceAmount;
    const detailItems: DocumentDetailItem[] = [
      { label: "対象者", value: payroll.memberName },
      { label: "対象月", value: `${payroll.payrollMonth}` },
      { label: "支払日", value: documentDate },
      { label: "基本給", value: `¥${payroll.baseAmount.toLocaleString("ja-JP")}` },
      { label: "手当", value: `¥${payroll.allowanceAmount.toLocaleString("ja-JP")}` },
      { label: "総支給額", value: `¥${grossAmount.toLocaleString("ja-JP")}` },
      { label: "控除額", value: `¥${payroll.deductionAmount.toLocaleString("ja-JP")}` },
      { label: "差引支給額", value: `¥${payroll.netAmount.toLocaleString("ja-JP")}` },
      { label: "状態", value: payroll.status },
    ];

    const existingDocuments = await this.listDocuments(requester, {
      memberId: payroll.memberId,
      documentType: "payroll_statement",
      targetRole: "driver",
    });
    const existing = existingDocuments.find((document) => document.documentDate === documentDate);

    if (existing) {
      return this.updateDocument(requester, existing.documentId, {
        title,
        documentType: "payroll_statement",
        targetRole: "driver",
        memberId: payroll.memberId,
        documentDate,
        fileName,
        note: payroll.note || `${payroll.payrollMonth} の給与明細です。`,
        detailItems,
        status: payroll.status === "draft" ? "draft" : "issued",
      });
    }

    return this.createDocument(requester.tenantId, {
      title,
      documentType: "payroll_statement",
      targetRole: "driver",
      memberId: payroll.memberId,
      documentDate,
      fileName,
      note: payroll.note || `${payroll.payrollMonth} の給与明細です。`,
      detailItems,
      status: payroll.status === "draft" ? "draft" : "issued",
    });
  },

  async upsertPayrollInvoiceDocument(requester: RequesterLike, payrollId: string): Promise<DocumentSummary> {
    const payroll = await this.getPayrollAsset(requester, payrollId);
    const companySettings = await this.getCompanySettings(requester.tenantId);
    const companyName = companySettings.companyName;
    const documentDate = resolveInvoiceIssueDate(payroll.payrollMonth);
    const dueDate = resolveInvoiceDueDate(payroll.payrollMonth, companySettings.invoiceRules);
    const invoiceNumber = buildPayrollInvoiceNumber(
      payroll.payrollMonth,
      payroll.payrollId,
      await getMemberInvoiceNumber(requester.tenantId, payroll.memberId),
      companySettings.invoiceRules,
    );
    const subTotal = payroll.baseAmount + payroll.allowanceAmount;
    const taxAmount = calculateInvoiceTaxAmount(subTotal, companySettings.invoiceRules);
    const totalAmount = subTotal + taxAmount;
    const title = `${payroll.memberName} ${payroll.payrollMonth} 請求書`;
    const fileName = `invoice-${payroll.payrollMonth}-${payroll.memberName}`;
    const detailItems: DocumentDetailItem[] = [
      { label: "請求先", value: companyName },
      { label: "対象月", value: payroll.payrollMonth },
      { label: "発行日", value: documentDate },
      { label: "支払期限", value: dueDate },
      { label: "請求番号", value: invoiceNumber },
      { label: "基本料金", value: `¥${payroll.baseAmount.toLocaleString("ja-JP")}` },
      { label: "業務手当", value: `¥${payroll.allowanceAmount.toLocaleString("ja-JP")}` },
      { label: "税抜金額", value: `¥${subTotal.toLocaleString("ja-JP")}` },
      { label: "消費税", value: `¥${taxAmount.toLocaleString("ja-JP")}` },
      { label: "請求額", value: `¥${totalAmount.toLocaleString("ja-JP")}` },
    ];

    const existingDocuments = await this.listDocuments(requester, {
      memberId: payroll.memberId,
      documentType: "invoice",
      targetRole: "admin",
    });
    const existing = existingDocuments.find((document) => document.documentDate === documentDate);

    if (existing) {
      return this.updateDocument(requester, existing.documentId, {
        title,
        documentType: "invoice",
        targetRole: "admin",
        memberId: payroll.memberId,
        documentDate,
        fileName,
        note: payroll.note || `${payroll.payrollMonth} 分の請求書です。`,
        detailItems,
        status: payroll.status === "draft" ? "draft" : "issued",
      });
    }

    return this.createDocument(requester.tenantId, {
      title,
      documentType: "invoice",
      targetRole: "admin",
      memberId: payroll.memberId,
      documentDate,
      fileName,
      note: payroll.note || `${payroll.payrollMonth} 分の請求書です。`,
      detailItems,
      status: payroll.status === "draft" ? "draft" : "issued",
    });
  },

  async listDocuments(requester: RequesterLike, filters: DocumentListQuery = {}): Promise<DocumentSummary[]> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      return documents
        .filter((document) => isDocumentVisible(requester, document))
        .filter((document) => (filters.memberId ? document.memberId === filters.memberId : true))
        .filter((document) => (filters.documentType ? document.documentType === filters.documentType : true))
        .filter((document) => (filters.status ? document.status === filters.status : true))
        .filter((document) => (filters.targetRole ? document.targetRole === filters.targetRole : true))
        .sort((left, right) => right.documentDate.localeCompare(left.documentDate))
        .map((document) =>
          mapDocument(memoryDocumentToRow(document), document.memberId ? memoryMemberName(document.memberId) : null),
        );
    }

    let query = client
      .from("documents")
      .select(
        "document_id,tenant_id,title,document_type,target_role,member_id,document_date,file_name,download_url,storage_path,detail_items,status,note,issued_at,acknowledged_at,created_at,updated_at",
      )
      .eq("tenant_id", requester.tenantId)
      .order("document_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (requester.role === "driver") {
      query = query.eq("target_role", "driver");
      if (requester.memberId) {
        query = query.or(`member_id.is.null,member_id.eq.${requester.memberId}`);
      } else {
        query = query.is("member_id", null);
      }
    }
    if (filters.memberId) {
      query = query.eq("member_id", filters.memberId);
    }
    if (filters.documentType) {
      query = query.eq("document_type", filters.documentType);
    }
    if (filters.status) {
      query = query.eq("status", filters.status);
    }
    if (filters.targetRole) {
      query = query.eq("target_role", filters.targetRole);
    }

    const rows = unwrapMany(await query);
    const namesMap = await getMemberNameMap(
      client,
      rows.map((row) => row.member_id).filter((memberId): memberId is string => Boolean(memberId)),
    );
    return rows.map((row) => mapDocument(row, row.member_id ? namesMap[row.member_id] ?? "未設定" : null));
  },

  async createDocument(tenantId: string, input: CreateDocumentInput): Promise<DocumentSummary> {
    const status = input.status ?? "draft";
    const timestamps = documentTimestampsForStatus(status);
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const document: MemoryDocument = {
        documentId: `doc_${String(documents.length + 1).padStart(3, "0")}`,
        tenantId,
        title: input.title,
        documentType: input.documentType,
        targetRole: input.targetRole,
        memberId: input.memberId ?? null,
        documentDate: input.documentDate,
        fileName: input.fileName,
        downloadUrl: input.downloadUrl ?? null,
        storagePath: null,
        status,
        note: input.note ?? "",
        detailItems: input.detailItems ?? [],
        issuedAt: timestamps.issuedAt,
        acknowledgedAt: timestamps.acknowledgedAt,
      };
      documents.unshift(document);
      const summary = mapDocument(
        memoryDocumentToRow(document),
        document.memberId ? memoryMemberName(document.memberId) : null,
      );
      if (status !== "draft" && document.targetRole === "driver") {
        await this.createNotification(tenantId, {
          title: "書類が発行されました",
          body: `${document.title} を確認してください。`,
          category: "system",
          targetRole: "driver",
          memberId: document.memberId,
          linkTab: "driver",
        });
      }
      return summary;
    }

    const payload: TableInsert<"documents"> = {
      tenant_id: tenantId,
      title: input.title,
      document_type: input.documentType,
      target_role: input.targetRole,
      member_id: input.memberId ?? null,
      document_date: input.documentDate,
      file_name: input.fileName,
      download_url: input.downloadUrl ?? null,
      storage_path: null,
      detail_items: input.detailItems ?? [],
      status,
      note: input.note ?? "",
      issued_at: timestamps.issuedAt,
      acknowledged_at: timestamps.acknowledgedAt,
    };

    const result = await client
      .from("documents")
      .insert(payload)
      .select(
        "document_id,tenant_id,title,document_type,target_role,member_id,document_date,file_name,download_url,storage_path,detail_items,status,note,issued_at,acknowledged_at,created_at,updated_at",
      )
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("書類の登録に失敗しました");
    }

    const namesMap = await getMemberNameMap(client, row.member_id ? [row.member_id] : []);
    const summary = mapDocument(row, row.member_id ? namesMap[row.member_id] ?? "未設定" : null);
    if (status !== "draft" && row.target_role === "driver") {
      await this.createNotification(tenantId, {
        title: "書類が発行されました",
        body: `${row.title} を確認してください。`,
        category: "system",
        targetRole: "driver",
        memberId: row.member_id,
        linkTab: "driver",
      });
    }
    return summary;
  },

  async updateDocument(
    requester: RequesterLike,
    documentId: string,
    input: UpdateDocumentInput,
  ): Promise<DocumentSummary> {
    const currentList = await this.listDocuments(requester, {});
    const visible = currentList.find((document) => document.documentId === documentId);
    if (!visible) {
      throw new BadRequestException("書類が見つかりません");
    }

    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const document = documents.find((item) => item.documentId === documentId && item.tenantId === requester.tenantId);
      if (!document) {
        throw new BadRequestException("書類が見つかりません");
      }

      if (input.title !== undefined) document.title = input.title;
      if (input.documentType !== undefined) document.documentType = input.documentType;
      if (input.targetRole !== undefined) document.targetRole = input.targetRole;
      if (input.memberId !== undefined) document.memberId = input.memberId;
      if (input.documentDate !== undefined) document.documentDate = input.documentDate;
      if (input.fileName !== undefined) document.fileName = input.fileName;
      if (input.downloadUrl !== undefined) document.downloadUrl = input.downloadUrl;
      if (input.note !== undefined) document.note = input.note;
      if (input.detailItems !== undefined) document.detailItems = input.detailItems;
      if (input.status !== undefined) {
        document.status = input.status;
        const timestamps = documentTimestampsForStatus(input.status, document);
        document.issuedAt = timestamps.issuedAt;
        document.acknowledgedAt = timestamps.acknowledgedAt;
      }

      const summary = mapDocument(
        memoryDocumentToRow(document),
        document.memberId ? memoryMemberName(document.memberId) : null,
      );
      if (input.status && input.status !== visible.status) {
        await this.createNotification(requester.tenantId, {
          title: requester.role === "driver" ? "書類を確認しました" : "書類が更新されました",
          body:
            requester.role === "driver"
              ? `${document.title} を確認しました。`
              : `${document.title} が ${input.status} になりました。`,
          category: "system",
          targetRole: requester.role === "driver" ? "admin" : document.targetRole,
          memberId: requester.role === "driver" ? undefined : document.memberId,
          linkTab: requester.role === "driver" ? "documents" : "driver",
        });
      }
      return summary;
    }

    const existingRowResult = await client
      .from("documents")
      .select(
        "document_id,tenant_id,title,document_type,target_role,member_id,document_date,file_name,download_url,storage_path,detail_items,status,note,issued_at,acknowledged_at,created_at,updated_at",
      )
      .eq("tenant_id", requester.tenantId)
      .eq("document_id", documentId)
      .single();
    const existingRow = unwrapSingle(existingRowResult);
    if (!existingRow) {
      throw new BadRequestException("書類が見つかりません");
    }

    const nextStatus = input.status ?? (existingRow.status as DocumentStatus);
    const timestamps = documentTimestampsForStatus(nextStatus, {
      issuedAt: existingRow.issued_at,
      acknowledgedAt: existingRow.acknowledged_at,
    });

    const payload: TableUpdate<"documents"> = {
      title: input.title ?? existingRow.title,
      document_type: input.documentType ?? existingRow.document_type,
      target_role: input.targetRole ?? existingRow.target_role,
      member_id: input.memberId !== undefined ? input.memberId : existingRow.member_id,
      document_date: input.documentDate ?? existingRow.document_date,
      file_name: input.fileName ?? existingRow.file_name,
      download_url: input.downloadUrl !== undefined ? input.downloadUrl : existingRow.download_url,
      detail_items: input.detailItems ?? existingRow.detail_items,
      note: input.note ?? existingRow.note,
      status: nextStatus,
      issued_at: timestamps.issuedAt,
      acknowledged_at: timestamps.acknowledgedAt,
    };

    const result = await client
      .from("documents")
      .update(payload)
      .eq("tenant_id", requester.tenantId)
      .eq("document_id", documentId)
      .select(
        "document_id,tenant_id,title,document_type,target_role,member_id,document_date,file_name,download_url,storage_path,detail_items,status,note,issued_at,acknowledged_at,created_at,updated_at",
      )
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("書類が見つかりません");
    }

    const namesMap = await getMemberNameMap(client, row.member_id ? [row.member_id] : []);
    const summary = mapDocument(row, row.member_id ? namesMap[row.member_id] ?? "未設定" : null);
    if (input.status && input.status !== visible.status) {
      await this.createNotification(requester.tenantId, {
        title: requester.role === "driver" ? "書類を確認しました" : "書類が更新されました",
        body:
          requester.role === "driver"
            ? `${row.title} を確認しました。`
            : `${row.title} が ${input.status} になりました。`,
        category: "system",
        targetRole: requester.role === "driver" ? "admin" : (row.target_role as DocumentTargetRole),
        memberId: requester.role === "driver" ? undefined : row.member_id,
        linkTab: requester.role === "driver" ? "documents" : "driver",
      });
    }
    return summary;
  },

  async getDocumentAsset(
    requester: RequesterLike,
    documentId: string,
  ): Promise<{ document: DocumentSummary; storagePath: string | null }> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const document = documents.find((item) => item.documentId === documentId && isDocumentVisible(requester, item));
      if (!document) {
        throw new BadRequestException("書類が見つかりません");
      }
      return {
        document: mapDocument(memoryDocumentToRow(document), document.memberId ? memoryMemberName(document.memberId) : null),
        storagePath: document.storagePath,
      };
    }

    let query = client
      .from("documents")
      .select(
        "document_id,tenant_id,title,document_type,target_role,member_id,document_date,file_name,download_url,storage_path,detail_items,status,note,issued_at,acknowledged_at,created_at,updated_at",
      )
      .eq("tenant_id", requester.tenantId)
      .eq("document_id", documentId);

    if (requester.role === "driver") {
      query = query.eq("target_role", "driver");
      if (requester.memberId) {
        query = query.or(`member_id.is.null,member_id.eq.${requester.memberId}`);
      } else {
        query = query.is("member_id", null);
      }
    }

    const row = unwrapSingle(await query.single() as ResultLike<DocumentRow>);
    if (!row) {
      throw new BadRequestException("書類が見つかりません");
    }

    const namesMap = await getMemberNameMap(client, row.member_id ? [row.member_id] : []);
    return {
      document: mapDocument(row, row.member_id ? namesMap[row.member_id] ?? "未設定" : null),
      storagePath: row.storage_path,
    };
  },

  async attachGeneratedDocumentFile(
    requester: RequesterLike,
    documentId: string,
    file: { fileName: string; downloadUrl: string; storagePath: string },
  ): Promise<DocumentSummary> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const document = documents.find((item) => item.documentId === documentId && item.tenantId === requester.tenantId);
      if (!document) {
        throw new BadRequestException("書類が見つかりません");
      }
      document.fileName = file.fileName;
      document.downloadUrl = file.downloadUrl;
      document.storagePath = file.storagePath;
      return mapDocument(memoryDocumentToRow(document), document.memberId ? memoryMemberName(document.memberId) : null);
    }

    const result = await client
      .from("documents")
      .update({
        file_name: file.fileName,
        download_url: file.downloadUrl,
        storage_path: file.storagePath,
      })
      .eq("tenant_id", requester.tenantId)
      .eq("document_id", documentId)
      .select(
        "document_id,tenant_id,title,document_type,target_role,member_id,document_date,file_name,download_url,storage_path,detail_items,status,note,issued_at,acknowledged_at,created_at,updated_at",
      )
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("書類が見つかりません");
    }

    const namesMap = await getMemberNameMap(client, row.member_id ? [row.member_id] : []);
    return mapDocument(row, row.member_id ? namesMap[row.member_id] ?? "未設定" : null);
  },

  async listMembers(requester: RequesterLike, filters: MemberListQuery = {}): Promise<MemberSummary[]> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const filtered = members.filter((member) => member.tenantId === requester.tenantId);
      const visible =
        requester.role === "driver" && requester.memberId
          ? filtered.filter((member) => member.memberId === requester.memberId)
          : filtered;
      return visible
        .filter((member) => (filters.memberId ? member.memberId === filters.memberId : true))
        .filter((member) => (filters.employmentStatus ? member.employmentStatus === filters.employmentStatus : true))
        .filter((member) => (filters.officeName ? member.officeNames.includes(filters.officeName) : true))
        .map((member) => mapMember(memoryMemberToRow(member)));
    }

    let query = client
      .from("members")
      .select("member_id,tenant_id,account_id,name,office_names,position,contract_employment_type,contract_category,contract_compensation_type,phone,license_number,license_expiry,license_images,invoice_number,employment_status,created_at,updated_at")
      .eq("tenant_id", requester.tenantId);

    if (requester.role === "driver" && requester.memberId) {
      query = query.eq("member_id", requester.memberId);
    }
    if (filters.memberId) {
      query = query.eq("member_id", filters.memberId);
    }
    if (filters.employmentStatus) {
      query = query.eq("employment_status", filters.employmentStatus);
    }
    if (filters.officeName) {
      query = query.contains("office_names", [filters.officeName]);
    }

    return unwrapMany(await query).map(mapMember);
  },

  async createMember(tenantId: string, input: CreateMemberInput): Promise<MemberSummary> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const member: MemoryMember = {
        memberId: `mem_${String(members.length + 1).padStart(3, "0")}`,
        tenantId,
        name: input.name,
        officeNames: input.officeNames ?? [],
        position: input.position ?? "",
        contractEmploymentType: input.contractEmploymentType ?? "",
        contractCategory: input.contractCategory ?? "",
        contractCompensationType: input.contractCompensationType ?? "",
        licenseExpiry: input.licenseExpiry ?? "",
        employmentStatus: input.employmentStatus ?? "active",
      };
      members.unshift(member);
      return mapMember(memoryMemberToRow(member));
    }

    const payload: TableInsert<"members"> = {
      tenant_id: tenantId,
      name: input.name,
      office_names: input.officeNames ?? [],
      position: input.position ?? "",
      contract_employment_type: input.contractEmploymentType ?? "",
      contract_category: input.contractCategory ?? "",
      contract_compensation_type: input.contractCompensationType ?? "",
      license_expiry: input.licenseExpiry ?? null,
      employment_status: input.employmentStatus ?? "active",
    };

    const result = await client
      .from("members")
      .insert(payload)
      .select(
        "member_id,tenant_id,account_id,name,office_names,position,contract_employment_type,contract_category,contract_compensation_type,phone,license_number,license_expiry,license_images,invoice_number,employment_status,created_at,updated_at",
      )
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("ドライバー情報の登録に失敗しました");
    }

    return mapMember(row);
  },

  async updateMember(requester: RequesterLike, memberId: string, input: UpdateMemberInput): Promise<MemberSummary> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const member = members.find((item) => item.memberId === memberId && item.tenantId === requester.tenantId);
      if (!member) {
        throw new BadRequestException("ドライバー情報が見つかりません");
      }

      if (input.name !== undefined) {
        member.name = input.name;
      }
      if (input.officeNames !== undefined) {
        member.officeNames = input.officeNames;
      }
      if (input.position !== undefined) {
        member.position = input.position;
      }
      if (input.contractEmploymentType !== undefined) {
        member.contractEmploymentType = input.contractEmploymentType;
      }
      if (input.contractCategory !== undefined) {
        member.contractCategory = input.contractCategory;
      }
      if (input.contractCompensationType !== undefined) {
        member.contractCompensationType = input.contractCompensationType;
      }
      if (input.licenseExpiry !== undefined) {
        member.licenseExpiry = input.licenseExpiry;
      }
      if (input.employmentStatus !== undefined) {
        member.employmentStatus = input.employmentStatus;
      }

      return mapMember(memoryMemberToRow(member));
    }

    const payload: TableUpdate<"members"> = {};
    if (input.name !== undefined) {
      payload.name = input.name;
    }
    if (input.officeNames !== undefined) {
      payload.office_names = input.officeNames;
    }
    if (input.position !== undefined) {
      payload.position = input.position;
    }
    if (input.contractEmploymentType !== undefined) {
      payload.contract_employment_type = input.contractEmploymentType;
    }
    if (input.contractCategory !== undefined) {
      payload.contract_category = input.contractCategory;
    }
    if (input.contractCompensationType !== undefined) {
      payload.contract_compensation_type = input.contractCompensationType;
    }
    if (input.licenseExpiry !== undefined) {
      payload.license_expiry = input.licenseExpiry;
    }
    if (input.employmentStatus !== undefined) {
      payload.employment_status = input.employmentStatus;
    }

    const result = await client
      .from("members")
      .update(payload)
      .eq("tenant_id", requester.tenantId)
      .eq("member_id", memberId)
      .select(
        "member_id,tenant_id,account_id,name,office_names,position,contract_employment_type,contract_category,contract_compensation_type,phone,license_number,license_expiry,license_images,invoice_number,employment_status,created_at,updated_at",
      )
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("ドライバー情報が見つかりません");
    }

    return mapMember(row);
  },

  async listVehicles(tenantId: string, filters: VehicleListQuery = {}): Promise<VehicleSummary[]> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      return vehicles
        .filter((vehicle) => vehicle.tenantId === tenantId)
        .filter((vehicle) => (filters.status ? vehicle.status === filters.status : true))
        .map((vehicle) => mapVehicle(memoryVehicleToRow(vehicle)));
    }

    let query = client
      .from("vehicles")
      .select("vehicle_id,tenant_id,car_name,plate_number,inspection_expiry,insurance_expiry,status,created_at,updated_at")
      .eq("tenant_id", tenantId);
    if (filters.status) {
      query = query.eq("status", filters.status);
    }
    return unwrapMany(await query).map(mapVehicle);
  },

  async createVehicle(tenantId: string, input: CreateVehicleInput): Promise<VehicleSummary> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const vehicle: MemoryVehicle = {
        vehicleId: `veh_${String(vehicles.length + 1).padStart(3, "0")}`,
        tenantId,
        plateNumber: input.plateNumber,
        carName: input.carName,
        status: input.status ?? "active",
        inspectionExpiry: input.inspectionExpiry ?? "",
        insuranceExpiry: input.insuranceExpiry ?? "",
      };
      vehicles.unshift(vehicle);
      return mapVehicle(memoryVehicleToRow(vehicle));
    }

    const payload: TableInsert<"vehicles"> = {
      tenant_id: tenantId,
      plate_number: input.plateNumber,
      car_name: input.carName,
      status: input.status ?? "active",
      inspection_expiry: input.inspectionExpiry ?? null,
      insurance_expiry: input.insuranceExpiry ?? null,
    };

    const result = await client
      .from("vehicles")
      .insert(payload)
      .select("vehicle_id,tenant_id,car_name,plate_number,inspection_expiry,insurance_expiry,status,created_at,updated_at")
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("車両情報の登録に失敗しました");
    }

    return mapVehicle(row);
  },

  async updateVehicle(tenantId: string, vehicleId: string, input: UpdateVehicleInput): Promise<VehicleSummary> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const vehicle = vehicles.find((item) => item.vehicleId === vehicleId && item.tenantId === tenantId);
      if (!vehicle) {
        throw new BadRequestException("車両情報が見つかりません");
      }

      if (input.plateNumber !== undefined) {
        vehicle.plateNumber = input.plateNumber;
      }
      if (input.carName !== undefined) {
        vehicle.carName = input.carName;
      }
      if (input.status !== undefined) {
        vehicle.status = input.status;
      }
      if (input.inspectionExpiry !== undefined) {
        vehicle.inspectionExpiry = input.inspectionExpiry;
      }
      if (input.insuranceExpiry !== undefined) {
        vehicle.insuranceExpiry = input.insuranceExpiry;
      }

      return mapVehicle(memoryVehicleToRow(vehicle));
    }

    const payload: TableUpdate<"vehicles"> = {};
    if (input.plateNumber !== undefined) {
      payload.plate_number = input.plateNumber;
    }
    if (input.carName !== undefined) {
      payload.car_name = input.carName;
    }
    if (input.status !== undefined) {
      payload.status = input.status;
    }
    if (input.inspectionExpiry !== undefined) {
      payload.inspection_expiry = input.inspectionExpiry;
    }
    if (input.insuranceExpiry !== undefined) {
      payload.insurance_expiry = input.insuranceExpiry;
    }

    const result = await client
      .from("vehicles")
      .update(payload)
      .eq("tenant_id", tenantId)
      .eq("vehicle_id", vehicleId)
      .select("vehicle_id,tenant_id,car_name,plate_number,inspection_expiry,insurance_expiry,status,created_at,updated_at")
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("車両情報が見つかりません");
    }

    return mapVehicle(row);
  },

  async listTasks(requester: RequesterLike, filters: TaskListQuery = {}): Promise<TaskSummary[]> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const filtered = tasks.filter((task) => task.tenantId === requester.tenantId);
      let visible = filtered;
      if (requester.role === "driver") {
        const memberId = requester.memberId;
        visible = memberId !== null ? filtered.filter((task) => task.assigneeMemberIds.includes(memberId)) : filtered;
      }
      const namesMap = Object.fromEntries(members.map((member) => [member.memberId, member.name]));
      return visible
        .filter((task) => (filters.status ? task.status === filters.status : true))
        .filter((task) => (filters.priority ? task.priority === filters.priority : true))
        .filter((task) => (filters.assigneeMemberId ? task.assigneeMemberIds.includes(filters.assigneeMemberId) : true))
        .filter((task) => matchesDateRange(task.dueDate, filters.dueDateFrom, filters.dueDateTo))
        .map((task) => mapTask(memoryTaskToRow(task), namesMap));
    }

    let query = client
      .from("tasks")
      .select("task_id,tenant_id,title,description,status,priority,due_date,assignee_member_ids,created_at,updated_at")
      .eq("tenant_id", requester.tenantId)
      .order("created_at", { ascending: false });

    if (requester.role === "driver" && requester.memberId) {
      query = query.contains("assignee_member_ids", [requester.memberId]);
    }
    if (filters.status) {
      query = query.eq("status", filters.status);
    }
    if (filters.priority) {
      query = query.eq("priority", filters.priority);
    }
    if (filters.assigneeMemberId) {
      query = query.contains("assignee_member_ids", [filters.assigneeMemberId]);
    }
    if (filters.dueDateFrom) {
      query = query.gte("due_date", filters.dueDateFrom);
    }
    if (filters.dueDateTo) {
      query = query.lte("due_date", filters.dueDateTo);
    }

    const rows = unwrapMany(await query);
    const namesMap = await getMemberNameMap(
      client,
      rows.flatMap((row) => toStringArray(row.assignee_member_ids)),
    );
    return rows.map((row) => mapTask(row, namesMap));
  },

  async createTask(
    tenantId: string,
    input: CreateTaskInput,
  ): Promise<TaskSummary> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const task: MemoryTask = {
        taskId: `task_${String(tasks.length + 1).padStart(3, "0")}`,
        tenantId,
        title: input.title,
        description: input.description ?? "",
        status: input.status ?? "todo",
        priority: input.priority ?? "medium",
        dueDate: input.dueDate ?? new Date().toISOString().slice(0, 10),
        assigneeMemberIds: input.assigneeMemberIds ?? [],
      };
      tasks.unshift(task);
      const namesMap = Object.fromEntries(members.map((member) => [member.memberId, member.name]));
      const summary = mapTask(memoryTaskToRow(task), namesMap);
      for (const memberId of input.assigneeMemberIds ?? []) {
        await this.createNotification(tenantId, {
          title: "新しいタスクが登録されました",
          body: `タスク「${task.title}」が割り当てられました。`,
          category: "task",
          targetRole: "driver",
          memberId,
          linkTab: "driver",
        });
      }
      return summary;
    }

    const payload: TableInsert<"tasks"> = {
      tenant_id: tenantId,
      title: input.title,
      description: input.description ?? "",
      status: input.status ?? "todo",
      priority: input.priority ?? "medium",
      due_date: input.dueDate ?? null,
      assignee_member_ids: input.assigneeMemberIds ?? [],
    };

    const result = await client
      .from("tasks")
      .insert(payload)
      .select("task_id,tenant_id,title,description,status,priority,due_date,assignee_member_ids,created_at,updated_at")
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("タスク作成に失敗しました");
    }

    const namesMap = await getMemberNameMap(client, toStringArray(row.assignee_member_ids));
    const summary = mapTask(row, namesMap);
    for (const memberId of input.assigneeMemberIds ?? []) {
      await this.createNotification(tenantId, {
        title: "新しいタスクが登録されました",
        body: `タスク「${row.title}」が割り当てられました。`,
        category: "task",
        targetRole: "driver",
        memberId,
        linkTab: "driver",
      });
    }
    return summary;
  },

  async updateTask(
    requester: RequesterLike,
    taskId: string,
    input: Partial<{
      title: string;
      description: string;
      status: string;
      priority: string;
      due_date: string;
      assignee_member_ids: string[];
    }>,
  ): Promise<TaskSummary> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const task = tasks.find((item) => item.taskId === taskId && item.tenantId === requester.tenantId);
      if (!task) {
        throw new BadRequestException("タスクが見つかりません");
      }

      if (input.title !== undefined) task.title = input.title;
      if (input.description !== undefined) task.description = input.description;
      if (input.status !== undefined) task.status = input.status as MemoryTask["status"];
      if (input.priority !== undefined) task.priority = input.priority as MemoryTask["priority"];
      if (input.due_date !== undefined) task.dueDate = input.due_date;
      if (input.assignee_member_ids !== undefined) task.assigneeMemberIds = input.assignee_member_ids;

      const namesMap = Object.fromEntries(members.map((member) => [member.memberId, member.name]));
      const summary = mapTask(memoryTaskToRow(task), namesMap);
      if (requester.role === "driver" && input.status) {
        await this.createNotification(requester.tenantId, {
          title: "タスク進捗が更新されました",
          body: `${memoryMemberName(requester.memberId ?? "")} さんが「${task.title}」を ${input.status} に更新しました。`,
          category: "task",
          targetRole: "admin",
          linkTab: "tasks",
        });
      }
      return summary;
    }

    const payload: TableUpdate<"tasks"> = {};
    if (input.title !== undefined) payload.title = input.title;
    if (input.description !== undefined) payload.description = input.description;
    if (input.status !== undefined) payload.status = input.status;
    if (input.priority !== undefined) payload.priority = input.priority;
    if (input.due_date !== undefined) payload.due_date = input.due_date;
    if (input.assignee_member_ids !== undefined) payload.assignee_member_ids = input.assignee_member_ids;

    const result = await client
      .from("tasks")
      .update(payload)
      .eq("tenant_id", requester.tenantId)
      .eq("task_id", taskId)
      .select("task_id,tenant_id,title,description,status,priority,due_date,assignee_member_ids,created_at,updated_at")
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("タスクが見つかりません");
    }

    const namesMap = await getMemberNameMap(client, toStringArray(row.assignee_member_ids));
    const summary = mapTask(row, namesMap);
    if (requester.role === "driver" && input.status) {
      await this.createNotification(requester.tenantId, {
        title: "タスク進捗が更新されました",
        body: `${requester.name} さんが「${row.title}」を ${input.status} に更新しました。`,
        category: "task",
        targetRole: "admin",
        linkTab: "tasks",
      });
    }
    return summary;
  },

  async listShiftBundle(requester: RequesterLike, filters: ShiftListQuery = {}): Promise<ShiftBundle> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const requestData = shiftRequests
        .filter((item) => item.tenantId === requester.tenantId)
        .filter((item) => requester.role !== "driver" || item.memberId === requester.memberId)
        .filter((item) => (filters.memberId ? item.memberId === filters.memberId : true))
        .filter((item) => (filters.requestStatus ? item.status === filters.requestStatus : true))
        .filter((item) => matchesDateRange(item.date, filters.dateFrom, filters.dateTo))
        .map((item) => mapShiftRequest(memoryShiftRequestToRow(item), memoryMemberName(item.memberId)));
      const confirmedData = confirmedShifts
        .filter((item) => item.tenantId === requester.tenantId)
        .filter((item) => requester.role !== "driver" || item.memberId === requester.memberId)
        .filter((item) => (filters.memberId ? item.memberId === filters.memberId : true))
        .filter((item) => matchesDateRange(item.date, filters.dateFrom, filters.dateTo))
        .map((item) => mapConfirmedShift(memoryConfirmedShiftToRow(item), memoryMemberName(item.memberId)));

      return {
        shiftRequests: requestData,
        confirmedShifts: confirmedData,
      };
    }

    let shiftRequestQuery = client
      .from("shift_requests")
      .select("request_id,tenant_id,member_id,date,shift_type,status,memo,requested_at,reviewed_at,created_at,updated_at")
      .eq("tenant_id", requester.tenantId)
      .order("date", { ascending: true });

    let confirmedShiftQuery = client
      .from("confirmed_shifts")
      .select("confirmed_shift_id,tenant_id,member_id,date,shift_type,course_name,memo,confirmed_at,created_at,updated_at")
      .eq("tenant_id", requester.tenantId)
      .order("date", { ascending: true });

    if (requester.role === "driver" && requester.memberId) {
      shiftRequestQuery = shiftRequestQuery.eq("member_id", requester.memberId);
      confirmedShiftQuery = confirmedShiftQuery.eq("member_id", requester.memberId);
    }
    if (filters.memberId) {
      shiftRequestQuery = shiftRequestQuery.eq("member_id", filters.memberId);
      confirmedShiftQuery = confirmedShiftQuery.eq("member_id", filters.memberId);
    }
    if (filters.requestStatus) {
      shiftRequestQuery = shiftRequestQuery.eq("status", filters.requestStatus);
    }
    if (filters.dateFrom) {
      shiftRequestQuery = shiftRequestQuery.gte("date", filters.dateFrom);
      confirmedShiftQuery = confirmedShiftQuery.gte("date", filters.dateFrom);
    }
    if (filters.dateTo) {
      shiftRequestQuery = shiftRequestQuery.lte("date", filters.dateTo);
      confirmedShiftQuery = confirmedShiftQuery.lte("date", filters.dateTo);
    }

    const [shiftRequestRows, confirmedShiftRows] = await Promise.all([
      Promise.resolve(unwrapMany(await shiftRequestQuery)),
      Promise.resolve(unwrapMany(await confirmedShiftQuery)),
    ]);

    const namesMap = await getMemberNameMap(
      client,
      [...shiftRequestRows.map((row) => row.member_id), ...confirmedShiftRows.map((row) => row.member_id)],
    );

    return {
      shiftRequests: shiftRequestRows.map((row) => mapShiftRequest(row, namesMap[row.member_id] ?? "未設定")),
      confirmedShifts: confirmedShiftRows.map((row) => mapConfirmedShift(row, namesMap[row.member_id] ?? "未設定")),
    };
  },

  async createShiftRequest(
    requester: RequesterLike,
    input: CreateShiftRequestInput,
  ): Promise<ShiftRequestSummary> {
    const memberId = requester.memberId ?? "";
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const request: MemoryShiftRequest = {
        requestId: `sreq_${String(shiftRequests.length + 1).padStart(3, "0")}`,
        tenantId: requester.tenantId,
        memberId,
        date: input.date,
        shiftType: input.shiftType,
        status: "requested",
        memo: input.memo ?? "",
      };
      shiftRequests.unshift(request);
      const summary = mapShiftRequest(memoryShiftRequestToRow(request), memoryMemberName(memberId));
      await this.createNotification(requester.tenantId, {
        title: "シフト希望が提出されました",
        body: `${memoryMemberName(memberId)} さんが ${input.date} / ${input.shiftType} の希望を提出しました。`,
        category: "shift",
        targetRole: "admin",
        linkTab: "shifts",
      });
      return summary;
    }

    const payload: TableInsert<"shift_requests"> = {
      tenant_id: requester.tenantId,
      member_id: memberId,
      date: input.date,
      shift_type: input.shiftType,
      status: "requested",
      memo: input.memo ?? "",
    };

    const result = await client
      .from("shift_requests")
      .insert(payload)
      .select("request_id,tenant_id,member_id,date,shift_type,status,memo,requested_at,reviewed_at,created_at,updated_at")
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("シフト希望作成に失敗しました");
    }

    const namesMap = await getMemberNameMap(client, [memberId]);
    const summary = mapShiftRequest(row, namesMap[memberId] ?? "未設定");
    await this.createNotification(requester.tenantId, {
      title: "シフト希望が提出されました",
      body: `${namesMap[memberId] ?? "未設定"} さんが ${input.date} / ${input.shiftType} の希望を提出しました。`,
      category: "shift",
      targetRole: "admin",
      linkTab: "shifts",
    });
    return summary;
  },

  async reviewShiftRequest(tenantId: string, requestId: string, status: string): Promise<ShiftRequestSummary> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const request = shiftRequests.find((item) => item.requestId === requestId && item.tenantId === tenantId);
      if (!request) {
        throw new BadRequestException("シフト希望が見つかりません");
      }

      request.status = status as MemoryShiftRequest["status"];
      const summary = mapShiftRequest(memoryShiftRequestToRow(request), memoryMemberName(request.memberId));
      await this.createNotification(tenantId, {
        title: "シフト希望の結果が更新されました",
        body: `${request.date} / ${request.shiftType} の希望が ${status} になりました。`,
        category: "shift",
        targetRole: "driver",
        memberId: request.memberId,
        linkTab: "driver",
      });
      return summary;
    }

    const payload: TableUpdate<"shift_requests"> = {
      status,
      reviewed_at: new Date().toISOString(),
    };

    const result = await client
      .from("shift_requests")
      .update(payload)
      .eq("tenant_id", tenantId)
      .eq("request_id", requestId)
      .select("request_id,tenant_id,member_id,date,shift_type,status,memo,requested_at,reviewed_at,created_at,updated_at")
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("シフト希望が見つかりません");
    }

    const namesMap = await getMemberNameMap(client, [row.member_id]);
    const summary = mapShiftRequest(row, namesMap[row.member_id] ?? "未設定");
    await this.createNotification(tenantId, {
      title: "シフト希望の結果が更新されました",
      body: `${row.date} / ${row.shift_type} の希望が ${status} になりました。`,
      category: "shift",
      targetRole: "driver",
      memberId: row.member_id,
      linkTab: "driver",
    });
    return summary;
  },

  async createConfirmedShift(
    tenantId: string,
    input: CreateConfirmedShiftInput,
  ): Promise<ConfirmedShiftSummary> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const shift: MemoryConfirmedShift = {
        confirmedShiftId: `csh_${String(confirmedShifts.length + 1).padStart(3, "0")}`,
        tenantId,
        memberId: input.memberId,
        date: input.date,
        shiftType: input.shiftType,
        courseName: input.courseName ?? "-",
        memo: input.memo ?? "",
      };
      confirmedShifts.unshift(shift);
      const summary = mapConfirmedShift(memoryConfirmedShiftToRow(shift), memoryMemberName(input.memberId));
      await this.createNotification(tenantId, {
        title: "確定シフトが登録されました",
        body: `${input.date} の ${input.shiftType} シフトが確定しました。`,
        category: "shift",
        targetRole: "driver",
        memberId: input.memberId,
        linkTab: "driver",
      });
      return summary;
    }

    const payload: TableInsert<"confirmed_shifts"> = {
      tenant_id: tenantId,
      member_id: input.memberId,
      date: input.date,
      shift_type: input.shiftType,
      course_name: input.courseName ?? "-",
      memo: input.memo ?? "",
    };

    const result = await client
      .from("confirmed_shifts")
      .insert(payload)
      .select("confirmed_shift_id,tenant_id,member_id,date,shift_type,course_name,memo,confirmed_at,created_at,updated_at")
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("確定シフト作成に失敗しました");
    }

    const namesMap = await getMemberNameMap(client, [input.memberId]);
    const summary = mapConfirmedShift(row, namesMap[input.memberId] ?? "未設定");
    await this.createNotification(tenantId, {
      title: "確定シフトが登録されました",
      body: `${input.date} の ${input.shiftType} シフトが確定しました。`,
      category: "shift",
      targetRole: "driver",
      memberId: input.memberId,
      linkTab: "driver",
    });
    return summary;
  },

  async getConfirmedShiftAsset(requester: RequesterLike, confirmedShiftId: string): Promise<ConfirmedShiftSummary> {
    const shifts = await this.listShiftBundle(requester, {});
    const shift = shifts.confirmedShifts.find((item) => item.confirmedShiftId === confirmedShiftId);
    if (!shift) {
      throw new BadRequestException("確定シフトが見つかりません");
    }
    return shift;
  },

  async upsertConfirmedShiftDocument(requester: RequesterLike, confirmedShiftId: string): Promise<DocumentSummary> {
    const shift = await this.getConfirmedShiftAsset(requester, confirmedShiftId);
    const member = members.find((item) => item.name === shift.memberName && item.tenantId === requester.tenantId);
    const memberId = member?.memberId ?? null;
    const title = `${shift.memberName} ${shift.date} シフト通知書`;
    const detailItems: DocumentDetailItem[] = [
      { label: "対象者", value: shift.memberName },
      { label: "通知種別", value: "確定シフト通知" },
      { label: "通知日", value: shift.date },
      { label: "勤務日", value: shift.date },
      { label: "シフト種別", value: shift.shiftType },
      { label: "コース", value: shift.courseName || "-" },
      { label: "通知内容", value: `${shift.date} の ${shift.shiftType} シフトが確定しました。` },
      { label: "注意事項", value: shift.memo || "-" },
    ];

    const existingDocuments = await this.listDocuments(requester, {
      memberId: memberId ?? undefined,
      documentType: "notice",
      targetRole: "driver",
    });
    const existing = existingDocuments.find((document) => document.title === title && document.documentDate === shift.date);

    if (existing) {
      return this.updateDocument(requester, existing.documentId, {
        title,
        documentType: "notice",
        targetRole: "driver",
        memberId,
        documentDate: shift.date,
        fileName: `shift-${shift.date}-${shift.memberName}`,
        note: `${shift.date} の確定シフト通知です。`,
        detailItems,
        status: "issued",
      });
    }

    return this.createDocument(requester.tenantId, {
      title,
      documentType: "notice",
      targetRole: "driver",
      memberId,
      documentDate: shift.date,
      fileName: `shift-${shift.date}-${shift.memberName}`,
      note: `${shift.date} の確定シフト通知です。`,
      detailItems,
      status: "issued",
    });
  },

  async listRollcalls(requester: RequesterLike, filters: RollcallListQuery = {}): Promise<RollcallSummary[]> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const filtered = rollcalls
        .filter((item) => item.tenantId === requester.tenantId)
        .filter((item) => requester.role !== "driver" || item.memberId === requester.memberId)
        .filter((item) => (filters.type ? item.type === filters.type : true))
        .filter((item) => (filters.alertStatus ? item.alertStatus === filters.alertStatus : true))
        .filter((item) => matchesDateRange(item.executedAt, filters.dateFrom, filters.dateTo));
      return filtered.map((item) => mapRollcall(memoryRollcallToRow(item), memoryMemberName(item.memberId)));
    }

    let query = client
      .from("rollcall_records")
      .select("rollcall_id,tenant_id,member_id,type,executed_at,vehicle_number,condition_status,alert_status,created_at,updated_at")
      .eq("tenant_id", requester.tenantId)
      .order("executed_at", { ascending: false });

    if (requester.role === "driver" && requester.memberId) {
      query = query.eq("member_id", requester.memberId);
    }
    if (filters.type) {
      query = query.eq("type", filters.type);
    }
    if (filters.alertStatus) {
      query = query.eq("alert_status", filters.alertStatus);
    }
    if (filters.dateFrom) {
      query = query.gte("executed_at", `${filters.dateFrom}T00:00:00.000Z`);
    }
    if (filters.dateTo) {
      query = query.lte("executed_at", `${filters.dateTo}T23:59:59.999Z`);
    }

    const rows = unwrapMany(await query);
    const namesMap = await getMemberNameMap(client, rows.map((row) => row.member_id));
    return rows.map((row) => mapRollcall(row, namesMap[row.member_id] ?? "未設定"));
  },

  async createRollcall(
    requester: RequesterLike,
    input: CreateRollcallInput,
  ): Promise<RollcallSummary> {
    const memberId = requester.memberId ?? "";
    const alertStatus = input.conditionStatus === "良好" ? "normal" : "alerted";
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const rollcall: MemoryRollcall = {
        rollcallId: `roll_${String(rollcalls.length + 1).padStart(3, "0")}`,
        tenantId: requester.tenantId,
        memberId,
        type: input.type,
        executedAt: input.executedAt,
        vehicleNumber: input.vehicleNumber,
        conditionStatus: input.conditionStatus,
        alertStatus,
      };
      rollcalls.unshift(rollcall);
      const summary = mapRollcall(memoryRollcallToRow(rollcall), memoryMemberName(memberId));
      if (alertStatus === "alerted") {
        await this.createNotification(requester.tenantId, {
          title: "点呼で確認事項があります",
          body: `${memoryMemberName(memberId)} さんの ${input.type} で体調申告「${input.conditionStatus}」がありました。`,
          category: "rollcall",
          targetRole: "admin",
          linkTab: "rollcalls",
        });
      }
      return summary;
    }

    const payload: TableInsert<"rollcall_records"> = {
      tenant_id: requester.tenantId,
      member_id: memberId,
      type: input.type,
      executed_at: input.executedAt,
      vehicle_number: input.vehicleNumber,
      condition_status: input.conditionStatus,
      alert_status: alertStatus,
    };

    const result = await client
      .from("rollcall_records")
      .insert(payload)
      .select("rollcall_id,tenant_id,member_id,type,executed_at,vehicle_number,condition_status,alert_status,created_at,updated_at")
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("点呼作成に失敗しました");
    }

    const namesMap = await getMemberNameMap(client, [memberId]);
    const summary = mapRollcall(row, namesMap[memberId] ?? "未設定");
    if (alertStatus === "alerted") {
      await this.createNotification(requester.tenantId, {
        title: "点呼で確認事項があります",
        body: `${namesMap[memberId] ?? "未設定"} さんの ${input.type} で体調申告「${input.conditionStatus}」がありました。`,
        category: "rollcall",
        targetRole: "admin",
        linkTab: "rollcalls",
      });
    }
    return summary;
  },

  async getRollcallAsset(requester: RequesterLike, rollcallId: string): Promise<RollcallSummary> {
    const rollcalls = await this.listRollcalls(requester, {});
    const rollcall = rollcalls.find((item) => item.rollcallId === rollcallId);
    if (!rollcall) {
      throw new BadRequestException("点呼記録が見つかりません");
    }
    return rollcall;
  },

  async upsertRollcallDocument(requester: RequesterLike, rollcallId: string): Promise<DocumentSummary> {
    const rollcall = await this.getRollcallAsset(requester, rollcallId);
    const member = members.find((item) => item.name === rollcall.memberName && item.tenantId === requester.tenantId);
    const memberId = member?.memberId ?? null;
    const documentDate = rollcall.executedAt.slice(0, 10);
    const title = `${rollcall.memberName} ${documentDate} 点呼記録票`;
    const detailItems: DocumentDetailItem[] = [
      { label: "対象者", value: rollcall.memberName },
      { label: "記録日", value: documentDate },
      { label: "種別", value: rollcall.type },
      { label: "点呼ID", value: rollcall.rollcallId },
      { label: "実施日時", value: rollcall.executedAt },
      { label: "車両番号", value: rollcall.vehicleNumber },
      { label: "体調申告", value: rollcall.conditionStatus },
      { label: "状態", value: rollcall.alertStatus },
    ];

    const existingDocuments = await this.listDocuments(requester, {
      memberId: memberId ?? undefined,
      documentType: "other",
      targetRole: "driver",
    });
    const existing = existingDocuments.find((document) => document.title === title && document.documentDate === documentDate);

    if (existing) {
      return this.updateDocument(requester, existing.documentId, {
        title,
        documentType: "other",
        targetRole: "driver",
        memberId,
        documentDate,
        fileName: `rollcall-${documentDate}-${rollcall.rollcallId}`,
        note: `${rollcall.type} の点呼記録票です。`,
        detailItems,
        status: "issued",
      });
    }

    return this.createDocument(requester.tenantId, {
      title,
      documentType: "other",
      targetRole: "driver",
      memberId,
      documentDate,
      fileName: `rollcall-${documentDate}-${rollcall.rollcallId}`,
      note: `${rollcall.type} の点呼記録票です。`,
      detailItems,
      status: "issued",
    });
  },

  async listReports(requester: RequesterLike, filters: ReportListQuery = {}): Promise<ReportSummary[]> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const filtered = reports
        .filter((item) => item.tenantId === requester.tenantId)
        .filter((item) => requester.role !== "driver" || item.memberId === requester.memberId)
        .filter((item) => (filters.status ? item.status === filters.status : true))
        .filter((item) => (filters.type ? item.type === filters.type : true))
        .filter((item) => matchesDateRange(item.occurredAt, filters.dateFrom, filters.dateTo));
      return filtered.map((item) => mapReport(memoryReportToRow(item), memoryMemberName(item.memberId)));
    }

    let query = client
      .from("reports")
      .select("report_id,tenant_id,member_id,type,title,occurred_at,status,seen_at,created_at,updated_at")
      .eq("tenant_id", requester.tenantId)
      .order("occurred_at", { ascending: false });

    if (requester.role === "driver" && requester.memberId) {
      query = query.eq("member_id", requester.memberId);
    }
    if (filters.status) {
      query = query.eq("status", filters.status);
    }
    if (filters.type) {
      query = query.eq("type", filters.type);
    }
    if (filters.dateFrom) {
      query = query.gte("occurred_at", `${filters.dateFrom}T00:00:00.000Z`);
    }
    if (filters.dateTo) {
      query = query.lte("occurred_at", `${filters.dateTo}T23:59:59.999Z`);
    }

    const rows = unwrapMany(await query);
    const namesMap = await getMemberNameMap(client, rows.map((row) => row.member_id));
    return rows.map((row) => mapReport(row, namesMap[row.member_id] ?? "未設定"));
  },

  async createReport(
    requester: RequesterLike,
    input: CreateReportInput,
  ): Promise<ReportSummary> {
    const memberId = requester.memberId ?? "";
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const report: MemoryReport = {
        reportId: `rep_${String(reports.length + 1).padStart(3, "0")}`,
        tenantId: requester.tenantId,
        memberId,
        type: input.type,
        title: input.title,
        occurredAt: input.occurredAt,
        status: "submitted",
        seenAt: null,
      };
      reports.unshift(report);
      const summary = mapReport(memoryReportToRow(report), memoryMemberName(memberId));
      await this.createNotification(requester.tenantId, {
        title: "新しい報告が提出されました",
        body: `${memoryMemberName(memberId)} さんから「${input.title}」が提出されました。`,
        category: "report",
        targetRole: "admin",
        linkTab: "reports",
      });
      return summary;
    }

    const payload: TableInsert<"reports"> = {
      tenant_id: requester.tenantId,
      member_id: memberId,
      type: input.type,
      title: input.title,
      occurred_at: input.occurredAt,
      status: "submitted",
      seen_at: null,
    };

    const result = await client
      .from("reports")
      .insert(payload)
      .select("report_id,tenant_id,member_id,type,title,occurred_at,status,seen_at,created_at,updated_at")
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("報告作成に失敗しました");
    }

    const namesMap = await getMemberNameMap(client, [memberId]);
    const summary = mapReport(row, namesMap[memberId] ?? "未設定");
    await this.createNotification(requester.tenantId, {
      title: "新しい報告が提出されました",
      body: `${namesMap[memberId] ?? "未設定"} さんから「${input.title}」が提出されました。`,
      category: "report",
      targetRole: "admin",
      linkTab: "reports",
    });
    return summary;
  },

  async getReportAsset(requester: RequesterLike, reportId: string): Promise<ReportSummary> {
    const reports = await this.listReports(requester, {});
    const report = reports.find((item) => item.reportId === reportId);
    if (!report) {
      throw new BadRequestException("報告が見つかりません");
    }
    return report;
  },

  async upsertReportDocument(requester: RequesterLike, reportId: string): Promise<DocumentSummary> {
    const report = await this.getReportAsset(requester, reportId);
    const member = members.find((item) => item.name === report.memberName && item.tenantId === requester.tenantId);
    const memberId = member?.memberId ?? null;
    const documentDate = report.occurredAt.slice(0, 10);
    const title = `${report.memberName} ${report.title} 報告控え`;
    const detailItems: DocumentDetailItem[] = [
      { label: "対象者", value: report.memberName },
      { label: "記録日", value: documentDate },
      { label: "種別", value: report.type },
      { label: "件名", value: report.title },
      { label: "報告ID", value: report.reportId },
      { label: "発生日時", value: report.occurredAt },
      { label: "状態", value: report.status },
    ];

    const existingDocuments = await this.listDocuments(requester, {
      memberId: memberId ?? undefined,
      documentType: "other",
      targetRole: "driver",
    });
    const existing = existingDocuments.find((document) => document.title === title && document.documentDate === documentDate);

    if (existing) {
      return this.updateDocument(requester, existing.documentId, {
        title,
        documentType: "other",
        targetRole: "driver",
        memberId,
        documentDate,
        fileName: `report-${documentDate}-${report.reportId}`,
        note: `${report.type} の提出控えです。`,
        detailItems,
        status: "issued",
      });
    }

    return this.createDocument(requester.tenantId, {
      title,
      documentType: "other",
      targetRole: "driver",
      memberId,
      documentDate,
      fileName: `report-${documentDate}-${report.reportId}`,
      note: `${report.type} の提出控えです。`,
      detailItems,
      status: "issued",
    });
  },

  async updateReport(
    tenantId: string,
    reportId: string,
    input: Partial<{ status: string; seen_at: string | null; title: string; type: string }>,
  ): Promise<ReportSummary> {
    const client = getSupabaseAdminClient();
    if (!isSupabaseEnabled(client)) {
      const report = reports.find((item) => item.reportId === reportId && item.tenantId === tenantId);
      if (!report) {
        throw new BadRequestException("報告が見つかりません");
      }

      if (input.status !== undefined) report.status = input.status as MemoryReport["status"];
      if (input.seen_at !== undefined) report.seenAt = input.seen_at;
      if (input.title !== undefined) report.title = input.title;
      if (input.type !== undefined) report.type = input.type;

      const summary = mapReport(memoryReportToRow(report), memoryMemberName(report.memberId));
      if (input.status !== undefined) {
        await this.createNotification(tenantId, {
          title: "報告ステータスが更新されました",
          body: `報告「${report.title}」が ${input.status} に更新されました。`,
          category: "report",
          targetRole: "driver",
          memberId: report.memberId,
          linkTab: "driver",
        });
      }
      return summary;
    }

    const payload: TableUpdate<"reports"> = {};
    if (input.status !== undefined) payload.status = input.status;
    if (input.seen_at !== undefined) payload.seen_at = input.seen_at;
    if (input.title !== undefined) payload.title = input.title;
    if (input.type !== undefined) payload.type = input.type;

    const result = await client
      .from("reports")
      .update(payload)
      .eq("tenant_id", tenantId)
      .eq("report_id", reportId)
      .select("report_id,tenant_id,member_id,type,title,occurred_at,status,seen_at,created_at,updated_at")
      .single();
    const row = unwrapSingle(result);
    if (!row) {
      throw new BadRequestException("報告が見つかりません");
    }

    const namesMap = await getMemberNameMap(client, [row.member_id]);
    const summary = mapReport(row, namesMap[row.member_id] ?? "未設定");
    if (input.status !== undefined) {
      await this.createNotification(tenantId, {
        title: "報告ステータスが更新されました",
        body: `報告「${row.title}」が ${input.status} に更新されました。`,
        category: "report",
        targetRole: "driver",
        memberId: row.member_id,
        linkTab: "driver",
      });
    }
    return summary;
  },
};
