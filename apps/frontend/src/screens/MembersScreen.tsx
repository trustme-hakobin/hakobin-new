import { useRef, useState } from "react";
import { EmptyState } from "../components/EmptyState";
import { StatusPill } from "../components/StatusPill";
import type { CreateMemberInput, EmploymentStatus, Member, MemberListQuery, UpdateMemberInput } from "../types";

type MemberDraft = {
  name: string;
  officeNames: string;
  position: string;
  contractEmploymentType: string;
  contractCategory: string;
  contractCompensationType: string;
  licenseExpiry: string;
  employmentStatus: EmploymentStatus;
};

type MembersScreenProps = {
  filters: MemberListQuery;
  members: Member[];
  isSubmitting: boolean;
  onFiltersChange: (filters: MemberListQuery) => void;
  onCreateMember: (input: CreateMemberInput) => Promise<void>;
  onUpdateMember: (memberId: string, input: UpdateMemberInput) => Promise<void>;
};

function officeNamesToText(officeNames: string[]) {
  return officeNames.join(", ");
}

function parseOfficeNames(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function buildMemberDraft(member: Member): MemberDraft {
  return {
    name: member.name,
    officeNames: officeNamesToText(member.officeNames),
    position: member.position,
    contractEmploymentType: member.contractEmploymentType,
    contractCategory: member.contractCategory,
    contractCompensationType: member.contractCompensationType,
    licenseExpiry: member.licenseExpiry,
    employmentStatus: member.employmentStatus,
  };
}

export function MembersScreen({
  filters,
  members,
  isSubmitting,
  onFiltersChange,
  onCreateMember,
  onUpdateMember,
}: MembersScreenProps) {
  const hasActiveFilters = Object.values(filters).some(Boolean);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const [form, setForm] = useState<MemberDraft>({
    name: "",
    officeNames: "",
    position: "",
    contractEmploymentType: "",
    contractCategory: "",
    contractCompensationType: "",
    licenseExpiry: "",
    employmentStatus: "active",
  });
  const [drafts, setDrafts] = useState<Record<string, MemberDraft>>({});

  return (
    <div className="space-y-6">
      <div className="rounded-[32px] bg-paper p-6 shadow-panel">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Members</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">ドライバー管理</h2>
          </div>
          <p className="text-xs uppercase tracking-[0.18em] text-slate-400">{members.length} 件表示</p>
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
            メンバーID
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              onChange={(event) => onFiltersChange({ ...filters, memberId: event.target.value || undefined })}
              value={filters.memberId ?? ""}
            />
          </label>
          <label className="text-sm text-slate-600">
            在籍状態
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              onChange={(event) =>
                onFiltersChange({
                  ...filters,
                  employmentStatus: (event.target.value || undefined) as EmploymentStatus | undefined,
                })
              }
              value={filters.employmentStatus ?? ""}
            >
              <option value="">すべて</option>
              <option value="active">active</option>
              <option value="inactive">inactive</option>
            </select>
          </label>
          <label className="text-sm text-slate-600">
            営業所
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              onChange={(event) => onFiltersChange({ ...filters, officeName: event.target.value || undefined })}
              value={filters.officeName ?? ""}
            />
          </label>
        </div>
      </div>

      <div className="rounded-[32px] bg-paper p-6 shadow-panel">
        <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Create Member</p>
        <h3 className="mt-2 text-xl font-semibold text-ink">ドライバー登録</h3>
        <form
          className="mt-5 grid gap-4 rounded-[28px] bg-mist p-5 lg:grid-cols-[1.1fr_1.1fr_180px_180px_220px_220px_220px_180px_auto]"
          onSubmit={async (event) => {
            event.preventDefault();
            await onCreateMember({
              name: form.name.trim(),
              officeNames: parseOfficeNames(form.officeNames),
              position: form.position.trim(),
              contractEmploymentType: form.contractEmploymentType.trim(),
              contractCategory: form.contractCategory.trim(),
              contractCompensationType: form.contractCompensationType.trim(),
              licenseExpiry: form.licenseExpiry || undefined,
              employmentStatus: form.employmentStatus,
            });
            setForm({
              name: "",
              officeNames: "",
              position: "",
              contractEmploymentType: "",
              contractCategory: "",
              contractCompensationType: "",
              licenseExpiry: "",
              employmentStatus: "active",
            });
          }}
        >
          <label className="text-sm text-slate-600">
            氏名
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              ref={nameInputRef}
              required
              value={form.name}
            />
          </label>
          <label className="text-sm text-slate-600">
            営業所
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, officeNames: event.target.value }))}
              placeholder="豊橋本社, 豊川営業所"
              value={form.officeNames}
            />
          </label>
          <label className="text-sm text-slate-600">
            役職
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, position: event.target.value }))}
              value={form.position}
            />
          </label>
          <label className="text-sm text-slate-600">
            雇用形態
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, contractEmploymentType: event.target.value }))}
              placeholder="業務委託"
              value={form.contractEmploymentType}
            />
          </label>
          <label className="text-sm text-slate-600">
            契約種別
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, contractCategory: event.target.value }))}
              placeholder="配送業務委託契約"
              value={form.contractCategory}
            />
          </label>
          <label className="text-sm text-slate-600">
            標準報酬条件
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, contractCompensationType: event.target.value }))}
              placeholder="出来高制"
              value={form.contractCompensationType}
            />
          </label>
          <label className="text-sm text-slate-600">
            免許期限
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, licenseExpiry: event.target.value }))}
              type="date"
              value={form.licenseExpiry}
            />
          </label>
          <label className="text-sm text-slate-600">
            在籍状態
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) =>
                setForm((current) => ({ ...current, employmentStatus: event.target.value as EmploymentStatus }))
              }
              value={form.employmentStatus}
            >
              <option value="active">active</option>
              <option value="inactive">inactive</option>
            </select>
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
        {members.map((member) => {
          const draft = drafts[member.memberId] ?? buildMemberDraft(member);
          return (
            <article key={member.memberId} className="rounded-3xl border border-slate-200 bg-paper p-5 shadow-panel">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{member.memberId}</p>
                  <h3 className="mt-2 text-lg font-semibold text-ink">{member.name}</h3>
                </div>
                <StatusPill
                  label={member.employmentStatus === "active" ? "在籍" : "停止"}
                  tone={member.employmentStatus === "active" ? "good" : "neutral"}
                />
              </div>
              <div className="mt-5 grid gap-4">
                <label className="text-sm text-slate-600">
                  氏名
                  <input
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [member.memberId]: { ...draft, name: event.target.value },
                      }))
                    }
                    value={draft.name}
                  />
                </label>
                <label className="text-sm text-slate-600">
                  営業所
                  <input
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [member.memberId]: { ...draft, officeNames: event.target.value },
                      }))
                    }
                    value={draft.officeNames}
                  />
                </label>
                <div className="grid gap-4 md:grid-cols-3">
                  <label className="text-sm text-slate-600">
                    役職
                    <input
                      className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                      disabled={isSubmitting}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [member.memberId]: { ...draft, position: event.target.value },
                        }))
                      }
                      value={draft.position}
                    />
                  </label>
                  <label className="text-sm text-slate-600">
                    雇用形態
                    <input
                      className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                      disabled={isSubmitting}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [member.memberId]: { ...draft, contractEmploymentType: event.target.value },
                        }))
                      }
                      value={draft.contractEmploymentType}
                    />
                  </label>
                  <label className="text-sm text-slate-600">
                    契約種別
                    <input
                      className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                      disabled={isSubmitting}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [member.memberId]: { ...draft, contractCategory: event.target.value },
                        }))
                      }
                      value={draft.contractCategory}
                    />
                  </label>
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                  <label className="text-sm text-slate-600">
                    標準報酬条件
                    <input
                      className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                      disabled={isSubmitting}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [member.memberId]: { ...draft, contractCompensationType: event.target.value },
                        }))
                      }
                      value={draft.contractCompensationType}
                    />
                  </label>
                  <label className="text-sm text-slate-600">
                    免許期限
                    <input
                      className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                      disabled={isSubmitting}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [member.memberId]: { ...draft, licenseExpiry: event.target.value },
                        }))
                      }
                      type="date"
                      value={draft.licenseExpiry}
                    />
                  </label>
                  <label className="text-sm text-slate-600">
                    在籍状態
                    <select
                      className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                      disabled={isSubmitting}
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [member.memberId]: {
                            ...draft,
                            employmentStatus: event.target.value as EmploymentStatus,
                          },
                        }))
                      }
                      value={draft.employmentStatus}
                    >
                      <option value="active">active</option>
                      <option value="inactive">inactive</option>
                    </select>
                  </label>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-slate-500">
                    所属: {member.officeNames.join(" / ") || "未設定"} / 契約: {member.contractCategory || "未設定"}
                  </p>
                  <button
                    className="rounded-full bg-lagoon px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                    disabled={isSubmitting}
                    onClick={() =>
                      void onUpdateMember(member.memberId, {
                        name: draft.name.trim(),
                        officeNames: parseOfficeNames(draft.officeNames),
                        position: draft.position.trim(),
                        contractEmploymentType: draft.contractEmploymentType.trim(),
                        contractCategory: draft.contractCategory.trim(),
                        contractCompensationType: draft.contractCompensationType.trim(),
                        licenseExpiry: draft.licenseExpiry || undefined,
                        employmentStatus: draft.employmentStatus,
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
        {members.length === 0 && (
          <EmptyState
            actionLabel={hasActiveFilters ? "絞り込みをクリア" : "ドライバー登録を始める"}
            description={
              hasActiveFilters
                ? "条件に一致するドライバーはありません。絞り込みを戻して再確認してください。"
                : "まだドライバー情報は登録されていません。上の登録フォームから追加できます。"
            }
            onAction={() => {
              if (hasActiveFilters) {
                onFiltersChange({});
                return;
              }
              nameInputRef.current?.focus();
            }}
            title={hasActiveFilters ? "該当ドライバーなし" : "ドライバー未登録"}
          />
        )}
      </div>
    </div>
  );
}
