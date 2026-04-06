import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from "firebase/auth";
import {
  adminUiStorageKey,
  appendQuery,
  buildAdminSearch,
  emptyAdminFilters,
  resolveAdminUiState,
  type AdminFilters,
  type AdminScreenKey,
} from "./admin-filters";
import { openDocumentPreview, openDocumentPrintPreview, openFile, requestJson } from "./api";
import { Sidebar } from "./components/Sidebar";
import { getFirebaseAuthInstance, isFirebaseEnabled } from "./firebase";
import { fallbackSnapshot } from "./mock/data";
import { AdminDashboardScreen } from "./screens/AdminDashboardScreen";
import { CompanySettingsScreen } from "./screens/CompanySettingsScreen";
import { DocumentsScreen } from "./screens/DocumentsScreen";
import { DriverHomeScreen } from "./screens/DriverHomeScreen";
import { LoginScreen } from "./screens/LoginScreen";
import { MembersScreen } from "./screens/MembersScreen";
import { NotificationsScreen } from "./screens/NotificationsScreen";
import { PayrollsScreen } from "./screens/PayrollsScreen";
import { ReportsScreen } from "./screens/ReportsScreen";
import { RollcallsScreen } from "./screens/RollcallsScreen";
import { ShiftsScreen } from "./screens/ShiftsScreen";
import { TasksScreen } from "./screens/TasksScreen";
import { useDebouncedValue } from "./use-debounced-value";
import { VehiclesScreen } from "./screens/VehiclesScreen";
import type {
  AppSnapshot,
  AuthProfile,
  CompanySettings,
  CreateDocumentInput,
  CreateMemberInput,
  CreateNotificationInput,
  CreatePayrollInput,
  CreateVehicleInput,
  DashboardSummary,
  Document,
  DocumentListQuery,
  Member,
  MemberListQuery,
  Notification,
  NotificationListQuery,
  Payroll,
  PayrollListQuery,
  Report,
  ReportListQuery,
  Role,
  Rollcall,
  RollcallListQuery,
  ShiftItem,
  ShiftListQuery,
  ShiftRequestItem,
  Task,
  TaskListQuery,
  UpdateCompanySettingsInput,
  UpdateDocumentInput,
  UpdateMemberInput,
  UpdateNotificationInput,
  UpdatePayrollInput,
  UpdateVehicleInput,
  Vehicle,
  VehicleListQuery,
} from "./types";

const adminItems = [
  { key: "dashboard", label: "ダッシュボード" },
  { key: "company", label: "会社設定" },
  { key: "tasks", label: "タスク管理" },
  { key: "shifts", label: "シフト管理" },
  { key: "rollcalls", label: "点呼管理" },
  { key: "vehicles", label: "車両管理" },
  { key: "members", label: "ドライバー管理" },
  { key: "reports", label: "報告管理" },
  { key: "notifications", label: "通知" },
  { key: "payrolls", label: "給与管理" },
  { key: "documents", label: "書類管理" },
];

const firebaseEnabled = isFirebaseEnabled();

function toUiRole(profile: AuthProfile | null, fallbackRole: Role) {
  if (!profile) {
    return fallbackRole;
  }

  return profile.role === "driver" ? "driver" : "admin";
}

function App() {
  const initialAdminUiState =
    typeof window === "undefined"
      ? { activeKey: "dashboard" as AdminScreenKey, filters: emptyAdminFilters }
      : resolveAdminUiState(window.location.search, window.localStorage.getItem(adminUiStorageKey));
  const [role, setRole] = useState<Role>("admin");
  const [activeKey, setActiveKey] = useState<AdminScreenKey>(initialAdminUiState.activeKey);
  const [adminFilters, setAdminFilters] = useState<AdminFilters>(initialAdminUiState.filters);
  const [snapshot, setSnapshot] = useState<AppSnapshot>(fallbackSnapshot);
  const [companySettings, setCompanySettings] = useState<CompanySettings | null>(null);
  const [sourceLabel, setSourceLabel] = useState("fallback");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(!firebaseEnabled);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [authProfile, setAuthProfile] = useState<AuthProfile | null>(null);

  const effectiveRole = toUiRole(authProfile, role);
  const debouncedAdminFilters = useDebouncedValue(adminFilters, 350);
  const visibleAdminItems =
    authProfile?.featureFlags.companyTab === false
      ? adminItems.filter((item) => item.key !== "company")
      : adminItems;

  function updateAdminFilters<Key extends keyof AdminFilters>(key: Key, next: AdminFilters[Key]) {
    setAdminFilters((current) => ({ ...current, [key]: next }));
  }

  async function loadSnapshot(currentRole: Role, currentToken: string | null, currentFilters: AdminFilters) {
    if (currentRole === "admin") {
      const [summary, companySettingsResponse, tasks, vehicles, members, shifts, rollcalls, reports, notifications, payrolls, documents] = await Promise.all([
        requestJson<DashboardSummary>("/api/v1/dashboard/summary", currentRole, { accessToken: currentToken }),
        requestJson<CompanySettings>("/api/v1/company-settings", currentRole, { accessToken: currentToken }),
        requestJson<Task[]>(appendQuery("/api/v1/tasks", currentFilters.tasks), currentRole, { accessToken: currentToken }),
        requestJson<Vehicle[]>(appendQuery("/api/v1/vehicles", currentFilters.vehicles), currentRole, { accessToken: currentToken }),
        requestJson<Member[]>(appendQuery("/api/v1/members", currentFilters.members), currentRole, { accessToken: currentToken }),
        requestJson<{ confirmedShifts: ShiftItem[]; shiftRequests: ShiftRequestItem[] }>(
          appendQuery("/api/v1/shifts", currentFilters.shifts),
          currentRole,
          {
          accessToken: currentToken,
          },
        ),
        requestJson<Rollcall[]>(appendQuery("/api/v1/rollcalls", currentFilters.rollcalls), currentRole, { accessToken: currentToken }),
        requestJson<Report[]>(appendQuery("/api/v1/reports", currentFilters.reports), currentRole, { accessToken: currentToken }),
        requestJson<Notification[]>(
          appendQuery("/api/v1/notifications", currentFilters.notifications),
          currentRole,
          { accessToken: currentToken },
        ),
        requestJson<Payroll[]>(appendQuery("/api/v1/payrolls", currentFilters.payrolls), currentRole, { accessToken: currentToken }),
        requestJson<Document[]>(appendQuery("/api/v1/documents", currentFilters.documents), currentRole, { accessToken: currentToken }),
      ]);

      setSnapshot({
        summary,
        tasks,
        vehicles,
        members,
        confirmedShifts: shifts.confirmedShifts,
        shiftRequests: shifts.shiftRequests,
        rollcalls,
        reports,
        notifications,
        payrolls,
        documents,
      });
      setCompanySettings(companySettingsResponse);
      setSourceLabel("api");
      return;
    }

    const [tasks, shifts, rollcalls, reports, notifications, payrolls, documents] = await Promise.all([
      requestJson<Task[]>("/api/v1/tasks", currentRole, { accessToken: currentToken }),
      requestJson<{ confirmedShifts: ShiftItem[]; shiftRequests: ShiftRequestItem[] }>("/api/v1/shifts", currentRole, {
        accessToken: currentToken,
      }),
      requestJson<Rollcall[]>("/api/v1/rollcalls", currentRole, { accessToken: currentToken }),
      requestJson<Report[]>("/api/v1/reports", currentRole, { accessToken: currentToken }),
      requestJson<Notification[]>("/api/v1/notifications", currentRole, { accessToken: currentToken }),
      requestJson<Payroll[]>("/api/v1/payrolls", currentRole, { accessToken: currentToken }),
      requestJson<Document[]>("/api/v1/documents", currentRole, { accessToken: currentToken }),
    ]);

    setSnapshot({
      ...fallbackSnapshot,
      tasks,
      confirmedShifts: shifts.confirmedShifts,
      shiftRequests: shifts.shiftRequests,
      rollcalls,
      reports,
      notifications,
      payrolls,
      documents,
    });
    setCompanySettings(null);
    setSourceLabel("api");
  }

  async function runMutation(successMessage: string, execute: () => Promise<void>) {
    setIsSubmitting(true);
    setError(null);
    setNotice(null);

    try {
      await execute();
      await loadSnapshot(effectiveRole, accessToken, adminFilters);
      setNotice(successMessage);
    } catch (mutationError) {
      setError(mutationError instanceof Error ? mutationError.message : "更新に失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  }

  useEffect(() => {
    if (!firebaseEnabled) {
      return;
    }

    const auth = getFirebaseAuthInstance();
    if (!auth) {
      setAuthReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);
      setNotice(null);
      if (!user) {
        setAccessToken(null);
        setAuthProfile(null);
        return;
      }

      const token = await user.getIdToken();
      setAccessToken(token);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!firebaseEnabled || !accessToken) {
      return;
    }

    let cancelled = false;

    async function syncProfile() {
      try {
        const profile = await requestJson<AuthProfile>("/api/v1/auth/me", "admin", { accessToken });
        if (!cancelled) {
          setAuthProfile(profile);
          setRole(profile.role === "driver" ? "driver" : "admin");
        }
      } catch (profileError) {
        if (!cancelled) {
          setError(profileError instanceof Error ? profileError.message : "認証プロフィール取得に失敗しました");
        }
      }
    }

    void syncProfile();

    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const syncFromLocation = () => {
      const next = resolveAdminUiState(window.location.search, window.localStorage.getItem(adminUiStorageKey));
      setActiveKey(next.activeKey);
      setAdminFilters(next.filters);
    };

    window.addEventListener("popstate", syncFromLocation);
    return () => window.removeEventListener("popstate", syncFromLocation);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || effectiveRole !== "admin") {
      return;
    }

    const search = buildAdminSearch(activeKey, debouncedAdminFilters);
    const nextUrl = `${window.location.pathname}?${search}`;
    window.history.replaceState(null, "", nextUrl);
    window.localStorage.setItem(
      adminUiStorageKey,
      JSON.stringify({
        activeKey,
        filters: debouncedAdminFilters,
      }),
    );
  }, [activeKey, debouncedAdminFilters, effectiveRole]);

  useEffect(() => {
    if (firebaseEnabled && !accessToken) {
      return;
    }

    let cancelled = false;

    async function syncSnapshot() {
      try {
        await loadSnapshot(effectiveRole, accessToken, debouncedAdminFilters);
      } catch {
        if (!cancelled) {
          setSnapshot(fallbackSnapshot);
          setSourceLabel("fallback");
        }
      }
    }

    void syncSnapshot();

    return () => {
      cancelled = true;
    };
  }, [effectiveRole, accessToken, debouncedAdminFilters]);

  async function handleSignIn(input: { email: string; password: string }) {
    const auth = getFirebaseAuthInstance();
    if (!auth) {
      setError("Firebase 設定が未投入です");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, input.email, input.password);
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : "ログインに失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSignOut() {
    const auth = getFirebaseAuthInstance();
    if (!auth) {
      return;
    }
    await signOut(auth);
    setSnapshot(fallbackSnapshot);
    setSourceLabel("fallback");
  }

  async function handleCreateTask(input: {
    title: string;
    description: string;
    dueDate: string;
    priority: "high" | "medium" | "low";
    assigneeMemberIds: string[];
  }) {
    await runMutation("タスクを登録しました", async () => {
      await requestJson("/api/v1/tasks", "admin", {
        accessToken,
        method: "POST",
        body: input,
      });
    });
  }

  async function handleUpdateTaskStatus(taskId: string, status: Task["status"]) {
    await runMutation("タスク状態を更新しました", async () => {
      await requestJson(`/api/v1/tasks/${taskId}`, effectiveRole, {
        accessToken,
        method: "PATCH",
        body: { status },
      });
    });
  }

  async function handleReviewShiftRequest(requestId: string, status: ShiftRequestItem["status"]) {
    await runMutation("シフト希望を更新しました", async () => {
      await requestJson(`/api/v1/shift-requests/${requestId}`, "admin", {
        accessToken,
        method: "PATCH",
        body: { status },
      });
    });
  }

  async function handleCreateConfirmedShift(input: {
    memberId: string;
    date: string;
    shiftType: string;
    courseName: string;
    memo: string;
  }) {
    await runMutation("確定シフトを登録しました", async () => {
      await requestJson("/api/v1/confirmed-shifts", "admin", {
        accessToken,
        method: "POST",
        body: input,
      });
    });
  }

  async function handleUpdateReport(reportId: string, input: Partial<Report>) {
    await runMutation("報告ステータスを更新しました", async () => {
      await requestJson(`/api/v1/reports/${reportId}`, "admin", {
        accessToken,
        method: "PATCH",
        body: input,
      });
    });
  }

  async function handleCreateMember(input: CreateMemberInput) {
    await runMutation("ドライバー情報を登録しました", async () => {
      await requestJson("/api/v1/members", "admin", {
        accessToken,
        method: "POST",
        body: input,
      });
    });
  }

  async function handleUpdateMember(memberId: string, input: UpdateMemberInput) {
    await runMutation("ドライバー情報を更新しました", async () => {
      await requestJson(`/api/v1/members/${memberId}`, "admin", {
        accessToken,
        method: "PATCH",
        body: input,
      });
    });
  }

  async function handleCreateVehicle(input: CreateVehicleInput) {
    await runMutation("車両情報を登録しました", async () => {
      await requestJson("/api/v1/vehicles", "admin", {
        accessToken,
        method: "POST",
        body: input,
      });
    });
  }

  async function handleUpdateVehicle(vehicleId: string, input: UpdateVehicleInput) {
    await runMutation("車両情報を更新しました", async () => {
      await requestJson(`/api/v1/vehicles/${vehicleId}`, "admin", {
        accessToken,
        method: "PATCH",
        body: input,
      });
    });
  }

  async function handleCreateNotification(input: CreateNotificationInput) {
    await runMutation("通知を送信しました", async () => {
      await requestJson("/api/v1/notifications", "admin", {
        accessToken,
        method: "POST",
        body: input,
      });
    });
  }

  async function handleUpdateNotification(notificationId: string, input: UpdateNotificationInput) {
    await runMutation("通知を更新しました", async () => {
      await requestJson(`/api/v1/notifications/${notificationId}`, effectiveRole, {
        accessToken,
        method: "PATCH",
        body: input,
      });
    });
  }

  async function handleCreatePayroll(input: CreatePayrollInput) {
    await runMutation("給与明細を登録しました", async () => {
      await requestJson("/api/v1/payrolls", "admin", {
        accessToken,
        method: "POST",
        body: input,
      });
    });
  }

  async function handleUpdatePayroll(payrollId: string, input: UpdatePayrollInput) {
    await runMutation("給与明細を更新しました", async () => {
      await requestJson(`/api/v1/payrolls/${payrollId}`, effectiveRole, {
        accessToken,
        method: "PATCH",
        body: input,
      });
    });
  }

  async function handleCreatePayrollDocument(payrollId: string) {
    await runMutation("給与明細から書類を起票しました", async () => {
      await requestJson(`/api/v1/payrolls/${payrollId}/create-document`, "admin", {
        accessToken,
        method: "POST",
      });
    });
  }

  async function handleCreatePayrollInvoice(payrollId: string) {
    await runMutation("給与明細から請求書を起票しました", async () => {
      await requestJson(`/api/v1/payrolls/${payrollId}/create-invoice`, "admin", {
        accessToken,
        method: "POST",
      });
    });
  }

  async function handleUpdateCompanySettings(input: UpdateCompanySettingsInput) {
    let updated: CompanySettings | null = null;
    await runMutation("会社設定を更新しました", async () => {
      updated = await requestJson<CompanySettings>("/api/v1/company-settings", "admin", {
        accessToken,
        method: "PATCH",
        body: input,
      });
    });
    const nextSettings = updated;
    if (nextSettings) {
      setCompanySettings(nextSettings);
      const nextCompanyName = input.companyName?.trim();
      if (nextCompanyName) {
        setAuthProfile((current) => (current ? { ...current, companyName: nextCompanyName } : current));
      }
    }
  }

  async function handleCreateReportDocument(reportId: string) {
    await runMutation("報告から書類を起票しました", async () => {
      await requestJson(`/api/v1/reports/${reportId}/create-document`, "admin", {
        accessToken,
        method: "POST",
      });
    });
  }

  async function handleCreateShiftDocument(confirmedShiftId: string) {
    await runMutation("確定シフトから通知書を起票しました", async () => {
      await requestJson(`/api/v1/confirmed-shifts/${confirmedShiftId}/create-document`, "admin", {
        accessToken,
        method: "POST",
      });
    });
  }

  async function handleCreateRollcallDocument(rollcallId: string) {
    await runMutation("点呼から記録票を起票しました", async () => {
      await requestJson(`/api/v1/rollcalls/${rollcallId}/create-document`, "admin", {
        accessToken,
        method: "POST",
      });
    });
  }

  async function handleCreateDocument(input: CreateDocumentInput) {
    await runMutation("書類を登録しました", async () => {
      await requestJson("/api/v1/documents", "admin", {
        accessToken,
        method: "POST",
        body: input,
      });
    });
  }

  async function handleUpdateDocument(documentId: string, input: UpdateDocumentInput) {
    await runMutation("書類を更新しました", async () => {
      await requestJson(`/api/v1/documents/${documentId}`, effectiveRole, {
        accessToken,
        method: "PATCH",
        body: input,
      });
    });
  }

  async function handleGenerateDocumentPdf(documentId: string) {
    await runMutation("PDF を生成しました", async () => {
      await requestJson<Document>(`/api/v1/documents/${documentId}/generate-pdf`, "admin", {
        accessToken,
        method: "POST",
      });
    });
  }

  async function handleOpenDocumentFile(documentId: string) {
    setError(null);
    setNotice(null);
    try {
      await openFile(`/api/v1/documents/${documentId}/file`, effectiveRole, { accessToken });
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : "ファイルを開けませんでした");
    }
  }

  async function handleOpenDocumentPreview(documentId: string) {
    setError(null);
    setNotice(null);
    try {
      await openDocumentPreview(`/api/v1/documents/${documentId}/preview`, effectiveRole, { accessToken });
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : "プレビューを開けませんでした");
    }
  }

  async function handleOpenDocumentPrintPreview(documentId: string) {
    setError(null);
    setNotice(null);
    try {
      await openDocumentPrintPreview(`/api/v1/documents/${documentId}/preview`, effectiveRole, { accessToken });
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : "印刷プレビューを開けませんでした");
    }
  }

  async function handleCreateShiftRequest(input: { date: string; shiftType: string; memo: string }) {
    await runMutation("シフト希望を提出しました", async () => {
      await requestJson("/api/v1/shift-requests", "driver", {
        accessToken,
        method: "POST",
        body: input,
      });
    });
  }

  async function handleCreateRollcall(input: {
    type: Rollcall["type"];
    executedAt: string;
    vehicleNumber: string;
    conditionStatus: string;
  }) {
    await runMutation("点呼を登録しました", async () => {
      await requestJson("/api/v1/rollcalls", "driver", {
        accessToken,
        method: "POST",
        body: input,
      });
    });
  }

  async function handleCreateReport(input: { type: string; title: string; occurredAt: string }) {
    await runMutation("報告を送信しました", async () => {
      await requestJson("/api/v1/reports", "driver", {
        accessToken,
        method: "POST",
        body: input,
      });
    });
  }

  if (firebaseEnabled && !authReady) {
    return <div className="grid min-h-screen place-items-center text-sm text-slate-500">認証状態を確認中...</div>;
  }

  if (firebaseEnabled && !authUser) {
    return <LoginScreen error={error} isSubmitting={isSubmitting} onSubmit={handleSignIn} />;
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(217,119,6,0.16),_transparent_28%),linear-gradient(160deg,_#f6f1e8_0%,_#fffdf8_48%,_#f3efe5_100%)] px-4 py-6 text-ink md:px-6 lg:px-8">
      <div className="mx-auto grid max-w-[1600px] gap-6 xl:grid-cols-[290px_1fr]">
        <Sidebar
          activeKey={effectiveRole === "admin" ? activeKey : "driver"}
          items={effectiveRole === "admin" ? visibleAdminItems : [{ key: "driver", label: "ドライバートップ" }]}
          onSelect={(key) => setActiveKey(key as AdminScreenKey)}
          title={effectiveRole === "admin" ? "管理者ポータル" : "ドライバーポータル"}
        />

        <main className="space-y-6">
          <section className="rounded-[32px] bg-paper/90 p-5 shadow-panel backdrop-blur">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Operations Control</p>
                <h1 className="mt-2 text-3xl font-semibold">ハコビン MVP</h1>
                <p className="mt-2 text-sm text-slate-600">
                  要件定義書をもとにした初期構築。現在の表示データは {sourceLabel === "api" ? "バックエンド API" : "フォールバック"} です。
                </p>
                {authProfile && (
                  <p className="mt-2 text-sm text-slate-500">
                    {authProfile.companyName} / {authProfile.name} / {authProfile.role}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {!firebaseEnabled && (
                  <>
                    <button
                      className={`rounded-full px-4 py-2 text-sm font-semibold ${
                        effectiveRole === "admin" ? "bg-pine text-paper" : "bg-slate-200 text-slate-700"
                      }`}
                      onClick={() => {
                        setRole("admin");
                        setActiveKey("dashboard");
                      }}
                      type="button"
                    >
                      管理者
                    </button>
                    <button
                      className={`rounded-full px-4 py-2 text-sm font-semibold ${
                        effectiveRole === "driver" ? "bg-pine text-paper" : "bg-slate-200 text-slate-700"
                      }`}
                      onClick={() => setRole("driver")}
                      type="button"
                    >
                      ドライバー
                    </button>
                  </>
                )}
                {firebaseEnabled && (
                  <button
                    className="rounded-full bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                    onClick={() => void handleSignOut()}
                    type="button"
                  >
                    ログアウト
                  </button>
                )}
              </div>
            </div>
            {(notice || error) && (
              <div
                className={`mt-4 rounded-2xl px-4 py-3 text-sm ${
                  error ? "bg-rose-100 text-rose-700" : "bg-lagoon/10 text-lagoon"
                }`}
              >
                {error ?? notice}
              </div>
            )}
          </section>

          {effectiveRole === "driver" ? (
            <DriverHomeScreen
              isSubmitting={isSubmitting}
              onCreateReport={handleCreateReport}
              onCreateRollcall={handleCreateRollcall}
              onCreateShiftRequest={handleCreateShiftRequest}
              onOpenDocumentFile={handleOpenDocumentFile}
              onOpenDocumentPrintPreview={handleOpenDocumentPrintPreview}
              onOpenDocumentPreview={handleOpenDocumentPreview}
              onUpdateDocument={handleUpdateDocument}
              onUpdateNotification={handleUpdateNotification}
              onUpdatePayroll={handleUpdatePayroll}
              onUpdateTaskStatus={handleUpdateTaskStatus}
              snapshot={snapshot}
            />
          ) : (
            <>
              {activeKey === "dashboard" && <AdminDashboardScreen snapshot={snapshot} />}
              {activeKey === "company" && (
                <CompanySettingsScreen
                  isSubmitting={isSubmitting}
                  onUpdateCompanySettings={handleUpdateCompanySettings}
                  settings={companySettings}
                />
              )}
              {activeKey === "tasks" && (
                <TasksScreen
                  filters={adminFilters.tasks}
                  isSubmitting={isSubmitting}
                  members={snapshot.members}
                  onCreateTask={handleCreateTask}
                  onFiltersChange={(nextFilters: TaskListQuery) => updateAdminFilters("tasks", nextFilters)}
                  onUpdateTaskStatus={handleUpdateTaskStatus}
                  tasks={snapshot.tasks}
                />
              )}
              {activeKey === "shifts" && (
                <ShiftsScreen
                  confirmedShifts={snapshot.confirmedShifts}
                  filters={adminFilters.shifts}
                  isSubmitting={isSubmitting}
                  members={snapshot.members}
                  onCreateConfirmedShift={handleCreateConfirmedShift}
                  onCreateShiftDocument={handleCreateShiftDocument}
                  onFiltersChange={(nextFilters: ShiftListQuery) => updateAdminFilters("shifts", nextFilters)}
                  onReviewShiftRequest={handleReviewShiftRequest}
                  shiftRequests={snapshot.shiftRequests}
                />
              )}
              {activeKey === "rollcalls" && (
                <RollcallsScreen
                  filters={adminFilters.rollcalls}
                  isSubmitting={isSubmitting}
                  onCreateRollcallDocument={handleCreateRollcallDocument}
                  onFiltersChange={(nextFilters: RollcallListQuery) => updateAdminFilters("rollcalls", nextFilters)}
                  rollcalls={snapshot.rollcalls}
                />
              )}
              {activeKey === "vehicles" && (
                <VehiclesScreen
                  filters={adminFilters.vehicles}
                  isSubmitting={isSubmitting}
                  onCreateVehicle={handleCreateVehicle}
                  onFiltersChange={(nextFilters: VehicleListQuery) => updateAdminFilters("vehicles", nextFilters)}
                  onUpdateVehicle={handleUpdateVehicle}
                  vehicles={snapshot.vehicles}
                />
              )}
              {activeKey === "members" && (
                <MembersScreen
                  filters={adminFilters.members}
                  isSubmitting={isSubmitting}
                  members={snapshot.members}
                  onCreateMember={handleCreateMember}
                  onFiltersChange={(nextFilters: MemberListQuery) => updateAdminFilters("members", nextFilters)}
                  onUpdateMember={handleUpdateMember}
                />
              )}
              {activeKey === "reports" && (
                <ReportsScreen
                  filters={adminFilters.reports}
                  isSubmitting={isSubmitting}
                  onCreateReportDocument={handleCreateReportDocument}
                  onFiltersChange={(nextFilters: ReportListQuery) => updateAdminFilters("reports", nextFilters)}
                  onUpdateReport={handleUpdateReport}
                  reports={snapshot.reports}
                />
              )}
              {activeKey === "notifications" && (
                <NotificationsScreen
                  filters={adminFilters.notifications}
                  isSubmitting={isSubmitting}
                  members={snapshot.members}
                  notifications={snapshot.notifications}
                  onCreateNotification={handleCreateNotification}
                  onFiltersChange={(nextFilters: NotificationListQuery) => updateAdminFilters("notifications", nextFilters)}
                  onUpdateNotification={handleUpdateNotification}
                />
              )}
              {activeKey === "payrolls" && (
                <PayrollsScreen
                  filters={adminFilters.payrolls}
                  isSubmitting={isSubmitting}
                  members={snapshot.members}
                  onCreatePayrollDocument={handleCreatePayrollDocument}
                  onCreatePayrollInvoice={handleCreatePayrollInvoice}
                  onCreatePayroll={handleCreatePayroll}
                  onFiltersChange={(nextFilters: PayrollListQuery) => updateAdminFilters("payrolls", nextFilters)}
                  onUpdatePayroll={handleUpdatePayroll}
                  payrolls={snapshot.payrolls}
                />
              )}
              {activeKey === "documents" && (
                <DocumentsScreen
                  companySettings={companySettings}
                  documents={snapshot.documents}
                  filters={adminFilters.documents}
                  isSubmitting={isSubmitting}
                  members={snapshot.members}
                  onCreateDocument={handleCreateDocument}
                  onFiltersChange={(nextFilters: DocumentListQuery) => updateAdminFilters("documents", nextFilters)}
                  onGenerateDocumentPdf={handleGenerateDocumentPdf}
                  onOpenDocumentFile={handleOpenDocumentFile}
                  onOpenDocumentPrintPreview={handleOpenDocumentPrintPreview}
                  onOpenDocumentPreview={handleOpenDocumentPreview}
                  onUpdateDocument={handleUpdateDocument}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
