import { useEffect, useState } from "react";
import { EmptyState } from "../components/EmptyState";
import { StatusPill } from "../components/StatusPill";
import {
  formatDocumentStatusLabel,
  formatDocumentTargetRoleLabel,
  formatDocumentTypeLabel,
} from "../document-labels";
import { buildDocumentTemplate, resolveMember } from "../document-templates";
import type {
  CompanySettings,
  CreateDocumentInput,
  Document,
  DocumentListQuery,
  DocumentStatus,
  DocumentTargetRole,
  DocumentType,
  Member,
  UpdateDocumentInput,
} from "../types";

type DocumentDraft = {
  title: string;
  documentType: DocumentType;
  targetRole: DocumentTargetRole;
  memberId: string;
  documentDate: string;
  fileName: string;
  downloadUrl: string;
  note: string;
  detailItemsText: string;
  status: DocumentStatus;
};

type ContractPreset = {
  officeName: string;
  employmentType: string;
  contractCategory: string;
  compensationType: string;
};

type DocumentsScreenProps = {
  companySettings: CompanySettings | null;
  documents: Document[];
  filters: DocumentListQuery;
  isSubmitting: boolean;
  members: Member[];
  onCreateDocument: (input: CreateDocumentInput) => Promise<void>;
  onFiltersChange: (filters: DocumentListQuery) => void;
  onGenerateDocumentPdf: (documentId: string) => Promise<void>;
  onOpenDocumentFile: (documentId: string) => Promise<void>;
  onOpenDocumentPrintPreview: (documentId: string) => Promise<void>;
  onOpenDocumentPreview: (documentId: string) => Promise<void>;
  onUpdateDocument: (documentId: string, input: UpdateDocumentInput) => Promise<void>;
};

const documentTypes: DocumentType[] = ["contract", "invoice", "payroll_statement", "notice", "other"];
const documentStatuses: DocumentStatus[] = ["draft", "issued", "acknowledged", "archived"];
const documentTargetRoles: DocumentTargetRole[] = ["admin", "driver"];

function statusTone(status: DocumentStatus) {
  switch (status) {
    case "archived":
      return "neutral" as const;
    case "acknowledged":
      return "good" as const;
    case "issued":
      return "warn" as const;
    default:
      return "danger" as const;
  }
}

function buildDraft(document: Document): DocumentDraft {
  return {
    title: document.title,
    documentType: document.documentType,
    targetRole: document.targetRole,
    memberId: document.memberId ?? "",
    documentDate: document.documentDate,
    fileName: document.fileName,
    downloadUrl: document.downloadUrl ?? "",
    note: document.note,
    detailItemsText: document.detailItems.map((item) => `${item.label}: ${item.value}`).join("\n"),
    status: document.status,
  };
}

function parseDetailItems(input: string) {
  return input
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const separatorIndex = line.indexOf(":");
      if (separatorIndex < 0) {
        return { label: "項目", value: line };
      }
      return {
        label: line.slice(0, separatorIndex).trim() || "項目",
        value: line.slice(separatorIndex + 1).trim() || "-",
      };
    });
}

function deriveContractPreset(params: {
  companySettings: CompanySettings | null;
  current: ContractPreset;
  member?: Member;
}) {
  const { companySettings, current, member } = params;
  const defaults = companySettings?.documentTexts;
  const preferredOffice = member?.officeNames[0] || defaults?.contractOfficeOptions[0] || "";
  const preferredEmploymentType =
    member?.contractEmploymentType || current.employmentType || defaults?.contractEmploymentOptions[0] || "";
  const preferredContractCategory = member?.contractCategory || current.contractCategory || "一般契約";
  const preferredCompensationType =
    member?.contractCompensationType || current.compensationType || defaults?.contractCompensationOptions[0] || "";

  return {
    officeName: preferredOffice,
    employmentType: preferredEmploymentType,
    contractCategory: preferredContractCategory,
    compensationType: preferredCompensationType,
  };
}

export function DocumentsScreen({
  companySettings,
  documents,
  filters,
  isSubmitting,
  members,
  onCreateDocument,
  onFiltersChange,
  onGenerateDocumentPdf,
  onOpenDocumentFile,
  onOpenDocumentPrintPreview,
  onOpenDocumentPreview,
  onUpdateDocument,
}: DocumentsScreenProps) {
  const hasActiveFilters = Object.values(filters).some(Boolean);
  const contractOptions = companySettings?.documentTexts;
  const [form, setForm] = useState<DocumentDraft>({
    title: "",
    documentType: "contract",
    targetRole: "driver",
    memberId: members[0]?.memberId ?? "",
    documentDate: "",
    fileName: "",
    downloadUrl: "",
    note: "",
    detailItemsText: "",
    status: "draft",
  });
  const [drafts, setDrafts] = useState<Record<string, DocumentDraft>>({});
  const [contractPreset, setContractPreset] = useState<ContractPreset>({
    officeName: contractOptions?.contractOfficeOptions[0] ?? "",
    employmentType: contractOptions?.contractEmploymentOptions[0] ?? "",
    contractCategory: "",
    compensationType: contractOptions?.contractCompensationOptions[0] ?? "",
  });
  const selectedMember = members.find((member) => member.memberId === form.memberId);

  useEffect(() => {
    setContractPreset({
      officeName: contractOptions?.contractOfficeOptions[0] ?? "",
      employmentType: contractOptions?.contractEmploymentOptions[0] ?? "",
      contractCategory: "",
      compensationType: contractOptions?.contractCompensationOptions[0] ?? "",
    });
  }, [contractOptions]);

  useEffect(() => {
    if (form.documentType !== "contract") {
      return;
    }

    setContractPreset((current) =>
      deriveContractPreset({
        companySettings,
        current,
        member: selectedMember,
      }),
    );
  }, [companySettings, form.documentType, selectedMember]);

  function applyTemplateToForm() {
    const template = buildDocumentTemplate({
      companySettings,
      contractPreset,
      documentType: form.documentType,
      member: resolveMember(members, form.memberId),
      documentDate: form.documentDate,
    });
    setForm((current) => ({
      ...current,
      title: template.title,
      fileName: template.fileName,
      note: template.note,
      detailItemsText: template.detailItemsText,
    }));
  }

  function applyTemplateToDraft(documentId: string, draft: DocumentDraft) {
    const template = buildDocumentTemplate({
      companySettings,
      documentType: draft.documentType,
      member: resolveMember(members, draft.memberId),
      documentDate: draft.documentDate,
    });
    setDrafts((current) => ({
      ...current,
      [documentId]: {
        ...draft,
        title: template.title,
        fileName: template.fileName,
        note: template.note,
        detailItemsText: template.detailItemsText,
      },
    }));
  }

  return (
    <div className="space-y-6">
      <div className="rounded-[32px] bg-paper p-6 shadow-panel">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Documents</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink">書類管理</h2>
          </div>
          <p className="text-xs uppercase tracking-[0.18em] text-slate-400">{documents.length} 件表示</p>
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
            対象者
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
            種別
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              onChange={(event) =>
                onFiltersChange({ ...filters, documentType: (event.target.value || undefined) as DocumentType | undefined })
              }
              value={filters.documentType ?? ""}
            >
              <option value="">すべて</option>
                  {documentTypes.map((documentType) => (
                    <option key={documentType} value={documentType}>
                      {formatDocumentTypeLabel(documentType)}
                    </option>
                  ))}
                </select>
          </label>
          <label className="text-sm text-slate-600">
            ステータス
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              onChange={(event) =>
                onFiltersChange({ ...filters, status: (event.target.value || undefined) as DocumentStatus | undefined })
              }
              value={filters.status ?? ""}
            >
              <option value="">すべて</option>
              {documentStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-600">
            宛先
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              onChange={(event) =>
                onFiltersChange({ ...filters, targetRole: (event.target.value || undefined) as DocumentTargetRole | undefined })
              }
              value={filters.targetRole ?? ""}
            >
              <option value="">すべて</option>
              {documentTargetRoles.map((targetRole) => (
                <option key={targetRole} value={targetRole}>
                  {targetRole}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="rounded-[32px] bg-paper p-6 shadow-panel">
        <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Create Document</p>
        <h3 className="mt-2 text-xl font-semibold text-ink">書類登録</h3>
        <form
          className="mt-5 grid gap-4 rounded-[28px] bg-mist p-5 lg:grid-cols-[1.3fr_160px_140px_180px_140px_1fr_1fr_1fr_auto]"
          onSubmit={async (event) => {
            event.preventDefault();
            await onCreateDocument({
              title: form.title.trim(),
              documentType: form.documentType,
              targetRole: form.targetRole,
              memberId: form.memberId || null,
              documentDate: form.documentDate.trim(),
              fileName: form.fileName.trim(),
              downloadUrl: form.downloadUrl.trim() || null,
              note: form.note.trim(),
              detailItems: parseDetailItems(form.detailItemsText),
              status: form.status,
            });
            setForm((current) => ({
              ...current,
              title: "",
              documentDate: "",
              fileName: "",
              downloadUrl: "",
              note: "",
              detailItemsText: "",
              status: "draft",
            }));
          }}
        >
          {form.documentType === "contract" && (
            <div className="rounded-[24px] border border-slate-200 bg-white/80 p-4 lg:col-span-9">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Contract Presets</p>
              <p className="mt-2 text-sm text-slate-500">
                対象者を選ぶと、所属は member 情報の先頭営業所を優先して初期反映します。
              </p>
              <div className="mt-3 grid gap-3 md:grid-cols-3">
                <label className="text-sm text-slate-600">
                  契約種別
                  <input
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setContractPreset((current) => ({
                        ...current,
                        contractCategory: event.target.value,
                      }))
                    }
                    placeholder="配送業務委託契約"
                    value={contractPreset.contractCategory}
                  />
                </label>
                <label className="text-sm text-slate-600">
                  所属候補
                  <select
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setContractPreset((current) => ({
                        ...current,
                        officeName: event.target.value,
                      }))
                    }
                    value={contractPreset.officeName}
                  >
                    {contractOptions?.contractOfficeOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <label className="text-sm text-slate-600">
                  雇用形態候補
                  <select
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setContractPreset((current) => ({
                        ...current,
                        employmentType: event.target.value,
                      }))
                    }
                    value={contractPreset.employmentType}
                  >
                    {contractOptions?.contractEmploymentOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm text-slate-600">
                  報酬条件候補
                  <select
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setContractPreset((current) => ({
                        ...current,
                        compensationType: event.target.value,
                      }))
                    }
                    value={contractPreset.compensationType}
                  >
                    {contractOptions?.contractCompensationOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          )}
          <label className="text-sm text-slate-600">
            タイトル
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              required
              value={form.title}
            />
          </label>
          <label className="text-sm text-slate-600">
            種別
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, documentType: event.target.value as DocumentType }))}
              value={form.documentType}
            >
              {documentTypes.map((documentType) => (
                <option key={documentType} value={documentType}>
                  {documentType}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-600">
            宛先
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, targetRole: event.target.value as DocumentTargetRole }))}
              value={form.targetRole}
            >
              {documentTargetRoles.map((targetRole) => (
                <option key={targetRole} value={targetRole}>
                  {targetRole}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-600">
            対象者
            <select
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, memberId: event.target.value }))}
              value={form.memberId}
            >
              <option value="">共通</option>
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
              onChange={(event) => setForm((current) => ({ ...current, documentDate: event.target.value }))}
              required
              value={form.documentDate}
            />
          </label>
          <label className="text-sm text-slate-600">
            ファイル名
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, fileName: event.target.value }))}
              required
              value={form.fileName}
            />
          </label>
          <label className="text-sm text-slate-600">
            URL
            <input
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, downloadUrl: event.target.value }))}
              value={form.downloadUrl}
            />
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
            className="self-end rounded-2xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 disabled:opacity-60"
            disabled={isSubmitting}
            onClick={applyTemplateToForm}
            type="button"
          >
            テンプレート適用
          </button>
          <label className="text-sm text-slate-600 lg:col-span-4">
            明細項目
            <textarea
              className="mt-2 min-h-[110px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
              disabled={isSubmitting}
              onChange={(event) => setForm((current) => ({ ...current, detailItemsText: event.target.value }))}
              placeholder={"契約期間: 2026-04-01 から 2027-03-31\n所属: 豊川営業所"}
              value={form.detailItemsText}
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
        {documents.map((document) => {
          const draft = drafts[document.documentId] ?? buildDraft(document);
          return (
            <article key={document.documentId} className="rounded-[32px] bg-paper p-5 shadow-panel">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{document.documentDate}</p>
                  <h3 className="mt-2 text-lg font-semibold text-ink">{document.title}</h3>
                  <p className="mt-2 text-sm text-slate-500">
                    {document.memberName ?? "共通"} / {formatDocumentTypeLabel(document.documentType)} / {formatDocumentTargetRoleLabel(document.targetRole)}
                  </p>
                </div>
                <StatusPill label={formatDocumentStatusLabel(document.status)} tone={statusTone(document.status)} />
              </div>
              <div className="mt-5 grid gap-3 md:grid-cols-2">
                <label className="text-sm text-slate-600">
                  タイトル
                  <input
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [document.documentId]: { ...draft, title: event.target.value },
                      }))
                    }
                    value={draft.title}
                  />
                </label>
                <label className="text-sm text-slate-600">
                  ファイル名
                  <input
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [document.documentId]: { ...draft, fileName: event.target.value },
                      }))
                    }
                    value={draft.fileName}
                  />
                </label>
                <label className="text-sm text-slate-600">
                  種別
                  <select
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [document.documentId]: { ...draft, documentType: event.target.value as DocumentType },
                      }))
                    }
                    value={draft.documentType}
                  >
                    {documentTypes.map((documentType) => (
                      <option key={documentType} value={documentType}>
                        {formatDocumentTypeLabel(documentType)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm text-slate-600">
                  ステータス
                  <select
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [document.documentId]: { ...draft, status: event.target.value as DocumentStatus },
                      }))
                    }
                    value={draft.status}
                  >
                    {documentStatuses.map((status) => (
                      <option key={status} value={status}>
                        {formatDocumentStatusLabel(status)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm text-slate-600">
                  宛先
                  <select
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [document.documentId]: { ...draft, targetRole: event.target.value as DocumentTargetRole },
                      }))
                    }
                    value={draft.targetRole}
                  >
                    {documentTargetRoles.map((targetRole) => (
                      <option key={targetRole} value={targetRole}>
                        {formatDocumentTargetRoleLabel(targetRole)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm text-slate-600">
                  対象者
                  <select
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [document.documentId]: { ...draft, memberId: event.target.value },
                      }))
                    }
                    value={draft.memberId}
                  >
                    <option value="">共通</option>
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
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [document.documentId]: { ...draft, documentDate: event.target.value },
                      }))
                    }
                    value={draft.documentDate}
                  />
                </label>
                <label className="text-sm text-slate-600">
                  URL
                  <input
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                    disabled={isSubmitting}
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [document.documentId]: { ...draft, downloadUrl: event.target.value },
                      }))
                    }
                    value={draft.downloadUrl}
                  />
                </label>
              </div>
              <label className="mt-3 block text-sm text-slate-600">
                メモ
                <textarea
                  className="mt-2 min-h-[96px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                  disabled={isSubmitting}
                  onChange={(event) =>
                    setDrafts((current) => ({
                      ...current,
                      [document.documentId]: { ...draft, note: event.target.value },
                    }))
                  }
                  value={draft.note}
                />
              </label>
              <label className="mt-3 block text-sm text-slate-600">
                明細項目
                <textarea
                  className="mt-2 min-h-[120px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                  disabled={isSubmitting}
                  onChange={(event) =>
                    setDrafts((current) => ({
                      ...current,
                      [document.documentId]: { ...draft, detailItemsText: event.target.value },
                    }))
                  }
                  value={draft.detailItemsText}
                />
              </label>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-slate-500">
                  {document.downloadUrl?.startsWith("http") ? (
                    <a className="font-semibold text-lagoon underline decoration-slate-300 underline-offset-4" href={document.downloadUrl} rel="noreferrer" target="_blank">
                      現在のファイルを開く
                    </a>
                  ) : document.downloadUrl ? (
                    <button
                      className="font-semibold text-lagoon underline decoration-slate-300 underline-offset-4"
                      onClick={() => void onOpenDocumentFile(document.documentId)}
                      type="button"
                    >
                      現在のファイルを開く
                    </button>
                  ) : (
                    "URL 未設定"
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60"
                    disabled={isSubmitting}
                    onClick={() => void onOpenDocumentPreview(document.documentId)}
                    type="button"
                  >
                    プレビュー
                  </button>
                  <button
                    className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60"
                    disabled={isSubmitting}
                    onClick={() => void onOpenDocumentPrintPreview(document.documentId)}
                    type="button"
                  >
                    印刷用
                  </button>
                  <button
                    className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60"
                    disabled={isSubmitting}
                    onClick={() => applyTemplateToDraft(document.documentId, draft)}
                    type="button"
                  >
                    テンプレート再適用
                  </button>
                  <button
                    className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60"
                    disabled={isSubmitting}
                    onClick={() => void onGenerateDocumentPdf(document.documentId)}
                    type="button"
                  >
                    {document.downloadUrl ? "PDF再生成" : "PDF生成"}
                  </button>
                  <button
                    className="rounded-2xl bg-pine px-4 py-2 text-sm font-semibold text-paper disabled:opacity-60"
                    disabled={isSubmitting}
                    onClick={() =>
                      void onUpdateDocument(document.documentId, {
                        title: draft.title.trim(),
                        documentType: draft.documentType,
                        targetRole: draft.targetRole,
                        memberId: draft.memberId || null,
                        documentDate: draft.documentDate.trim(),
                        fileName: draft.fileName.trim(),
                        downloadUrl: draft.downloadUrl.trim() || null,
                        note: draft.note.trim(),
                        detailItems: parseDetailItems(draft.detailItemsText),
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
      </div>

      {documents.length === 0 && (
        <EmptyState
          actionLabel={hasActiveFilters ? "条件をクリア" : "書類を登録"}
          description={hasActiveFilters ? "条件に一致する書類がありません。" : "契約書、請求書、通知文書をここから登録できます。"}
          onAction={() => {
            if (hasActiveFilters) {
              onFiltersChange({});
            } else {
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }}
          title="書類なし"
        />
      )}
    </div>
  );
}
