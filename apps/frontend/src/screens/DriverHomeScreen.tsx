import { useState } from "react";
import { StatusPill } from "../components/StatusPill";
import { EmptyState } from "../components/EmptyState";
import { formatDocumentStatusLabel, formatDocumentTypeLabel } from "../document-labels";
import type { AppSnapshot, Rollcall, Task, UpdateDocumentInput, UpdateNotificationInput, UpdatePayrollInput } from "../types";

function currentDateTimeLocal() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

export function DriverHomeScreen({
  snapshot,
  isSubmitting,
  onCreateReport,
  onCreateRollcall,
  onCreateShiftRequest,
  onOpenDocumentFile,
  onOpenDocumentPrintPreview,
  onOpenDocumentPreview,
  onUpdateDocument,
  onUpdateNotification,
  onUpdatePayroll,
  onUpdateTaskStatus,
}: {
  snapshot: AppSnapshot;
  isSubmitting: boolean;
  onCreateReport: (input: { type: string; title: string; occurredAt: string }) => Promise<void>;
  onCreateRollcall: (input: {
    type: Rollcall["type"];
    executedAt: string;
    vehicleNumber: string;
    conditionStatus: string;
  }) => Promise<void>;
  onCreateShiftRequest: (input: { date: string; shiftType: string; memo: string }) => Promise<void>;
  onOpenDocumentFile: (documentId: string) => Promise<void>;
  onOpenDocumentPrintPreview: (documentId: string) => Promise<void>;
  onOpenDocumentPreview: (documentId: string) => Promise<void>;
  onUpdateDocument: (documentId: string, input: UpdateDocumentInput) => Promise<void>;
  onUpdateNotification: (notificationId: string, input: UpdateNotificationInput) => Promise<void>;
  onUpdatePayroll: (payrollId: string, input: UpdatePayrollInput) => Promise<void>;
  onUpdateTaskStatus: (taskId: string, status: Task["status"]) => Promise<void>;
}) {
  const myTasks = snapshot.tasks.slice(0, 3);
  const myShifts = snapshot.confirmedShifts.slice(0, 3);
  const myReports = snapshot.reports.slice(0, 3);
  const myNotifications = snapshot.notifications.slice(0, 3);
  const myPayrolls = snapshot.payrolls.slice(0, 3);
  const myDocuments = snapshot.documents.slice(0, 3);
  const [shiftForm, setShiftForm] = useState({
    date: "",
    shiftType: "off",
    memo: "",
  });
  const [rollcallForm, setRollcallForm] = useState({
    type: "業務前点呼" as Rollcall["type"],
    executedAt: currentDateTimeLocal(),
    vehicleNumber: "",
    conditionStatus: "良好",
  });
  const [reportForm, setReportForm] = useState({
    type: "事故報告",
    title: "",
    occurredAt: currentDateTimeLocal(),
  });

  return (
    <div className="space-y-6">
      <section className="rounded-[32px] bg-paper p-6 shadow-panel">
        <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Driver</p>
        <h2 className="mt-2 text-3xl font-semibold text-ink">今日の動き</h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
          自分のシフト、報告、点呼、明細確認にすぐ入れるモバイル優先のトップ想定です。
        </p>
      </section>

      <section className="grid gap-6 xl:grid-cols-6">
        <div className="rounded-[32px] bg-paper p-6 shadow-panel">
          <h3 className="text-xl font-semibold text-ink">通知</h3>
          <div className="mt-4 space-y-4">
            {myNotifications.map((notification) => (
              <div key={notification.notificationId} className="rounded-3xl bg-mist p-4">
                <div className="flex items-center justify-between gap-3">
                  <StatusPill label={notification.category} tone={notification.readAt ? "neutral" : "warn"} />
                  <p className="text-xs text-slate-500">{notification.createdAt.slice(0, 16).replace("T", " ")}</p>
                </div>
                <p className="mt-3 font-semibold text-ink">{notification.title}</p>
                <p className="mt-2 text-sm text-slate-600">{notification.body}</p>
                {!notification.readAt && (
                  <button
                    className="mt-4 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                    disabled={isSubmitting}
                    onClick={() =>
                      void onUpdateNotification(notification.notificationId, { readAt: new Date().toISOString() })
                    }
                    type="button"
                  >
                    既読にする
                  </button>
                )}
              </div>
            ))}
            {myNotifications.length === 0 && (
              <EmptyState
                description="新しい通知はありません。管理者からの連絡がここに表示されます。"
                title="通知なし"
              />
            )}
          </div>
        </div>

        <div className="rounded-[32px] bg-paper p-6 shadow-panel">
          <h3 className="text-xl font-semibold text-ink">自分のタスク</h3>
          <div className="mt-4 space-y-4">
            {myTasks.map((task) => (
              <div key={task.taskId} className="rounded-3xl bg-mist p-4">
                <StatusPill label={task.status} tone={task.status === "done" ? "good" : "warn"} />
                <p className="mt-3 font-semibold text-ink">{task.title}</p>
                <p className="mt-2 text-sm text-slate-600">{task.dueDate}</p>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {(["todo", "in_progress", "done"] as Task["status"][]).map((status) => (
                    <button
                      key={status}
                      className={`rounded-full px-3 py-2 text-xs font-semibold ${
                        task.status === status ? "bg-pine text-paper" : "bg-white text-slate-700"
                      }`}
                      disabled={isSubmitting}
                      onClick={() => onUpdateTaskStatus(task.taskId, status)}
                      type="button"
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[32px] bg-paper p-6 shadow-panel">
          <h3 className="text-xl font-semibold text-ink">確定シフト</h3>
          <div className="mt-4 space-y-4">
            {myShifts.map((shift) => (
              <div key={shift.confirmedShiftId} className="rounded-3xl bg-mist p-4">
                <p className="font-semibold text-ink">{shift.date}</p>
                <p className="mt-2 text-sm text-slate-600">{shift.shiftType}</p>
                <p className="mt-1 text-sm text-slate-600">コース {shift.courseName}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[32px] bg-paper p-6 shadow-panel">
          <h3 className="text-xl font-semibold text-ink">報告状況</h3>
          <div className="mt-4 space-y-4">
            {myReports.map((report) => (
              <div key={report.reportId} className="rounded-3xl bg-mist p-4">
                <StatusPill
                  label={report.status}
                  tone={report.status === "submitted" ? "warn" : report.status === "closed" ? "good" : "neutral"}
                />
                <p className="mt-3 font-semibold text-ink">{report.title}</p>
                <p className="mt-2 text-sm text-slate-600">{report.type}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[32px] bg-paper p-6 shadow-panel">
          <h3 className="text-xl font-semibold text-ink">給与明細</h3>
          <div className="mt-4 space-y-4">
            {myPayrolls.map((payroll) => (
              <div key={payroll.payrollId} className="rounded-3xl bg-mist p-4">
                <div className="flex items-center justify-between gap-3">
                  <StatusPill label={payroll.status} tone={payroll.status === "paid" ? "good" : payroll.status === "confirmed" ? "neutral" : "warn"} />
                  <p className="text-xs text-slate-500">{payroll.payrollMonth}</p>
                </div>
                <p className="mt-3 font-semibold text-ink">手取り ¥{payroll.netAmount.toLocaleString("ja-JP")}</p>
                <p className="mt-2 text-sm text-slate-600">
                  基本 ¥{payroll.baseAmount.toLocaleString("ja-JP")} / 控除 ¥{payroll.deductionAmount.toLocaleString("ja-JP")}
                </p>
                {payroll.note && <p className="mt-2 text-sm text-slate-600">{payroll.note}</p>}
                {payroll.status === "sent" && (
                  <button
                    className="mt-4 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                    disabled={isSubmitting}
                    onClick={() => void onUpdatePayroll(payroll.payrollId, { status: "confirmed" })}
                    type="button"
                  >
                    内容を確認しました
                  </button>
                )}
              </div>
            ))}
            {myPayrolls.length === 0 && (
              <EmptyState
                description="公開済みの給与明細はありません。送付されるとここに表示されます。"
                title="給与明細なし"
              />
            )}
          </div>
        </div>

        <div className="rounded-[32px] bg-paper p-6 shadow-panel">
          <h3 className="text-xl font-semibold text-ink">受領書類</h3>
          <div className="mt-4 space-y-4">
            {myDocuments.map((document) => (
              <div key={document.documentId} className="rounded-3xl bg-mist p-4">
                <div className="flex items-center justify-between gap-3">
                  <StatusPill
                    label={formatDocumentStatusLabel(document.status)}
                    tone={
                      document.status === "acknowledged"
                        ? "good"
                        : document.status === "archived"
                          ? "neutral"
                          : document.status === "issued"
                            ? "warn"
                            : "danger"
                    }
                  />
                  <p className="text-xs text-slate-500">{document.documentDate}</p>
                </div>
                <p className="mt-3 font-semibold text-ink">{document.title}</p>
                <p className="mt-2 text-sm text-slate-600">
                  {formatDocumentTypeLabel(document.documentType)} / {document.fileName}
                </p>
                {document.note && <p className="mt-2 text-sm text-slate-600">{document.note}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                    onClick={() => void onOpenDocumentPreview(document.documentId)}
                    type="button"
                  >
                    プレビュー
                  </button>
                  <button
                    className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                    onClick={() => void onOpenDocumentPrintPreview(document.documentId)}
                    type="button"
                  >
                    印刷用
                  </button>
                  {document.downloadUrl && (
                    <button
                      className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                      onClick={() => void onOpenDocumentFile(document.documentId)}
                      type="button"
                    >
                      ファイルを開く
                    </button>
                  )}
                  {document.status === "issued" && (
                    <button
                      className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                      disabled={isSubmitting}
                      onClick={() => void onUpdateDocument(document.documentId, { status: "acknowledged" })}
                      type="button"
                    >
                      確認しました
                    </button>
                  )}
                </div>
              </div>
            ))}
            {myDocuments.length === 0 && (
              <EmptyState
                description="配布済みの書類はありません。公開されるとここに表示されます。"
                title="書類なし"
              />
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <form
          className="rounded-[32px] bg-paper p-6 shadow-panel"
          onSubmit={async (event) => {
            event.preventDefault();
            await onCreateShiftRequest(shiftForm);
            setShiftForm({ date: "", shiftType: "off", memo: "" });
          }}
        >
          <h3 className="text-xl font-semibold text-ink">シフト希望提出</h3>
          <div className="mt-4 space-y-4">
            <label className="block text-sm text-slate-600">
              日付
              <input
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3"
                disabled={isSubmitting}
                onChange={(event) => setShiftForm((current) => ({ ...current, date: event.target.value }))}
                required
                type="date"
                value={shiftForm.date}
              />
            </label>
            <label className="block text-sm text-slate-600">
              種別
              <select
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3"
                disabled={isSubmitting}
                onChange={(event) => setShiftForm((current) => ({ ...current, shiftType: event.target.value }))}
                value={shiftForm.shiftType}
              >
                <option value="off">off</option>
                <option value="day">day</option>
                <option value="night">night</option>
                <option value="late">late</option>
              </select>
            </label>
            <label className="block text-sm text-slate-600">
              メモ
              <input
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3"
                disabled={isSubmitting}
                onChange={(event) => setShiftForm((current) => ({ ...current, memo: event.target.value }))}
                value={shiftForm.memo}
              />
            </label>
            <button
              className="w-full rounded-2xl bg-pine px-5 py-3 text-sm font-semibold text-paper disabled:opacity-60"
              disabled={isSubmitting}
              type="submit"
            >
              提出する
            </button>
          </div>
        </form>

        <form
          className="rounded-[32px] bg-paper p-6 shadow-panel"
          onSubmit={async (event) => {
            event.preventDefault();
            await onCreateRollcall(rollcallForm);
            setRollcallForm((current) => ({
              ...current,
              executedAt: currentDateTimeLocal(),
              vehicleNumber: "",
              conditionStatus: "良好",
            }));
          }}
        >
          <h3 className="text-xl font-semibold text-ink">点呼登録</h3>
          <div className="mt-4 space-y-4">
            <label className="block text-sm text-slate-600">
              種別
              <select
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3"
                disabled={isSubmitting}
                onChange={(event) =>
                  setRollcallForm((current) => ({ ...current, type: event.target.value as Rollcall["type"] }))
                }
                value={rollcallForm.type}
              >
                <option value="業務前点呼">業務前点呼</option>
                <option value="業務後点呼">業務後点呼</option>
                <option value="日常点検">日常点検</option>
              </select>
            </label>
            <label className="block text-sm text-slate-600">
              実施日時
              <input
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3"
                disabled={isSubmitting}
                onChange={(event) => setRollcallForm((current) => ({ ...current, executedAt: event.target.value }))}
                required
                type="datetime-local"
                value={rollcallForm.executedAt}
              />
            </label>
            <label className="block text-sm text-slate-600">
              車両番号
              <input
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3"
                disabled={isSubmitting}
                onChange={(event) => setRollcallForm((current) => ({ ...current, vehicleNumber: event.target.value }))}
                required
                value={rollcallForm.vehicleNumber}
              />
            </label>
            <label className="block text-sm text-slate-600">
              体調
              <input
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3"
                disabled={isSubmitting}
                onChange={(event) => setRollcallForm((current) => ({ ...current, conditionStatus: event.target.value }))}
                required
                value={rollcallForm.conditionStatus}
              />
            </label>
            <button
              className="w-full rounded-2xl bg-pine px-5 py-3 text-sm font-semibold text-paper disabled:opacity-60"
              disabled={isSubmitting}
              type="submit"
            >
              点呼を送信
            </button>
          </div>
        </form>

        <form
          className="rounded-[32px] bg-paper p-6 shadow-panel"
          onSubmit={async (event) => {
            event.preventDefault();
            await onCreateReport(reportForm);
            setReportForm((current) => ({ ...current, title: "", occurredAt: currentDateTimeLocal() }));
          }}
        >
          <h3 className="text-xl font-semibold text-ink">報告登録</h3>
          <div className="mt-4 space-y-4">
            <label className="block text-sm text-slate-600">
              種別
              <select
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3"
                disabled={isSubmitting}
                onChange={(event) => setReportForm((current) => ({ ...current, type: event.target.value }))}
                value={reportForm.type}
              >
                <option value="事故報告">事故報告</option>
                <option value="クレーム報告">クレーム報告</option>
                <option value="メンテナンス">メンテナンス</option>
                <option value="車両出庫">車両出庫</option>
                <option value="車両返却">車両返却</option>
              </select>
            </label>
            <label className="block text-sm text-slate-600">
              件名
              <input
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3"
                disabled={isSubmitting}
                onChange={(event) => setReportForm((current) => ({ ...current, title: event.target.value }))}
                required
                value={reportForm.title}
              />
            </label>
            <label className="block text-sm text-slate-600">
              発生日時
              <input
                className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3"
                disabled={isSubmitting}
                onChange={(event) => setReportForm((current) => ({ ...current, occurredAt: event.target.value }))}
                required
                type="datetime-local"
                value={reportForm.occurredAt}
              />
            </label>
            <button
              className="w-full rounded-2xl bg-pine px-5 py-3 text-sm font-semibold text-paper disabled:opacity-60"
              disabled={isSubmitting}
              type="submit"
            >
              報告を送信
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
