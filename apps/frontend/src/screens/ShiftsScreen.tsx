import { useRef, useState } from "react";
import { EmptyState } from "../components/EmptyState";
import { StatusPill } from "../components/StatusPill";
import type { Member, ShiftItem, ShiftListQuery, ShiftRequestItem, ShiftRequestStatus } from "../types";

export function ShiftsScreen({
  confirmedShifts,
  filters,
  members,
  shiftRequests,
  isSubmitting,
  onCreateConfirmedShift,
  onCreateShiftDocument,
  onFiltersChange,
  onReviewShiftRequest,
}: {
  confirmedShifts: ShiftItem[];
  filters: ShiftListQuery;
  members: Member[];
  shiftRequests: ShiftRequestItem[];
  isSubmitting: boolean;
  onCreateConfirmedShift: (input: {
    memberId: string;
    date: string;
    shiftType: string;
    courseName: string;
    memo: string;
  }) => Promise<void>;
  onCreateShiftDocument: (confirmedShiftId: string) => Promise<void>;
  onFiltersChange: (filters: ShiftListQuery) => void;
  onReviewShiftRequest: (requestId: string, status: ShiftRequestItem["status"]) => Promise<void>;
}) {
  const hasActiveFilters = Object.values(filters).some(Boolean);
  const confirmedShiftFormRef = useRef<HTMLSelectElement | null>(null);
  const [form, setForm] = useState({
    memberId: members[0]?.memberId ?? "",
    date: "",
    shiftType: "day",
    courseName: "",
    memo: "",
  });

  return (
    <div className="space-y-6">
      <section className="rounded-[32px] bg-paper p-6 shadow-panel">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Shift Filters</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">シフト絞り込み</h2>
          </div>
          <div className="text-right">
            <p className="text-sm text-slate-500">希望 {shiftRequests.length} 件 / 確定 {confirmedShifts.length} 件</p>
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <button
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 disabled:opacity-50"
            disabled={!hasActiveFilters}
            onClick={() => onFiltersChange({})}
            type="button"
          >
            絞り込みをクリア
          </button>
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-4">
          <label className="text-sm text-slate-600">
            ドライバー
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              onChange={(event) => onFiltersChange({ ...filters, memberId: event.target.value || undefined })}
              value={filters.memberId ?? ""}
            >
              <option value="">すべて</option>
              {members.map((member) => (
                <option key={member.memberId} value={member.memberId}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-600">
            希望状態
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              onChange={(event) =>
                onFiltersChange({
                  ...filters,
                  requestStatus: (event.target.value || undefined) as ShiftRequestStatus | undefined,
                })
              }
              value={filters.requestStatus ?? ""}
            >
              <option value="">すべて</option>
              <option value="requested">requested</option>
              <option value="approved">approved</option>
              <option value="rejected">rejected</option>
            </select>
          </label>
          <label className="text-sm text-slate-600">
            日付From
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              onChange={(event) => onFiltersChange({ ...filters, dateFrom: event.target.value || undefined })}
              type="date"
              value={filters.dateFrom ?? ""}
            />
          </label>
          <label className="text-sm text-slate-600">
            日付To
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              onChange={(event) => onFiltersChange({ ...filters, dateTo: event.target.value || undefined })}
              type="date"
              value={filters.dateTo ?? ""}
            />
          </label>
        </div>
      </section>
      <div className="grid gap-6 xl:grid-cols-2">
      <section className="rounded-[32px] bg-paper p-6 shadow-panel">
        <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Requests</p>
        <h2 className="mt-2 text-2xl font-semibold text-ink">希望シフト</h2>
        <div className="mt-5 space-y-4">
          {shiftRequests.map((request) => (
            <article key={request.requestId} className="rounded-3xl border border-slate-200 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold text-ink">{request.memberName}</p>
                <StatusPill label={request.status} tone={request.status === "requested" ? "warn" : "good"} />
              </div>
              <p className="mt-3 text-sm text-slate-600">
                {request.date} / {request.shiftType}
              </p>
              <p className="mt-2 text-sm text-slate-500">{request.memo || "メモなし"}</p>
              {request.status === "requested" && (
                <div className="mt-4 flex gap-3">
                  <button
                    className="rounded-full bg-lagoon px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                    disabled={isSubmitting}
                    onClick={() => onReviewShiftRequest(request.requestId, "approved")}
                    type="button"
                  >
                    承認
                  </button>
                  <button
                    className="rounded-full bg-rose-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                    disabled={isSubmitting}
                    onClick={() => onReviewShiftRequest(request.requestId, "rejected")}
                    type="button"
                  >
                    否認
                  </button>
                </div>
              )}
            </article>
          ))}
          {shiftRequests.length === 0 && (
            <EmptyState
              actionLabel={hasActiveFilters ? "絞り込みをクリア" : undefined}
              description={
                hasActiveFilters
                  ? "条件に一致する希望シフトはありません。絞り込みを戻して再確認してください。"
                  : "まだ希望シフトは提出されていません。"
              }
              onAction={hasActiveFilters ? () => onFiltersChange({}) : undefined}
              title={hasActiveFilters ? "該当する希望シフトなし" : "希望シフト未提出"}
            />
          )}
        </div>
      </section>

      <section className="rounded-[32px] bg-paper p-6 shadow-panel">
        <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Confirmed</p>
        <h2 className="mt-2 text-2xl font-semibold text-ink">確定シフト</h2>
        <form
          className="mt-5 grid gap-4 rounded-[28px] bg-mist p-5 md:grid-cols-2"
          onSubmit={async (event) => {
            event.preventDefault();
            await onCreateConfirmedShift(form);
            setForm((current) => ({ ...current, date: "", courseName: "", memo: "" }));
          }}
        >
          <label className="text-sm text-slate-600">
            ドライバー
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, memberId: event.target.value }))}
              ref={confirmedShiftFormRef}
              value={form.memberId}
            >
              {members.map((member) => (
                <option key={member.memberId} value={member.memberId}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-600">
            日付
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))}
              required
              type="date"
              value={form.date}
            />
          </label>
          <label className="text-sm text-slate-600">
            シフト種別
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, shiftType: event.target.value }))}
              value={form.shiftType}
            >
              <option value="day">day</option>
              <option value="night">night</option>
              <option value="off">off</option>
              <option value="late">late</option>
            </select>
          </label>
          <label className="text-sm text-slate-600">
            コース
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, courseName: event.target.value }))}
              value={form.courseName}
            />
          </label>
          <label className="text-sm text-slate-600 md:col-span-2">
            備考
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, memo: event.target.value }))}
              value={form.memo}
            />
          </label>
          <button
            className="rounded-2xl bg-pine px-5 py-3 text-sm font-semibold text-paper disabled:opacity-60 md:col-span-2"
            disabled={isSubmitting}
            type="submit"
          >
            確定シフトを登録
          </button>
        </form>
        <div className="mt-5 space-y-4">
          {confirmedShifts.map((shift) => (
            <article key={shift.confirmedShiftId} className="rounded-3xl bg-mist p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold text-ink">{shift.memberName}</p>
                <StatusPill label={shift.shiftType} tone="neutral" />
              </div>
              <p className="mt-3 text-sm text-slate-600">{shift.date}</p>
              <p className="mt-1 text-sm text-slate-600">コース {shift.courseName}</p>
              <p className="mt-2 text-sm text-slate-500">{shift.memo || "備考なし"}</p>
              <div className="mt-4">
                <button
                  className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60"
                  disabled={isSubmitting}
                  onClick={() => onCreateShiftDocument(shift.confirmedShiftId)}
                  type="button"
                >
                  通知書を起票
                </button>
              </div>
            </article>
          ))}
          {confirmedShifts.length === 0 && (
            <EmptyState
              actionLabel={hasActiveFilters ? "絞り込みをクリア" : "確定シフトを登録する"}
              description={
                hasActiveFilters
                  ? "条件に一致する確定シフトはありません。絞り込みを戻して再確認してください。"
                  : "まだ確定シフトがありません。上の登録フォームから追加できます。"
              }
              onAction={() => {
                if (hasActiveFilters) {
                  onFiltersChange({});
                  return;
                }
                confirmedShiftFormRef.current?.focus();
              }}
              title={hasActiveFilters ? "該当する確定シフトなし" : "確定シフト未登録"}
            />
          )}
        </div>
      </section>
      </div>
    </div>
  );
}
