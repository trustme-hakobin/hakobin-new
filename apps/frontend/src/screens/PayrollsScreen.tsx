import { useRef, useState } from "react";
import { EmptyState } from "../components/EmptyState";
import { StatusPill } from "../components/StatusPill";
import type {
  CreatePayrollInput,
  Member,
  Payroll,
  PayrollListQuery,
  PayrollStatus,
  UpdatePayrollInput,
} from "../types";

type PayrollDraft = {
  payrollMonth: string;
  baseAmount: string;
  allowanceAmount: string;
  deductionAmount: string;
  note: string;
  status: PayrollStatus;
};

type PayrollsScreenProps = {
  filters: PayrollListQuery;
  isSubmitting: boolean;
  members: Member[];
  onCreatePayrollDocument: (payrollId: string) => Promise<void>;
  onCreatePayrollInvoice: (payrollId: string) => Promise<void>;
  onCreatePayroll: (input: CreatePayrollInput) => Promise<void>;
  onFiltersChange: (filters: PayrollListQuery) => void;
  onUpdatePayroll: (payrollId: string, input: UpdatePayrollInput) => Promise<void>;
  payrolls: Payroll[];
};

const payrollStatuses: PayrollStatus[] = ["draft", "sent", "confirmed", "paid"];

function buildPayrollDraft(payroll: Payroll): PayrollDraft {
  return {
    payrollMonth: payroll.payrollMonth,
    baseAmount: String(payroll.baseAmount),
    allowanceAmount: String(payroll.allowanceAmount),
    deductionAmount: String(payroll.deductionAmount),
    note: payroll.note,
    status: payroll.status,
  };
}

function statusTone(status: PayrollStatus) {
  switch (status) {
    case "paid":
      return "good" as const;
    case "confirmed":
      return "neutral" as const;
    case "sent":
      return "warn" as const;
    default:
      return "danger" as const;
  }
}

function toNumber(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function PayrollsScreen({
  filters,
  isSubmitting,
  members,
  onCreatePayrollDocument,
  onCreatePayrollInvoice,
  onCreatePayroll,
  onFiltersChange,
  onUpdatePayroll,
  payrolls,
}: PayrollsScreenProps) {
  const hasActiveFilters = Object.values(filters).some(Boolean);
  const monthInputRef = useRef<HTMLInputElement | null>(null);
  const [form, setForm] = useState({
    memberId: members[0]?.memberId ?? "",
    payrollMonth: "",
    baseAmount: "",
    allowanceAmount: "0",
    deductionAmount: "0",
    note: "",
    status: "draft" as PayrollStatus,
  });
  const [drafts, setDrafts] = useState<Record<string, PayrollDraft>>({});

  return (
    <div className="space-y-6">
      <div className="rounded-[32px] bg-paper p-6 shadow-panel">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Payroll</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">給与管理</h2>
          </div>
          <p className="text-xs uppercase tracking-[0.18em] text-slate-400">{payrolls.length} 件表示</p>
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
        <div className="mt-6 grid gap-4 rounded-[28px] border border-slate-200 p-5 lg:grid-cols-3">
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
            対象月
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              onChange={(event) => onFiltersChange({ ...filters, payrollMonth: event.target.value || undefined })}
              placeholder="2026-03"
              value={filters.payrollMonth ?? ""}
            />
          </label>
          <label className="text-sm text-slate-600">
            ステータス
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              onChange={(event) =>
                onFiltersChange({ ...filters, status: (event.target.value || undefined) as PayrollStatus | undefined })
              }
              value={filters.status ?? ""}
            >
              <option value="">すべて</option>
              {payrollStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="rounded-[32px] bg-paper p-6 shadow-panel">
        <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Create Payroll</p>
        <h3 className="mt-2 text-xl font-semibold text-ink">給与明細登録</h3>
        <form
          className="mt-5 grid gap-4 rounded-[28px] bg-mist p-5 lg:grid-cols-[180px_160px_140px_140px_140px_160px_1fr_auto]"
          onSubmit={async (event) => {
            event.preventDefault();
            await onCreatePayroll({
              memberId: form.memberId,
              payrollMonth: form.payrollMonth.trim(),
              baseAmount: toNumber(form.baseAmount),
              allowanceAmount: toNumber(form.allowanceAmount),
              deductionAmount: toNumber(form.deductionAmount),
              note: form.note.trim(),
              status: form.status,
            });
            setForm((current) => ({
              ...current,
              payrollMonth: "",
              baseAmount: "",
              allowanceAmount: "0",
              deductionAmount: "0",
              note: "",
              status: "draft",
            }));
          }}
        >
          <label className="text-sm text-slate-600">
            ドライバー
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, memberId: event.target.value }))}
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
            対象月
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, payrollMonth: event.target.value }))}
              placeholder="2026-03"
              ref={monthInputRef}
              required
              value={form.payrollMonth}
            />
          </label>
          <label className="text-sm text-slate-600">
            基本給
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              min="0"
              onChange={(event) => setForm((current) => ({ ...current, baseAmount: event.target.value }))}
              required
              type="number"
              value={form.baseAmount}
            />
          </label>
          <label className="text-sm text-slate-600">
            手当
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              min="0"
              onChange={(event) => setForm((current) => ({ ...current, allowanceAmount: event.target.value }))}
              type="number"
              value={form.allowanceAmount}
            />
          </label>
          <label className="text-sm text-slate-600">
            控除
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              min="0"
              onChange={(event) => setForm((current) => ({ ...current, deductionAmount: event.target.value }))}
              type="number"
              value={form.deductionAmount}
            />
          </label>
          <label className="text-sm text-slate-600">
            状態
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as PayrollStatus }))}
              value={form.status}
            >
              {payrollStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-600">
            メモ
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
              value={form.note}
            />
          </label>
          <button
            className="self-end rounded-2xl bg-pine px-5 py-3 text-sm font-semibold text-paper disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            登録
          </button>
        </form>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {payrolls.map((payroll) => {
          const draft = drafts[payroll.payrollId] ?? buildPayrollDraft(payroll);
          return (
            <article key={payroll.payrollId} className="rounded-[32px] bg-paper p-5 shadow-panel">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{payroll.payrollMonth}</p>
                  <h3 className="mt-2 text-lg font-semibold text-ink">{payroll.memberName}</h3>
                </div>
                <StatusPill label={payroll.status} tone={statusTone(payroll.status)} />
              </div>
              <p className="mt-4 text-sm text-slate-500">
                手取り ¥{calcNet(toNumber(draft.baseAmount), toNumber(draft.allowanceAmount), toNumber(draft.deductionAmount)).toLocaleString("ja-JP")}
              </p>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <label className="text-sm text-slate-600">
                  対象月
                  <input
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [payroll.payrollId]: { ...draft, payrollMonth: event.target.value },
                      }))
                    }
                    value={draft.payrollMonth}
                  />
                </label>
                <label className="text-sm text-slate-600">
                  状態
                  <select
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [payroll.payrollId]: { ...draft, status: event.target.value as PayrollStatus },
                      }))
                    }
                    value={draft.status}
                  >
                    {payrollStatuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm text-slate-600">
                  基本給
                  <input
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    min="0"
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [payroll.payrollId]: { ...draft, baseAmount: event.target.value },
                      }))
                    }
                    type="number"
                    value={draft.baseAmount}
                  />
                </label>
                <label className="text-sm text-slate-600">
                  手当
                  <input
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    min="0"
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [payroll.payrollId]: { ...draft, allowanceAmount: event.target.value },
                      }))
                    }
                    type="number"
                    value={draft.allowanceAmount}
                  />
                </label>
                <label className="text-sm text-slate-600">
                  控除
                  <input
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    min="0"
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [payroll.payrollId]: { ...draft, deductionAmount: event.target.value },
                      }))
                    }
                    type="number"
                    value={draft.deductionAmount}
                  />
                </label>
                <label className="text-sm text-slate-600 md:col-span-2">
                  メモ
                  <input
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [payroll.payrollId]: { ...draft, note: event.target.value },
                      }))
                    }
                    value={draft.note}
                  />
                </label>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">
                  sent {payroll.sentAt ? "済" : "未"} / confirmed {payroll.confirmedAt ? "済" : "未"} / paid {payroll.paidAt ? "済" : "未"}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60"
                    disabled={isSubmitting}
                    onClick={() => void onCreatePayrollDocument(payroll.payrollId)}
                    type="button"
                  >
                    書類起票
                  </button>
                  <button
                    className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60"
                    disabled={isSubmitting}
                    onClick={() => void onCreatePayrollInvoice(payroll.payrollId)}
                    type="button"
                  >
                    請求書起票
                  </button>
                  <button
                    className="rounded-full bg-lagoon px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                    disabled={isSubmitting}
                    onClick={() =>
                      void onUpdatePayroll(payroll.payrollId, {
                        payrollMonth: draft.payrollMonth.trim(),
                        baseAmount: toNumber(draft.baseAmount),
                        allowanceAmount: toNumber(draft.allowanceAmount),
                        deductionAmount: toNumber(draft.deductionAmount),
                        note: draft.note.trim(),
                        status: draft.status,
                      })
                    }
                    type="button"
                  >
                    保存
                  </button>
                </div>
              </div>
            </article>
          );
        })}
        {payrolls.length === 0 && (
          <EmptyState
            actionLabel={hasActiveFilters ? "絞り込みをクリア" : "給与登録を始める"}
            description={
              hasActiveFilters
                ? "条件に一致する給与明細はありません。絞り込みを戻して再確認してください。"
                : "まだ給与明細は登録されていません。上のフォームから追加できます。"
            }
            onAction={() => {
              if (hasActiveFilters) {
                onFiltersChange({});
                return;
              }
              monthInputRef.current?.focus();
            }}
            title={hasActiveFilters ? "該当給与明細なし" : "給与明細未登録"}
          />
        )}
      </div>
    </div>
  );
}

function calcNet(baseAmount: number, allowanceAmount: number, deductionAmount: number) {
  return baseAmount + allowanceAmount - deductionAmount;
}
