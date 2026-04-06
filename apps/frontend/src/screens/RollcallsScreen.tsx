import { EmptyState } from "../components/EmptyState";
import { StatusPill } from "../components/StatusPill";
import type { Rollcall, RollcallAlertStatus, RollcallListQuery, RollcallType } from "../types";

export function RollcallsScreen({
  filters,
  isSubmitting,
  onCreateRollcallDocument,
  onFiltersChange,
  rollcalls,
}: {
  filters: RollcallListQuery;
  isSubmitting: boolean;
  onCreateRollcallDocument: (rollcallId: string) => Promise<void>;
  onFiltersChange: (filters: RollcallListQuery) => void;
  rollcalls: Rollcall[];
}) {
  const hasActiveFilters = Object.values(filters).some(Boolean);
  return (
    <div className="rounded-[32px] bg-paper p-6 shadow-panel">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Rollcalls</p>
          <h2 className="mt-2 text-2xl font-semibold text-ink">点呼管理</h2>
        </div>
        <p className="text-xs uppercase tracking-[0.18em] text-slate-400">{rollcalls.length} 件表示</p>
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
      <div className="mt-6 grid gap-4 rounded-[28px] border border-slate-200 p-5 lg:grid-cols-4">
        <label className="text-sm text-slate-600">
          種別
          <select
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            onChange={(event) => onFiltersChange({ ...filters, type: (event.target.value || undefined) as RollcallType | undefined })}
            value={filters.type ?? ""}
          >
            <option value="">すべて</option>
            <option value="業務前点呼">業務前点呼</option>
            <option value="業務後点呼">業務後点呼</option>
            <option value="日常点検">日常点検</option>
          </select>
        </label>
        <label className="text-sm text-slate-600">
          アラート
          <select
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            onChange={(event) =>
              onFiltersChange({
                ...filters,
                alertStatus: (event.target.value || undefined) as RollcallAlertStatus | undefined,
              })
            }
            value={filters.alertStatus ?? ""}
          >
            <option value="">すべて</option>
            <option value="normal">normal</option>
            <option value="alerted">alerted</option>
            <option value="resolved">resolved</option>
          </select>
        </label>
        <label className="text-sm text-slate-600">
          実施日From
          <input
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            onChange={(event) => onFiltersChange({ ...filters, dateFrom: event.target.value || undefined })}
            type="date"
            value={filters.dateFrom ?? ""}
          />
        </label>
        <label className="text-sm text-slate-600">
          実施日To
          <input
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            onChange={(event) => onFiltersChange({ ...filters, dateTo: event.target.value || undefined })}
            type="date"
            value={filters.dateTo ?? ""}
          />
        </label>
      </div>
      <div className="mt-6 space-y-4">
        {rollcalls.map((rollcall) => (
          <article key={rollcall.rollcallId} className="rounded-3xl border border-slate-200 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-ink">{rollcall.memberName}</p>
                <p className="mt-1 text-sm text-slate-500">{rollcall.type}</p>
              </div>
              <StatusPill
                label={rollcall.alertStatus}
                tone={
                  rollcall.alertStatus === "alerted"
                    ? "danger"
                    : rollcall.alertStatus === "resolved"
                      ? "good"
                      : "neutral"
                }
              />
            </div>
            <p className="mt-4 text-sm text-slate-600">{rollcall.executedAt}</p>
            <p className="mt-1 text-sm text-slate-600">車両: {rollcall.vehicleNumber}</p>
            <p className="mt-1 text-sm text-slate-600">体調: {rollcall.conditionStatus}</p>
            <div className="mt-4">
              <button
                className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60"
                disabled={isSubmitting}
                onClick={() => onCreateRollcallDocument(rollcall.rollcallId)}
                type="button"
              >
                記録票を起票
              </button>
            </div>
          </article>
        ))}
        {rollcalls.length === 0 && (
          <EmptyState
            actionLabel={hasActiveFilters ? "絞り込みをクリア" : undefined}
            description={
              hasActiveFilters
                ? "条件に一致する点呼はありません。絞り込みを戻して再確認してください。"
                : "まだ点呼記録は登録されていません。"
            }
            onAction={hasActiveFilters ? () => onFiltersChange({}) : undefined}
            title={hasActiveFilters ? "該当する点呼なし" : "点呼未登録"}
          />
        )}
      </div>
    </div>
  );
}
