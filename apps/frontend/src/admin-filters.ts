import type {
  DocumentListQuery,
  DocumentStatus,
  DocumentTargetRole,
  DocumentType,
  EmploymentStatus,
  MemberListQuery,
  NotificationCategory,
  NotificationListQuery,
  PayrollListQuery,
  PayrollStatus,
  ReportListQuery,
  ReportStatus,
  RollcallAlertStatus,
  RollcallListQuery,
  RollcallType,
  ShiftListQuery,
  ShiftRequestStatus,
  TaskListQuery,
  TaskPriority,
  TaskStatus,
  VehicleListQuery,
  VehicleStatus,
} from "./types";

export type AdminScreenKey =
  | "dashboard"
  | "company"
  | "tasks"
  | "shifts"
  | "rollcalls"
  | "vehicles"
  | "members"
  | "reports"
  | "notifications"
  | "payrolls"
  | "documents";

export type AdminFilters = {
  tasks: TaskListQuery;
  shifts: ShiftListQuery;
  rollcalls: RollcallListQuery;
  vehicles: VehicleListQuery;
  members: MemberListQuery;
  reports: ReportListQuery;
  notifications: NotificationListQuery;
  payrolls: PayrollListQuery;
  documents: DocumentListQuery;
};

export type AdminUiState = {
  activeKey: AdminScreenKey;
  filters: AdminFilters;
};

export const emptyAdminFilters: AdminFilters = {
  tasks: {},
  shifts: {},
  rollcalls: {},
  vehicles: {},
  members: {},
  reports: {},
  notifications: {},
  payrolls: {},
  documents: {},
};

export const adminUiStorageKey = "hakobin.admin-ui-state.v1";

const adminScreenKeys = new Set<AdminScreenKey>([
  "dashboard",
  "company",
  "tasks",
  "shifts",
  "rollcalls",
  "vehicles",
  "members",
  "reports",
  "notifications",
  "payrolls",
  "documents",
]);
const taskStatuses = new Set<TaskStatus>(["todo", "in_progress", "done"]);
const taskPriorities = new Set<TaskPriority>(["high", "medium", "low"]);
const shiftRequestStatuses = new Set<ShiftRequestStatus>(["requested", "approved", "rejected"]);
const rollcallTypes = new Set<RollcallType>(["業務前点呼", "業務後点呼", "日常点検"]);
const rollcallAlertStatuses = new Set<RollcallAlertStatus>(["normal", "alerted", "resolved"]);
const vehicleStatuses = new Set<VehicleStatus>(["active", "scheduled_for_retirement", "retired"]);
const employmentStatuses = new Set<EmploymentStatus>(["active", "inactive"]);
const reportStatuses = new Set<ReportStatus>(["submitted", "reviewed", "closed"]);
const notificationCategories = new Set<NotificationCategory>(["task", "shift", "report", "rollcall", "system"]);
const payrollStatuses = new Set<PayrollStatus>(["draft", "sent", "confirmed", "paid"]);
const documentTypes = new Set<DocumentType>(["contract", "invoice", "payroll_statement", "notice", "other"]);
const documentStatuses = new Set<DocumentStatus>(["draft", "issued", "acknowledged", "archived"]);
const documentTargetRoles = new Set<DocumentTargetRole>(["admin", "driver"]);

function setIfPresent(params: URLSearchParams, key: string, value: string | boolean | undefined) {
  if (value !== undefined && value !== "") {
    params.set(key, String(value));
  }
}

function parseEnumValue<T extends string>(value: string | null, allowed: Set<T>): T | undefined {
  return value && allowed.has(value as T) ? (value as T) : undefined;
}

export function parseAdminSearch(search: string): { activeKey: AdminScreenKey; filters: AdminFilters } {
  const params = new URLSearchParams(search);
  const tab = params.get("tab");
  const activeKey = tab && adminScreenKeys.has(tab as AdminScreenKey) ? (tab as AdminScreenKey) : "dashboard";

  return {
    activeKey,
    filters: {
      tasks: {
        status: parseEnumValue(params.get("tasksStatus"), taskStatuses),
        priority: parseEnumValue(params.get("tasksPriority"), taskPriorities),
        assigneeMemberId: params.get("tasksAssigneeMemberId") ?? undefined,
        dueDateFrom: params.get("tasksDueDateFrom") ?? undefined,
        dueDateTo: params.get("tasksDueDateTo") ?? undefined,
      },
      shifts: {
        memberId: params.get("shiftsMemberId") ?? undefined,
        dateFrom: params.get("shiftsDateFrom") ?? undefined,
        dateTo: params.get("shiftsDateTo") ?? undefined,
        requestStatus: parseEnumValue(params.get("shiftsRequestStatus"), shiftRequestStatuses),
      },
      rollcalls: {
        type: parseEnumValue(params.get("rollcallsType"), rollcallTypes),
        alertStatus: parseEnumValue(params.get("rollcallsAlertStatus"), rollcallAlertStatuses),
        dateFrom: params.get("rollcallsDateFrom") ?? undefined,
        dateTo: params.get("rollcallsDateTo") ?? undefined,
      },
      vehicles: {
        status: parseEnumValue(params.get("vehiclesStatus"), vehicleStatuses),
      },
      members: {
        memberId: params.get("membersMemberId") ?? undefined,
        employmentStatus: parseEnumValue(params.get("membersEmploymentStatus"), employmentStatuses),
        officeName: params.get("membersOfficeName") ?? undefined,
      },
      reports: {
        status: parseEnumValue(params.get("reportsStatus"), reportStatuses),
        type: params.get("reportsType") ?? undefined,
        dateFrom: params.get("reportsDateFrom") ?? undefined,
        dateTo: params.get("reportsDateTo") ?? undefined,
      },
      notifications: {
        category: parseEnumValue(params.get("notificationsCategory"), notificationCategories),
        unreadOnly: params.get("notificationsUnreadOnly") === "true" ? true : undefined,
      },
      payrolls: {
        memberId: params.get("payrollsMemberId") ?? undefined,
        payrollMonth: params.get("payrollsPayrollMonth") ?? undefined,
        status: parseEnumValue(params.get("payrollsStatus"), payrollStatuses),
      },
      documents: {
        memberId: params.get("documentsMemberId") ?? undefined,
        documentType: parseEnumValue(params.get("documentsDocumentType"), documentTypes),
        status: parseEnumValue(params.get("documentsStatus"), documentStatuses),
        targetRole: parseEnumValue(params.get("documentsTargetRole"), documentTargetRoles),
      },
    },
  };
}

export function parseAdminStorage(raw: string | null): AdminUiState | null {
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as { activeKey?: string; filters?: Record<string, unknown> } | null;
    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const activeKey =
      parsed.activeKey && adminScreenKeys.has(parsed.activeKey as AdminScreenKey)
        ? (parsed.activeKey as AdminScreenKey)
        : "dashboard";

    return {
      activeKey,
      filters: {
        ...emptyAdminFilters,
        ...(parsed.filters && typeof parsed.filters === "object" ? (parsed.filters as Partial<AdminFilters>) : {}),
      },
    };
  } catch {
    return null;
  }
}

export function resolveAdminUiState(search: string, storageRaw: string | null): AdminUiState {
  const hasSearch = new URLSearchParams(search).toString().length > 0;
  if (hasSearch) {
    return parseAdminSearch(search);
  }

  return parseAdminStorage(storageRaw) ?? {
    activeKey: "dashboard",
    filters: emptyAdminFilters,
  };
}

export function buildAdminSearch(activeKey: AdminScreenKey, filters: AdminFilters) {
  const params = new URLSearchParams();
  params.set("tab", activeKey);

  setIfPresent(params, "tasksStatus", filters.tasks.status);
  setIfPresent(params, "tasksPriority", filters.tasks.priority);
  setIfPresent(params, "tasksAssigneeMemberId", filters.tasks.assigneeMemberId);
  setIfPresent(params, "tasksDueDateFrom", filters.tasks.dueDateFrom);
  setIfPresent(params, "tasksDueDateTo", filters.tasks.dueDateTo);

  setIfPresent(params, "shiftsMemberId", filters.shifts.memberId);
  setIfPresent(params, "shiftsDateFrom", filters.shifts.dateFrom);
  setIfPresent(params, "shiftsDateTo", filters.shifts.dateTo);
  setIfPresent(params, "shiftsRequestStatus", filters.shifts.requestStatus);

  setIfPresent(params, "rollcallsType", filters.rollcalls.type);
  setIfPresent(params, "rollcallsAlertStatus", filters.rollcalls.alertStatus);
  setIfPresent(params, "rollcallsDateFrom", filters.rollcalls.dateFrom);
  setIfPresent(params, "rollcallsDateTo", filters.rollcalls.dateTo);

  setIfPresent(params, "vehiclesStatus", filters.vehicles.status);

  setIfPresent(params, "membersMemberId", filters.members.memberId);
  setIfPresent(params, "membersEmploymentStatus", filters.members.employmentStatus);
  setIfPresent(params, "membersOfficeName", filters.members.officeName);

  setIfPresent(params, "reportsStatus", filters.reports.status);
  setIfPresent(params, "reportsType", filters.reports.type);
  setIfPresent(params, "reportsDateFrom", filters.reports.dateFrom);
  setIfPresent(params, "reportsDateTo", filters.reports.dateTo);

  setIfPresent(params, "notificationsCategory", filters.notifications.category);
  setIfPresent(params, "notificationsUnreadOnly", filters.notifications.unreadOnly);

  setIfPresent(params, "payrollsMemberId", filters.payrolls.memberId);
  setIfPresent(params, "payrollsPayrollMonth", filters.payrolls.payrollMonth);
  setIfPresent(params, "payrollsStatus", filters.payrolls.status);

  setIfPresent(params, "documentsMemberId", filters.documents.memberId);
  setIfPresent(params, "documentsDocumentType", filters.documents.documentType);
  setIfPresent(params, "documentsStatus", filters.documents.status);
  setIfPresent(params, "documentsTargetRole", filters.documents.targetRole);

  return params.toString();
}

export function appendQuery(path: string, query: Record<string, string | boolean | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value) {
      params.set(key, String(value));
    }
  }

  const search = params.toString();
  return search ? `${path}?${search}` : path;
}
