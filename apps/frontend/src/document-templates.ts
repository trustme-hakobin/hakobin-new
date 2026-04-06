import type { CompanySettings, DocumentType, Member } from "./types";

type TemplateInput = {
  documentType: DocumentType;
  member?: Member;
  documentDate: string;
  companySettings?: CompanySettings | null;
  contractPreset?: {
    officeName?: string;
    employmentType?: string;
    contractCategory?: string;
    compensationType?: string;
  };
};

function compactDate(documentDate: string) {
  return documentDate ? documentDate.replaceAll("-", "") : "draft";
}

function payrollMonthLabel(documentDate: string) {
  const [year, month] = documentDate.split("-");
  if (!year || !month) {
    return "対象月未設定";
  }
  return `${year}年${month}月分`;
}

function contractPeriod(documentDate: string, months: number) {
  if (!documentDate) {
    return {
      startDate: "未設定",
      endDate: "未設定",
    };
  }

  const [yearText, monthText, dayText] = documentDate.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return {
      startDate: documentDate,
      endDate: "未設定",
    };
  }

  const start = new Date(Date.UTC(year, month - 1, day));
  const end = new Date(Date.UTC(year, month - 1 + months, day));
  end.setUTCDate(end.getUTCDate() - 1);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

export function buildDocumentTemplate(input: TemplateInput) {
  const recipient = input.member?.name ?? "対象者";
  const memberOfficeName = input.member?.officeNames[0] ?? "未設定";
  const memberPosition = input.member?.position ?? "未設定";
  const safeDate = compactDate(input.documentDate);
  const contractMonths = input.companySettings?.documentTexts.contractPeriodMonths ?? 12;
  const { startDate: contractStartDate, endDate: contractEndDate } = contractPeriod(input.documentDate, contractMonths);
  const defaultOfficeName =
    input.contractPreset?.officeName || input.companySettings?.documentTexts.contractOfficeOptions[0] || "未設定";
  const defaultEmploymentType =
    input.contractPreset?.employmentType ||
    input.member?.contractEmploymentType ||
    input.companySettings?.documentTexts.contractEmploymentOptions[0] ||
    "未設定";
  const memberContractCategory = input.contractPreset?.contractCategory || input.member?.contractCategory || "一般契約";
  const defaultCompensationType =
    input.contractPreset?.compensationType ||
    input.member?.contractCompensationType ||
    input.companySettings?.documentTexts.contractCompensationOptions[0] ||
    "未設定";
  const render = (template: string) =>
    template
      .replaceAll("{{companyName}}", input.companySettings?.companyName ?? "会社名")
      .replaceAll("{{recipientName}}", recipient)
      .replaceAll("{{documentDate}}", input.documentDate || "未設定")
      .replaceAll("{{documentTitle}}", `${recipient} 書類`)
      .replaceAll("{{contractStartDate}}", contractStartDate)
      .replaceAll("{{contractEndDate}}", contractEndDate)
      .replaceAll("{{defaultOfficeName}}", defaultOfficeName)
      .replaceAll("{{defaultEmploymentType}}", defaultEmploymentType)
      .replaceAll("{{memberContractEmploymentType}}", input.contractPreset?.employmentType || input.member?.contractEmploymentType || defaultEmploymentType)
      .replaceAll("{{memberContractCategory}}", memberContractCategory)
      .replaceAll("{{defaultCompensationType}}", defaultCompensationType)
      .replaceAll(
        "{{memberContractCompensationType}}",
        input.contractPreset?.compensationType || input.member?.contractCompensationType || defaultCompensationType,
      )
      .replaceAll("{{memberOfficeName}}", memberOfficeName)
      .replaceAll("{{memberPosition}}", memberPosition);

  switch (input.documentType) {
    case "contract":
      return {
        title: render(input.companySettings?.documentTexts.contractTitleTemplate ?? "{{recipientName}} 契約更新書"),
        fileName: `contract-${safeDate}-${recipient}`,
        note: "契約条件をご確認のうえ、署名対応をお願いします。",
        detailItemsText: render(
          input.companySettings?.documentTexts.contractDefaultBody ??
            [
              "契約期間: {{contractStartDate}} から {{contractEndDate}}",
              "対象者: {{recipientName}}",
              "所属: {{defaultOfficeName}}",
              "雇用形態: {{defaultEmploymentType}}",
              "契約種別: {{memberContractCategory}}",
              "報酬条件: {{defaultCompensationType}}",
              "支払日: 毎月末締め翌月末払い",
            ].join("\n"),
        ),
      };
    case "invoice":
      return {
        title: `${payrollMonthLabel(input.documentDate)} 請求書`,
        fileName: `invoice-${safeDate}`,
        note: "請求内容をご確認ください。",
        detailItemsText: [
          "請求先: 合同会社Trust Me",
          `対象月: ${payrollMonthLabel(input.documentDate)}`,
          `発行日: ${input.documentDate || "未設定"}`,
          "支払期限: 月末",
          "税抜金額: ¥0",
          "消費税: ¥0",
          "請求額: ¥0",
        ].join("\n"),
      };
    case "payroll_statement":
      return {
        title: `${recipient} 給与明細`,
        fileName: `payroll-${safeDate}-${recipient}`,
        note: "支給・控除内容をご確認ください。",
        detailItemsText: [
          `対象者: ${recipient}`,
          `所属: ${memberOfficeName}`,
          `役職: ${memberPosition}`,
          `対象月: ${payrollMonthLabel(input.documentDate)}`,
          `支払日: ${input.documentDate || "未設定"}`,
          "基本給: ¥0",
          "手当: ¥0",
          "総支給額: ¥0",
          "控除額: ¥0",
          "差引支給額: ¥0",
        ].join("\n"),
      };
    case "notice":
      return {
        title: `${recipient} 通知書`,
        fileName: `notice-${safeDate}-${recipient}`,
        note: "下記内容をご確認ください。",
        detailItemsText: [
          `対象者: ${recipient}`,
          `勤務先: ${memberOfficeName}`,
          `担当役割: ${memberPosition}`,
          "通知種別: 業務連絡",
          `通知日: ${input.documentDate || "未設定"}`,
          "対象時刻: 09:00",
          "コース: 未設定",
          "通知内容: 運行準備をお願いします",
        ].join("\n"),
      };
    default:
      return {
        title: `${recipient} 書類`,
        fileName: `document-${safeDate}-${recipient}`,
        note: "内容をご確認ください。",
        detailItemsText: [
          `対象者: ${recipient}`,
          `記録日: ${input.documentDate || "未設定"}`,
          "種別: 一般書類",
          "件名: 内容確認",
        ].join("\n"),
      };
  }
}

export function resolveMember(members: Member[], memberId: string) {
  return members.find((member) => member.memberId === memberId);
}
