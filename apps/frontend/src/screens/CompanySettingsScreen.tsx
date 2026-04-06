import { useEffect, useMemo, useState } from "react";
import type { CompanySettings, UpdateCompanySettingsInput } from "../types";

type CompanySettingsScreenProps = {
  isSubmitting: boolean;
  settings: CompanySettings | null;
  onUpdateCompanySettings: (input: UpdateCompanySettingsInput) => Promise<void>;
};

type CompanySettingsDraft = {
  companyName: string;
  numberPrefix: string;
  taxRatePercent: string;
  dueDay: string;
  dueMonthOffset: string;
  headerNote: string;
  contractIntro: string;
  contractClosingNote: string;
  contractTitleTemplate: string;
  contractPeriodMonths: string;
  contractOfficeOptions: string;
  contractEmploymentOptions: string;
  contractCompensationOptions: string;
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

function buildDraft(settings: CompanySettings | null): CompanySettingsDraft {
  return {
    companyName: settings?.companyName ?? "",
    numberPrefix: settings?.invoiceRules.numberPrefix ?? "INV",
    taxRatePercent: String(settings?.invoiceRules.taxRatePercent ?? 10),
    dueDay: settings?.invoiceRules.dueDay ?? "EOM",
    dueMonthOffset: String(settings?.invoiceRules.dueMonthOffset ?? 0),
    headerNote: settings?.documentTexts.headerNote ?? "",
    contractIntro: settings?.documentTexts.contractIntro ?? "",
    contractClosingNote: settings?.documentTexts.contractClosingNote ?? "",
    contractTitleTemplate: settings?.documentTexts.contractTitleTemplate ?? "",
    contractPeriodMonths: String(settings?.documentTexts.contractPeriodMonths ?? 12),
    contractOfficeOptions: settings?.documentTexts.contractOfficeOptions.join("\n") ?? "",
    contractEmploymentOptions: settings?.documentTexts.contractEmploymentOptions.join("\n") ?? "",
    contractCompensationOptions: settings?.documentTexts.contractCompensationOptions.join("\n") ?? "",
    contractDefaultBody: settings?.documentTexts.contractDefaultBody ?? "",
    invoiceIntro: settings?.documentTexts.invoiceIntro ?? "",
    invoiceClosingNote: settings?.documentTexts.invoiceClosingNote ?? "",
    payrollIntro: settings?.documentTexts.payrollIntro ?? "",
    payrollClosingNote: settings?.documentTexts.payrollClosingNote ?? "",
    noticeIntro: settings?.documentTexts.noticeIntro ?? "",
    noticeClosingNote: settings?.documentTexts.noticeClosingNote ?? "",
    noticeDefaultBody: settings?.documentTexts.noticeDefaultBody ?? "",
    reportIntro: settings?.documentTexts.reportIntro ?? "",
    reportClosingNote: settings?.documentTexts.reportClosingNote ?? "",
    reportDefaultBody: settings?.documentTexts.reportDefaultBody ?? "",
    rollcallIntro: settings?.documentTexts.rollcallIntro ?? "",
    rollcallClosingNote: settings?.documentTexts.rollcallClosingNote ?? "",
    rollcallDefaultBody: settings?.documentTexts.rollcallDefaultBody ?? "",
    otherIntro: settings?.documentTexts.otherIntro ?? "",
    otherClosingNote: settings?.documentTexts.otherClosingNote ?? "",
    otherDefaultBody: settings?.documentTexts.otherDefaultBody ?? "",
    issuerSignatureNote: settings?.documentTexts.issuerSignatureNote ?? "",
    recipientSignatureNote: settings?.documentTexts.recipientSignatureNote ?? "",
  };
}

function replacePreviewTokens(template: string, companyName: string) {
  return template
    .replaceAll("{{companyName}}", companyName || "会社名")
    .replaceAll("{{recipientName}}", "高橋 剛")
    .replaceAll("{{documentTitle}}", "4月シフト通知書")
    .replaceAll("{{documentDate}}", "2026-04-06")
    .replaceAll("{{contractStartDate}}", "2026-04-06")
    .replaceAll("{{contractEndDate}}", "2027-04-05")
    .replaceAll("{{defaultOfficeName}}", "豊川営業所")
    .replaceAll("{{defaultEmploymentType}}", "業務委託")
    .replaceAll("{{memberContractEmploymentType}}", "業務委託")
    .replaceAll("{{memberContractCategory}}", "配送業務委託契約")
    .replaceAll("{{defaultCompensationType}}", "月額固定")
    .replaceAll("{{memberContractCompensationType}}", "出来高制")
    .replaceAll("{{memberOfficeName}}", "豊川営業所")
    .replaceAll("{{memberPosition}}", "ドライバー");
}

function contractPreviewPeriod(monthsText: string) {
  const months = Math.max(Number(monthsText) || 12, 1);
  const start = new Date(Date.UTC(2026, 3, 6));
  const end = new Date(Date.UTC(2026, 3 + months, 6));
  end.setUTCDate(end.getUTCDate() - 1);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

function TextAreaField(props: {
  disabled: boolean;
  label: string;
  rows?: number;
  value: string;
  onChange: (value: string) => void;
}) {
  const { disabled, label, rows = 3, value, onChange } = props;
  return (
    <label className="text-sm text-slate-600">
      {label}
      <textarea
        className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        value={value}
      />
    </label>
  );
}

function parseOptionLines(value: string) {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function CompanySettingsScreen({
  isSubmitting,
  settings,
  onUpdateCompanySettings,
}: CompanySettingsScreenProps) {
  const [draft, setDraft] = useState<CompanySettingsDraft>(() => buildDraft(settings));

  useEffect(() => {
    setDraft(buildDraft(settings));
  }, [settings]);

  const previewNumber = useMemo(() => {
    const prefix = draft.numberPrefix.trim() || "INV";
    return `${prefix}-202603-pay_001`;
  }, [draft.numberPrefix]);

  const previewDueDate = useMemo(() => {
    const base = new Date(Date.UTC(2026, 2, 1));
    const offset = Number(draft.dueMonthOffset);
    const dueDay = draft.dueDay.trim().toUpperCase();
    const target = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + (Number.isFinite(offset) ? offset : 0), 1));
    const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
    const day = dueDay === "EOM" ? lastDay : Math.min(Math.max(Number(dueDay) || lastDay, 1), lastDay);
    return new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), day)).toISOString().slice(0, 10);
  }, [draft.dueDay, draft.dueMonthOffset]);

  const previewContractPeriod = useMemo(() => contractPreviewPeriod(draft.contractPeriodMonths), [draft.contractPeriodMonths]);

  return (
    <div className="space-y-6">
      <section className="rounded-[32px] bg-paper p-6 shadow-panel">
        <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Company</p>
        <h2 className="mt-2 text-2xl font-semibold text-ink">会社設定</h2>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
          会社名、請求ルール、帳票文言を tenant 単位で保持します。請求書だけでなく、通知書や PDF 署名欄の表現もここで揃えます。
        </p>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <form
          className="rounded-[32px] bg-paper p-6 shadow-panel"
          onSubmit={async (event) => {
            event.preventDefault();
            await onUpdateCompanySettings({
              companyName: draft.companyName.trim(),
              invoiceRules: {
                numberPrefix: draft.numberPrefix.trim(),
                taxRatePercent: Number(draft.taxRatePercent),
                dueDay: draft.dueDay.trim().toUpperCase(),
                dueMonthOffset: Number(draft.dueMonthOffset),
              },
              documentTexts: {
                headerNote: draft.headerNote,
                contractIntro: draft.contractIntro,
                contractClosingNote: draft.contractClosingNote,
                contractTitleTemplate: draft.contractTitleTemplate,
                contractPeriodMonths: Number(draft.contractPeriodMonths),
                contractOfficeOptions: parseOptionLines(draft.contractOfficeOptions),
                contractEmploymentOptions: parseOptionLines(draft.contractEmploymentOptions),
                contractCompensationOptions: parseOptionLines(draft.contractCompensationOptions),
                contractDefaultBody: draft.contractDefaultBody,
                invoiceIntro: draft.invoiceIntro,
                invoiceClosingNote: draft.invoiceClosingNote,
                payrollIntro: draft.payrollIntro,
                payrollClosingNote: draft.payrollClosingNote,
                noticeIntro: draft.noticeIntro,
                noticeClosingNote: draft.noticeClosingNote,
                noticeDefaultBody: draft.noticeDefaultBody,
                reportIntro: draft.reportIntro,
                reportClosingNote: draft.reportClosingNote,
                reportDefaultBody: draft.reportDefaultBody,
                rollcallIntro: draft.rollcallIntro,
                rollcallClosingNote: draft.rollcallClosingNote,
                rollcallDefaultBody: draft.rollcallDefaultBody,
                otherIntro: draft.otherIntro,
                otherClosingNote: draft.otherClosingNote,
                otherDefaultBody: draft.otherDefaultBody,
                issuerSignatureNote: draft.issuerSignatureNote,
                recipientSignatureNote: draft.recipientSignatureNote,
              },
            });
          }}
        >
          <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Tenant Profile</p>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="text-sm text-slate-600 md:col-span-2">
              会社名
              <input
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                disabled={isSubmitting}
                onChange={(event) => setDraft((current) => ({ ...current, companyName: event.target.value }))}
                required
                value={draft.companyName}
              />
            </label>
            <label className="text-sm text-slate-600">
              請求番号 Prefix
              <input
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                disabled={isSubmitting}
                onChange={(event) => setDraft((current) => ({ ...current, numberPrefix: event.target.value }))}
                required
                value={draft.numberPrefix}
              />
            </label>
            <label className="text-sm text-slate-600">
              消費税率 %
              <input
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                disabled={isSubmitting}
                max="100"
                min="0"
                onChange={(event) => setDraft((current) => ({ ...current, taxRatePercent: event.target.value }))}
                required
                type="number"
                value={draft.taxRatePercent}
              />
            </label>
            <label className="text-sm text-slate-600">
              支払期限日
              <input
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                disabled={isSubmitting}
                onChange={(event) => setDraft((current) => ({ ...current, dueDay: event.target.value }))}
                placeholder="EOM または 31"
                required
                value={draft.dueDay}
              />
            </label>
            <label className="text-sm text-slate-600">
              支払期限月オフセット
              <input
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                disabled={isSubmitting}
                max="12"
                min="0"
                onChange={(event) => setDraft((current) => ({ ...current, dueMonthOffset: event.target.value }))}
                required
                type="number"
                value={draft.dueMonthOffset}
              />
            </label>
          </div>

          <div className="mt-8">
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Document Texts</p>
            <div className="mt-4 grid gap-4">
              <TextAreaField
                disabled={isSubmitting}
                label="書類ヘッダ文言"
                onChange={(value) => setDraft((current) => ({ ...current, headerNote: value }))}
                rows={3}
                value={draft.headerNote}
              />
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <TextAreaField
                disabled={isSubmitting}
                label="契約書の導入文"
                onChange={(value) => setDraft((current) => ({ ...current, contractIntro: value }))}
                value={draft.contractIntro}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="契約書の締め文"
                onChange={(value) => setDraft((current) => ({ ...current, contractClosingNote: value }))}
                value={draft.contractClosingNote}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="契約書タイトル雛形"
                onChange={(value) => setDraft((current) => ({ ...current, contractTitleTemplate: value }))}
                value={draft.contractTitleTemplate}
              />
              <label className="text-sm text-slate-600">
                契約期間(月数)
                <input
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3"
                  disabled={isSubmitting}
                  min="1"
                  max="60"
                  onChange={(event) => setDraft((current) => ({ ...current, contractPeriodMonths: event.target.value }))}
                  type="number"
                  value={draft.contractPeriodMonths}
                />
              </label>
              <TextAreaField
                disabled={isSubmitting}
                label="契約書: 所属候補"
                onChange={(value) => setDraft((current) => ({ ...current, contractOfficeOptions: value }))}
                rows={4}
                value={draft.contractOfficeOptions}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="契約書: 雇用形態候補"
                onChange={(value) => setDraft((current) => ({ ...current, contractEmploymentOptions: value }))}
                rows={4}
                value={draft.contractEmploymentOptions}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="契約書: 報酬条件候補"
                onChange={(value) => setDraft((current) => ({ ...current, contractCompensationOptions: value }))}
                rows={4}
                value={draft.contractCompensationOptions}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="契約書の初期項目テンプレート"
                onChange={(value) => setDraft((current) => ({ ...current, contractDefaultBody: value }))}
                rows={6}
                value={draft.contractDefaultBody}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="請求書の導入文"
                onChange={(value) => setDraft((current) => ({ ...current, invoiceIntro: value }))}
                value={draft.invoiceIntro}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="請求書の締め文"
                onChange={(value) => setDraft((current) => ({ ...current, invoiceClosingNote: value }))}
                value={draft.invoiceClosingNote}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="給与明細の導入文"
                onChange={(value) => setDraft((current) => ({ ...current, payrollIntro: value }))}
                value={draft.payrollIntro}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="給与明細の締め文"
                onChange={(value) => setDraft((current) => ({ ...current, payrollClosingNote: value }))}
                value={draft.payrollClosingNote}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="通知書の導入文"
                onChange={(value) => setDraft((current) => ({ ...current, noticeIntro: value }))}
                value={draft.noticeIntro}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="通知書の締め文"
                onChange={(value) => setDraft((current) => ({ ...current, noticeClosingNote: value }))}
                value={draft.noticeClosingNote}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="報告控えの導入文"
                onChange={(value) => setDraft((current) => ({ ...current, reportIntro: value }))}
                value={draft.reportIntro}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="報告控えの締め文"
                onChange={(value) => setDraft((current) => ({ ...current, reportClosingNote: value }))}
                value={draft.reportClosingNote}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="点呼記録票の導入文"
                onChange={(value) => setDraft((current) => ({ ...current, rollcallIntro: value }))}
                value={draft.rollcallIntro}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="点呼記録票の締め文"
                onChange={(value) => setDraft((current) => ({ ...current, rollcallClosingNote: value }))}
                value={draft.rollcallClosingNote}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="その他書類の導入文"
                onChange={(value) => setDraft((current) => ({ ...current, otherIntro: value }))}
                value={draft.otherIntro}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="その他書類の締め文"
                onChange={(value) => setDraft((current) => ({ ...current, otherClosingNote: value }))}
                value={draft.otherClosingNote}
              />
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <TextAreaField
                disabled={isSubmitting}
                label="通知書の定型文"
                onChange={(value) => setDraft((current) => ({ ...current, noticeDefaultBody: value }))}
                rows={4}
                value={draft.noticeDefaultBody}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="報告控えの定型文"
                onChange={(value) => setDraft((current) => ({ ...current, reportDefaultBody: value }))}
                rows={4}
                value={draft.reportDefaultBody}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="点呼記録票の定型文"
                onChange={(value) => setDraft((current) => ({ ...current, rollcallDefaultBody: value }))}
                rows={4}
                value={draft.rollcallDefaultBody}
              />
              <TextAreaField
                disabled={isSubmitting}
                label="その他書類の定型文"
                onChange={(value) => setDraft((current) => ({ ...current, otherDefaultBody: value }))}
                rows={4}
                value={draft.otherDefaultBody}
              />
              <div className="grid gap-4">
                <TextAreaField
                  disabled={isSubmitting}
                  label="署名欄文言: 発行側"
                  onChange={(value) => setDraft((current) => ({ ...current, issuerSignatureNote: value }))}
                  value={draft.issuerSignatureNote}
                />
                <TextAreaField
                  disabled={isSubmitting}
                  label="署名欄文言: 受領側"
                  onChange={(value) => setDraft((current) => ({ ...current, recipientSignatureNote: value }))}
                  value={draft.recipientSignatureNote}
                />
              </div>
            </div>
          </div>

          <button
            className="mt-6 rounded-2xl bg-pine px-5 py-3 text-sm font-semibold text-paper disabled:opacity-60"
            disabled={isSubmitting || !settings}
            type="submit"
          >
            保存
          </button>
        </form>

        <aside className="rounded-[32px] bg-paper p-6 shadow-panel">
          <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Preview</p>
          <h3 className="mt-2 text-xl font-semibold text-ink">会社設定の反映例</h3>
          <div className="mt-5 space-y-4 rounded-[28px] bg-mist p-5">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">会社名</p>
              <p className="mt-2 text-lg font-semibold text-ink">{draft.companyName || "未設定"}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">請求番号例</p>
              <p className="mt-2 text-lg font-semibold text-ink">{previewNumber}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">税率</p>
              <p className="mt-2 text-lg font-semibold text-ink">{draft.taxRatePercent || "0"}%</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">支払期限例</p>
              <p className="mt-2 text-lg font-semibold text-ink">{previewDueDate}</p>
            </div>
          </div>

          <div className="mt-6 space-y-4 rounded-[28px] border border-slate-200 bg-white p-5">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">書類ヘッダ</p>
              <p className="mt-2 text-sm leading-7 text-slate-700">
                {replacePreviewTokens(draft.headerNote, draft.companyName)}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">契約書タイトル例</p>
              <p className="mt-2 text-sm leading-7 text-slate-700">
                {replacePreviewTokens(draft.contractTitleTemplate, draft.companyName)}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">契約期間例</p>
              <p className="mt-2 text-sm leading-7 text-slate-700">
                {previewContractPeriod.startDate} から {previewContractPeriod.endDate}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">契約書候補値</p>
              <p className="mt-2 text-sm leading-7 text-slate-700">
                所属: {parseOptionLines(draft.contractOfficeOptions)[0] ?? "-"} / 雇用形態: {parseOptionLines(draft.contractEmploymentOptions)[0] ?? "-"} / 報酬条件: {parseOptionLines(draft.contractCompensationOptions)[0] ?? "-"}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">通知書の導入文</p>
              <p className="mt-2 text-sm leading-7 text-slate-700">
                {replacePreviewTokens(draft.noticeIntro, draft.companyName)}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">契約書の初期項目例</p>
              <pre className="mt-2 whitespace-pre-wrap rounded-2xl bg-mist px-4 py-3 text-sm leading-7 text-slate-700">
                {replacePreviewTokens(draft.contractDefaultBody, draft.companyName)
                  .replaceAll("2026-04-06", previewContractPeriod.startDate)
                  .replaceAll("2027-04-05", previewContractPeriod.endDate)
                  .replaceAll("{{defaultOfficeName}}", parseOptionLines(draft.contractOfficeOptions)[0] ?? "未設定")
                  .replaceAll("{{defaultEmploymentType}}", parseOptionLines(draft.contractEmploymentOptions)[0] ?? "未設定")
                  .replaceAll("{{memberContractEmploymentType}}", parseOptionLines(draft.contractEmploymentOptions)[0] ?? "未設定")
                  .replaceAll("{{memberContractCategory}}", "配送業務委託契約")
                  .replaceAll("{{defaultCompensationType}}", parseOptionLines(draft.contractCompensationOptions)[0] ?? "未設定")}
              </pre>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">通知書の定型文</p>
              <p className="mt-2 text-sm leading-7 text-slate-700">
                {replacePreviewTokens(draft.noticeDefaultBody, draft.companyName)}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">通知書の締め文</p>
              <p className="mt-2 text-sm leading-7 text-slate-700">
                {replacePreviewTokens(draft.noticeClosingNote, draft.companyName)}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">報告控えの導入文</p>
              <p className="mt-2 text-sm leading-7 text-slate-700">
                {replacePreviewTokens(draft.reportIntro, draft.companyName)}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-slate-400">点呼記録票の導入文</p>
              <p className="mt-2 text-sm leading-7 text-slate-700">
                {replacePreviewTokens(draft.rollcallIntro, draft.companyName)}
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">署名欄: 発行側</p>
                <p className="mt-2 text-sm leading-7 text-slate-700">{draft.issuerSignatureNote || "-"}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-slate-400">署名欄: 受領側</p>
                <p className="mt-2 text-sm leading-7 text-slate-700">{draft.recipientSignatureNote || "-"}</p>
              </div>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
