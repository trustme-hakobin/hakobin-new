import { EmptyState } from "../components/EmptyState";
import { StatusPill } from "../components/StatusPill";
import type { Report, ReportListQuery, ReportStatus } from "../types";

export function ReportsScreen({
  filters,
  reports,
  isSubmitting,
  onCreateReportDocument,
  onFiltersChange,
  onUpdateReport,
}: {
  filters: ReportListQuery;
  reports: Report[];
  isSubmitting: boolean;
  onCreateReportDocument: (reportId: string) => Promise<void>;
  onFiltersChange: (filters: ReportListQuery) => void;
  onUpdateReport: (reportId: string, input: Partial<Report>) => Promise<void>;
}) {
  const hasActiveFilters = Object.values(filters).some(Boolean);
  return (
    <div className="rounded-[32px] bg-paper p-6 shadow-panel">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Reports</p>
          <h2 className="mt-2 text-2xl font-semibold text-ink">報告管理</h2>
        </div>
        <div className="text-right">
          <p className="text-sm text-slate-500">事故、クレーム、メンテ報告を横断確認</p>
          <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-400">{reports.length} 件表示</p>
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
      <div className="mt-6 grid gap-4 rounded-[28px] border border-slate-200 p-5 lg:grid-cols-4">
        <label className="text-sm text-slate-600">
          ステータス
          <select
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            onChange={(event) =>
              onFiltersChange({ ...filters, status: (event.target.value || undefined) as ReportStatus | undefined })
            }
            value={filters.status ?? ""}
          >
            <option value="">すべて</option>
            <option value="submitted">submitted</option>
            <option value="reviewed">reviewed</option>
            <option value="closed">closed</option>
          </select>
        </label>
        <label className="text-sm text-slate-600">
          種別
          <input
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            onChange={(event) => onFiltersChange({ ...filters, type: event.target.value || undefined })}
            value={filters.type ?? ""}
          />
        </label>
        <label className="text-sm text-slate-600">
          発生日From
          <input
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            onChange={(event) => onFiltersChange({ ...filters, dateFrom: event.target.value || undefined })}
            type="date"
            value={filters.dateFrom ?? ""}
          />
        </label>
        <label className="text-sm text-slate-600">
          発生日To
          <input
            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
            onChange={(event) => onFiltersChange({ ...filters, dateTo: event.target.value || undefined })}
            type="date"
            value={filters.dateTo ?? ""}
          />
        </label>
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {reports.map((report) => (
          <article key={report.reportId} className="rounded-3xl border border-slate-200 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-semibold text-ink">{report.title}</p>
              <StatusPill
                label={report.status}
                tone={report.status === "submitted" ? "danger" : report.status === "reviewed" ? "warn" : "good"}
              />
            </div>
            <p className="mt-2 text-sm text-slate-600">{report.type}</p>
            <p className="mt-1 text-sm text-slate-600">報告者: {report.memberName}</p>
            <p className="mt-1 text-sm text-slate-600">{report.occurredAt}</p>
            <p className="mt-3 text-xs uppercase tracking-[0.2em] text-slate-500">
              {report.seenAt ? "管理者確認済み" : "未確認"}
            </p>
            <div className="mt-4 flex gap-3">
              <button
                className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60"
                disabled={isSubmitting}
                onClick={() => onCreateReportDocument(report.reportId)}
                type="button"
              >
                書類起票
              </button>
              {report.status === "submitted" && (
                <button
                  className="rounded-full bg-lagoon px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                  disabled={isSubmitting}
                  onClick={() =>
                    onUpdateReport(report.reportId, {
                      status: "reviewed",
                      seenAt: new Date().toISOString(),
                    })
                  }
                  type="button"
                >
                  確認済みにする
                </button>
              )}
              {report.status !== "closed" && (
                <button
                  className="rounded-full bg-slate-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                  disabled={isSubmitting}
                  onClick={() =>
                    onUpdateReport(report.reportId, {
                      status: "closed",
                      seenAt: report.seenAt ?? new Date().toISOString(),
                    })
                  }
                  type="button"
                >
                  クローズ
                </button>
              )}
            </div>
          </article>
        ))}
        {reports.length === 0 && (
          <EmptyState
            actionLabel={hasActiveFilters ? "絞り込みをクリア" : undefined}
            description={
              hasActiveFilters
                ? "条件に一致する報告はありません。絞り込みを戻して再確認してください。"
                : "まだ報告は登録されていません。"
            }
            onAction={hasActiveFilters ? () => onFiltersChange({}) : undefined}
            title={hasActiveFilters ? "該当する報告なし" : "報告未登録"}
          />
        )}
      </div>
    </div>
  );
}
