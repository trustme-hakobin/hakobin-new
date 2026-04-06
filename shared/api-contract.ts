export type Role = "admin" | "driver";
export type BackendRole = "platform_operator" | "admin" | "driver";

export type FeatureFlags = {
  companyTab: boolean;
};

export type AuthProfile = {
  accountId: string;
  tenantId: string;
  role: BackendRole;
  roles: BackendRole[];
  memberId: string | null;
  name: string;
  companyName: string;
  featureFlags: FeatureFlags;
};

export type DashboardSummary = {
  overdueTasks: number;
  pendingShiftRequests: number;
  unreadReports: number;
  unreadNotifications: number;
  pendingPayrolls: number;
  pendingDocuments: number;
  expiringVehicles: number;
  activeDrivers: number;
};

export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "high" | "medium" | "low";

export type Task = {
  taskId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  assigneeNames: string[];
};

export type VehicleStatus = "active" | "scheduled_for_retirement" | "retired";

export type Vehicle = {
  vehicleId: string;
  plateNumber: string;
  carName: string;
  status: VehicleStatus;
  inspectionExpiry: string;
  insuranceExpiry: string;
};

export type CreateVehicleInput = {
  plateNumber: string;
  carName: string;
  status?: VehicleStatus;
  inspectionExpiry?: string;
  insuranceExpiry?: string;
};

export type UpdateVehicleInput = {
  plateNumber?: string;
  carName?: string;
  status?: VehicleStatus;
  inspectionExpiry?: string;
  insuranceExpiry?: string;
};

export type EmploymentStatus = "active" | "inactive";

export type Member = {
  memberId: string;
  name: string;
  officeNames: string[];
  position: string;
  contractEmploymentType: string;
  contractCategory: string;
  contractCompensationType: string;
  licenseExpiry: string;
  employmentStatus: EmploymentStatus;
};

export type CreateMemberInput = {
  name: string;
  officeNames?: string[];
  position?: string;
  contractEmploymentType?: string;
  contractCategory?: string;
  contractCompensationType?: string;
  licenseExpiry?: string;
  employmentStatus?: EmploymentStatus;
};

export type UpdateMemberInput = {
  name?: string;
  officeNames?: string[];
  position?: string;
  contractEmploymentType?: string;
  contractCategory?: string;
  contractCompensationType?: string;
  licenseExpiry?: string;
  employmentStatus?: EmploymentStatus;
};

export type ShiftItem = {
  confirmedShiftId: string;
  memberName: string;
  date: string;
  shiftType: string;
  courseName: string;
  memo: string;
};

export type ShiftRequestStatus = "requested" | "approved" | "rejected";

export type ShiftRequestItem = {
  requestId: string;
  memberName: string;
  date: string;
  shiftType: string;
  status: ShiftRequestStatus;
  memo: string;
};

export type ShiftBundle = {
  shiftRequests: ShiftRequestItem[];
  confirmedShifts: ShiftItem[];
};

export type RollcallType = "業務前点呼" | "業務後点呼" | "日常点検";
export type RollcallAlertStatus = "normal" | "alerted" | "resolved";

export type Rollcall = {
  rollcallId: string;
  memberName: string;
  type: RollcallType;
  executedAt: string;
  alertStatus: RollcallAlertStatus;
  conditionStatus: string;
  vehicleNumber: string;
};

export type ReportStatus = "submitted" | "reviewed" | "closed";

export type Report = {
  reportId: string;
  memberName: string;
  type: string;
  title: string;
  occurredAt: string;
  status: ReportStatus;
  seenAt: string | null;
};

export type NotificationCategory = "task" | "shift" | "report" | "rollcall" | "system";
export type NotificationTargetRole = "admin" | "driver";

export type Notification = {
  notificationId: string;
  title: string;
  body: string;
  category: NotificationCategory;
  targetRole: NotificationTargetRole;
  memberId: string | null;
  linkTab: string | null;
  createdAt: string;
  readAt: string | null;
};

export type PayrollStatus = "draft" | "sent" | "confirmed" | "paid";

export type Payroll = {
  payrollId: string;
  memberId: string;
  memberName: string;
  payrollMonth: string;
  baseAmount: number;
  allowanceAmount: number;
  deductionAmount: number;
  netAmount: number;
  status: PayrollStatus;
  note: string;
  sentAt: string | null;
  confirmedAt: string | null;
  paidAt: string | null;
};

export type DocumentType = "contract" | "invoice" | "payroll_statement" | "notice" | "other";
export type DocumentStatus = "draft" | "issued" | "acknowledged" | "archived";
export type DocumentTargetRole = "admin" | "driver";

export type DocumentDetailItem = {
  label: string;
  value: string;
};

export type Document = {
  documentId: string;
  title: string;
  documentType: DocumentType;
  targetRole: DocumentTargetRole;
  memberId: string | null;
  memberName: string | null;
  documentDate: string;
  fileName: string;
  downloadUrl: string | null;
  status: DocumentStatus;
  note: string;
  detailItems: DocumentDetailItem[];
  issuedAt: string | null;
  acknowledgedAt: string | null;
};

export type CompanyInvoiceSettings = {
  numberPrefix: string;
  taxRatePercent: number;
  dueDay: string;
  dueMonthOffset: number;
};

export type CompanyDocumentTextSettings = {
  headerNote: string;
  contractIntro: string;
  contractClosingNote: string;
  contractTitleTemplate: string;
  contractPeriodMonths: number;
  contractOfficeOptions: string[];
  contractEmploymentOptions: string[];
  contractCompensationOptions: string[];
  contractDefaultBody: string;
  invoiceIntro: string;
  invoiceClosingNote: string;
  payrollIntro: string;
  payrollClosingNote: string;
  noticeIntro: string;
  noticeClosingNote: string;
  noticeDefaultBody: string;
  reportIntro: string;
  reportClosingNote: string;
  reportDefaultBody: string;
  rollcallIntro: string;
  rollcallClosingNote: string;
  rollcallDefaultBody: string;
  otherIntro: string;
  otherClosingNote: string;
  otherDefaultBody: string;
  issuerSignatureNote: string;
  recipientSignatureNote: string;
};

export type CompanySettings = {
  companyName: string;
  invoiceRules: CompanyInvoiceSettings;
  documentTexts: CompanyDocumentTextSettings;
};

export type UpdateCompanySettingsInput = {
  companyName?: string;
  invoiceRules?: Partial<CompanyInvoiceSettings>;
  documentTexts?: Partial<CompanyDocumentTextSettings>;
};

export type AppSnapshot = {
  summary: DashboardSummary;
  tasks: Task[];
  vehicles: Vehicle[];
  members: Member[];
  confirmedShifts: ShiftItem[];
  shiftRequests: ShiftRequestItem[];
  rollcalls: Rollcall[];
  reports: Report[];
  notifications: Notification[];
  payrolls: Payroll[];
  documents: Document[];
};

export type CreateTaskInput = {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string;
  assigneeMemberIds?: string[];
};

export type UpdateTaskInput = {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string;
  assigneeMemberIds?: string[];
};

export type TaskListQuery = {
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeMemberId?: string;
  dueDateFrom?: string;
  dueDateTo?: string;
};

export type CreateShiftRequestInput = {
  date: string;
  shiftType: string;
  memo?: string;
};

export type ShiftListQuery = {
  memberId?: string;
  dateFrom?: string;
  dateTo?: string;
  requestStatus?: ShiftRequestStatus;
};

export type ReviewShiftRequestInput = {
  status: Extract<ShiftRequestStatus, "approved" | "rejected">;
};

export type CreateConfirmedShiftInput = {
  memberId: string;
  date: string;
  shiftType: string;
  courseName?: string;
  memo?: string;
};

export type CreateRollcallInput = {
  type: RollcallType;
  executedAt: string;
  vehicleNumber: string;
  conditionStatus: string;
};

export type RollcallListQuery = {
  type?: RollcallType;
  alertStatus?: RollcallAlertStatus;
  dateFrom?: string;
  dateTo?: string;
};

export type CreateReportInput = {
  type: string;
  title: string;
  occurredAt: string;
};

export type ReportListQuery = {
  status?: ReportStatus;
  type?: string;
  dateFrom?: string;
  dateTo?: string;
};

export type UpdateReportInput = {
  status?: ReportStatus;
  seenAt?: string | null;
};

export type NotificationListQuery = {
  category?: NotificationCategory;
  unreadOnly?: boolean;
};

export type CreateNotificationInput = {
  title: string;
  body: string;
  category?: NotificationCategory;
  targetRole: NotificationTargetRole;
  memberId?: string | null;
  linkTab?: string | null;
};

export type UpdateNotificationInput = {
  readAt?: string | null;
};

export type PayrollListQuery = {
  memberId?: string;
  payrollMonth?: string;
  status?: PayrollStatus;
};

export type CreatePayrollInput = {
  memberId: string;
  payrollMonth: string;
  baseAmount: number;
  allowanceAmount?: number;
  deductionAmount?: number;
  note?: string;
  status?: PayrollStatus;
};

export type UpdatePayrollInput = {
  payrollMonth?: string;
  baseAmount?: number;
  allowanceAmount?: number;
  deductionAmount?: number;
  note?: string;
  status?: PayrollStatus;
};

export type DocumentListQuery = {
  memberId?: string;
  documentType?: DocumentType;
  status?: DocumentStatus;
  targetRole?: DocumentTargetRole;
};

export type CreateDocumentInput = {
  title: string;
  documentType: DocumentType;
  targetRole: DocumentTargetRole;
  memberId?: string | null;
  documentDate: string;
  fileName: string;
  downloadUrl?: string | null;
  note?: string;
  detailItems?: DocumentDetailItem[];
  status?: DocumentStatus;
};

export type UpdateDocumentInput = {
  title?: string;
  documentType?: DocumentType;
  targetRole?: DocumentTargetRole;
  memberId?: string | null;
  documentDate?: string;
  fileName?: string;
  downloadUrl?: string | null;
  note?: string;
  detailItems?: DocumentDetailItem[];
  status?: DocumentStatus;
};

export type MemberListQuery = {
  memberId?: string;
  employmentStatus?: EmploymentStatus;
  officeName?: string;
};

export type VehicleListQuery = {
  status?: VehicleStatus;
};

export type ApiMeta = {
  requestId: string;
  timestamp: string;
};

export type ApiListMeta = ApiMeta & {
  page: number;
  limit: number;
  total: number;
};

export type ApiEnvelope<T> = {
  data: T;
  meta: ApiMeta | ApiListMeta;
};

export type ApiError = {
  code: string;
  message: string;
  details?: string[];
  status: number;
  path: string;
};

export type ApiErrorEnvelope = {
  error: ApiError;
  meta: ApiMeta;
};
