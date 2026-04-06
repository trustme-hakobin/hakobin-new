import type {
  CompanyDocumentTextSettings,
  CompanySettings,
  Document,
  DocumentDetailItem,
  DocumentStatus,
  DocumentTargetRole,
  DocumentType,
} from "../../../../../shared/api-contract";

export type DocumentPresentationSection = {
  title: string;
  rows: DocumentDetailItem[];
};

export type DocumentPresentationField = {
  label: string;
  value: string;
};

export type DocumentPresentationSignature = {
  label: string;
  name: string;
  dateLabel: string;
  note: string;
};

export type DocumentPresentation = {
  typeLabel: string;
  statusLabel: string;
  targetRoleLabel: string;
  recipientName: string;
  headerNote: string;
  intro: string;
  metaCards: DocumentPresentationField[];
  reviewCalloutTitle: string | null;
  reviewCallout: DocumentPresentationField[];
  summaryLabel: string | null;
  summaryValue: string | null;
  closingNote: string;
  accent: {
    primary: string;
    surface: string;
    border: string;
  };
  sections: DocumentPresentationSection[];
  signatures: DocumentPresentationSignature[];
};

type DocumentTemplateKind =
  | "contract"
  | "invoice"
  | "payroll_statement"
  | "notice"
  | "report_record"
  | "rollcall_record"
  | "other_record";

const amountPattern = /金額|請求額|合計|総額|税込|税抜|消費税|単価|数量|支給|手当|残業|深夜|総支給|差引|手取り|控除|保険|税|年金|住民税/;
const contractTermPattern = /契約期間|開始|終了|更新|締結|解除|有効/;
const operationsPattern = /シフト|勤務|コース|時刻|通知日|対象月|支払日|支払期限|締日|発行日|発生日|実施日時|車両|種別|件名|報告ID|点呼ID|ステータス|状態/;

function matchAny(label: string, patterns: RegExp[]) {
  return patterns.some((pattern) => pattern.test(label));
}

function pickRows(rows: DocumentDetailItem[], patterns: RegExp[]) {
  const matched: DocumentDetailItem[] = [];
  const remaining: DocumentDetailItem[] = [];

  rows.forEach((row) => {
    if (matchAny(row.label, patterns)) {
      matched.push(row);
      return;
    }
    remaining.push(row);
  });

  return { matched, remaining };
}

function pullMatchingRow(rows: DocumentDetailItem[], patterns: RegExp[]) {
  const index = rows.findIndex((row) => matchAny(row.label, patterns));
  if (index < 0) {
    return null;
  }

  const [matched] = rows.splice(index, 1);
  return matched;
}

function pullRowsInOrder(rows: DocumentDetailItem[], groups: RegExp[][]) {
  const matched: DocumentDetailItem[] = [];
  groups.forEach((patterns) => {
    const row = pullMatchingRow(rows, patterns);
    if (row) {
      matched.push(row);
    }
  });
  return matched;
}

function findRowValue(rows: DocumentDetailItem[], patterns: RegExp[], fallback = "-") {
  return rows.find((row) => matchAny(row.label, patterns))?.value ?? fallback;
}

export function labelForDocumentType(documentType: DocumentType) {
  switch (documentType) {
    case "contract":
      return "契約書";
    case "invoice":
      return "請求書";
    case "payroll_statement":
      return "給与明細";
    case "notice":
      return "通知書";
    default:
      return "書類";
  }
}

export function labelForDocumentStatus(status: DocumentStatus) {
  switch (status) {
    case "draft":
      return "下書き";
    case "issued":
      return "発行済み";
    case "acknowledged":
      return "確認済み";
    case "archived":
      return "保管済み";
  }
}

export function labelForDocumentTargetRole(targetRole: DocumentTargetRole) {
  switch (targetRole) {
    case "admin":
      return "管理者向け";
    case "driver":
      return "ドライバー向け";
  }
}

function accentForDocumentType(documentType: DocumentType) {
  switch (documentType) {
    case "contract":
      return { primary: "#7c5c31", surface: "#f7f0df", border: "#e4d4b4" };
    case "invoice":
      return { primary: "#0f766e", surface: "#e9fbf5", border: "#b7ead9" };
    case "payroll_statement":
      return { primary: "#1d4ed8", surface: "#eef4ff", border: "#c8d7ff" };
    case "notice":
      return { primary: "#b45309", surface: "#fff5e8", border: "#f4d3a9" };
    default:
      return { primary: "#475569", surface: "#f4f4f5", border: "#d4d4d8" };
  }
}

function introForDocument(document: Document, recipientName: string) {
  switch (document.documentType) {
    case "contract":
      return `${recipientName} 様との契約条件を確認するための文書です。期間、条件、備考を確認してください。`;
    case "invoice":
      return `${recipientName} 様向けの請求内容です。請求情報と内訳を確認してください。`;
    case "payroll_statement":
      return `${recipientName} 様の給与明細です。支給項目、控除項目、差引支給額を確認してください。`;
    case "notice":
      return `${recipientName} 様への通知文書です。日付、対象内容、運行情報を確認してください。`;
    default:
      return `${recipientName} 様向けの記録文書です。内容を確認してください。`;
  }
}

function closingNoteForDocument(document: Document) {
  switch (document.documentType) {
    case "contract":
      return "契約内容を確認のうえ、署名対応をお願いします。差し戻しがある場合は管理者へ連絡してください。";
    case "invoice":
      return "請求情報と支払期限を確認してください。入金確認後に書類を保管します。";
    case "payroll_statement":
      return "支給内容に差異がある場合は管理者へ連絡してください。確認後は受領欄で対応状況を管理します。";
    case "notice":
      return "通知内容を確認し、必要な運行準備または社内共有を行ってください。";
    default:
      return "記録内容を確認し、必要に応じて関係者へ共有してください。";
  }
}

function renderTemplate(
  template: string,
  input: {
    companyName: string;
    recipientName: string;
    document: Document;
  },
) {
  return template
    .replaceAll("{{companyName}}", input.companyName)
    .replaceAll("{{recipientName}}", input.recipientName)
    .replaceAll("{{documentTitle}}", input.document.title)
    .replaceAll("{{documentDate}}", input.document.documentDate);
}

function inferDocumentTemplateKind(document: Document): DocumentTemplateKind {
  if (document.documentType !== "other") {
    return document.documentType;
  }

  if (
    document.title.includes("報告控え") ||
    document.detailItems.some((item) => /報告ID|発生日時|報告種別/.test(item.label))
  ) {
    return "report_record";
  }

  if (
    document.title.includes("点呼記録票") ||
    document.detailItems.some((item) => /点呼ID|実施日時|体調|車両番号/.test(item.label))
  ) {
    return "rollcall_record";
  }

  return "other_record";
}

function introForDocumentWithSettings(companySettings: CompanySettings, document: Document, recipientName: string) {
  const defaultIntro = introForDocument(document, recipientName);
  const map: Record<DocumentTemplateKind, string> = {
    contract: companySettings.documentTexts.contractIntro,
    invoice: companySettings.documentTexts.invoiceIntro,
    payroll_statement: companySettings.documentTexts.payrollIntro,
    notice: companySettings.documentTexts.noticeIntro,
    report_record: companySettings.documentTexts.reportIntro,
    rollcall_record: companySettings.documentTexts.rollcallIntro,
    other_record: companySettings.documentTexts.otherIntro,
  };
  return renderTemplate(map[inferDocumentTemplateKind(document)] || defaultIntro, {
    companyName: companySettings.companyName,
    recipientName,
    document,
  });
}

function closingNoteForDocumentWithSettings(companySettings: CompanySettings, document: Document, recipientName: string) {
  const defaultClosingNote = closingNoteForDocument(document);
  const map: Record<DocumentTemplateKind, string> = {
    contract: companySettings.documentTexts.contractClosingNote,
    invoice: companySettings.documentTexts.invoiceClosingNote,
    payroll_statement: companySettings.documentTexts.payrollClosingNote,
    notice: companySettings.documentTexts.noticeClosingNote,
    report_record: companySettings.documentTexts.reportClosingNote,
    rollcall_record: companySettings.documentTexts.rollcallClosingNote,
    other_record: companySettings.documentTexts.otherClosingNote,
  };
  return renderTemplate(map[inferDocumentTemplateKind(document)] || defaultClosingNote, {
    companyName: companySettings.companyName,
    recipientName,
    document,
  });
}

function defaultBodyForDocumentWithSettings(companySettings: CompanySettings, document: Document, recipientName: string) {
  const kind = inferDocumentTemplateKind(document);
  const map: Record<DocumentTemplateKind, string | null> = {
    contract: null,
    invoice: null,
    payroll_statement: null,
    notice: companySettings.documentTexts.noticeDefaultBody,
    report_record: companySettings.documentTexts.reportDefaultBody,
    rollcall_record: companySettings.documentTexts.rollcallDefaultBody,
    other_record: companySettings.documentTexts.otherDefaultBody,
  };
  const template = map[kind];
  return template
    ? renderTemplate(template, {
        companyName: companySettings.companyName,
        recipientName,
        document,
      })
    : null;
}

function buildMetaCards(companyName: string, document: Document, recipientName: string): DocumentPresentationField[] {
  const shared: DocumentPresentationField[] = [
    { label: "会社", value: companyName },
    { label: "対象者", value: recipientName },
    { label: "状態", value: labelForDocumentStatus(document.status) },
    { label: "公開先", value: labelForDocumentTargetRole(document.targetRole) },
  ];

  if (document.documentType === "contract") {
    return [
      { label: "契約期間", value: findRowValue(document.detailItems, [/契約期間|開始|終了/], document.documentDate) },
      { label: "対象者", value: recipientName },
      { label: "契約種別", value: findRowValue(document.detailItems, [/契約種別|契約区分|契約カテゴリ/]) },
      { label: "雇用形態", value: findRowValue(document.detailItems, [/雇用形態|契約形態/]) },
      { label: "所属", value: findRowValue(document.detailItems, [/所属|部署|営業所/]) },
    ];
  }

  if (document.documentType === "invoice") {
    return [
      { label: "請求先", value: findRowValue(document.detailItems, [/請求先|宛先/], recipientName) },
      { label: "対象月", value: findRowValue(document.detailItems, [/対象月|締日|発行日/], document.documentDate) },
      { label: "請求額", value: findRowValue(document.detailItems, [/請求額|合計請求額|税込|総額/]) },
      { label: "支払期限", value: findRowValue(document.detailItems, [/支払期限|支払日/], document.documentDate) },
    ];
  }

  if (document.documentType === "payroll_statement") {
    return [
      { label: "対象者", value: recipientName },
      { label: "対象月", value: findRowValue(document.detailItems, [/対象月|支給月/], document.documentDate) },
      { label: "総支給", value: findRowValue(document.detailItems, [/総支給額|総支給|支給額|基本給/]) },
      { label: "差引支給額", value: findRowValue(document.detailItems, [/差引支給額|手取り|純支給/]) },
    ];
  }

  if (document.documentType === "notice") {
    return [
      { label: "対象者", value: recipientName },
      { label: "通知日", value: findRowValue(document.detailItems, [/通知日|勤務日|日付/], document.documentDate) },
      { label: "通知区分", value: findRowValue(document.detailItems, [/通知種別|シフト種別|種別/]) },
      { label: "状態", value: labelForDocumentStatus(document.status) },
    ];
  }

  if (document.documentType === "other") {
    return [
      { label: "対象者", value: recipientName },
      { label: "記録日", value: document.documentDate },
      { label: "件名", value: findRowValue(document.detailItems, [/件名|報告ID|点呼ID|種別|実施日時|発生日時/], document.title) },
      { label: "状態", value: labelForDocumentStatus(document.status) },
    ];
  }

  return shared;
}

function buildSignatures(
  companyName: string,
  document: Document,
  recipientName: string,
  documentTexts: CompanyDocumentTextSettings,
): DocumentPresentationSignature[] {
  if (document.documentType === "contract") {
    return [
      { label: "甲", name: companyName, dateLabel: "締結日", note: documentTexts.issuerSignatureNote },
      { label: "乙", name: recipientName, dateLabel: "確認日", note: documentTexts.recipientSignatureNote },
    ];
  }

  if (document.documentType === "invoice") {
    return [
      { label: "発行責任者", name: companyName, dateLabel: "発行日", note: documentTexts.issuerSignatureNote },
      { label: "入金確認", name: "________________", dateLabel: "確認日", note: documentTexts.recipientSignatureNote },
    ];
  }

  if (document.documentType === "payroll_statement") {
    return [
      { label: "作成者", name: companyName, dateLabel: "発行日", note: documentTexts.issuerSignatureNote },
      { label: "受領確認", name: recipientName, dateLabel: "確認日", note: documentTexts.recipientSignatureNote },
    ];
  }

  if (document.documentType === "notice") {
    return [
      { label: "発行者", name: companyName, dateLabel: "通知日", note: documentTexts.issuerSignatureNote },
      { label: "確認者", name: recipientName, dateLabel: "確認日", note: documentTexts.recipientSignatureNote },
    ];
  }

  return [
    { label: "記録者", name: companyName, dateLabel: "記録日", note: documentTexts.issuerSignatureNote },
    { label: "確認者", name: recipientName, dateLabel: "確認日", note: documentTexts.recipientSignatureNote },
  ];
}

function buildReviewCallout(document: Document): { title: string | null; fields: DocumentPresentationField[] } {
  const kind = inferDocumentTemplateKind(document);

  if (document.documentType === "contract") {
    return {
      title: "契約確認項目",
      fields: [
        { label: "契約種別", value: findRowValue(document.detailItems, [/契約種別|契約区分|契約カテゴリ/]) },
        { label: "報酬条件", value: findRowValue(document.detailItems, [/報酬条件|報酬|単価|賃金/]) },
        { label: "支払条件", value: findRowValue(document.detailItems, [/支払日|支払条件|締日/]) },
      ],
    };
  }

  if (document.documentType === "invoice") {
    return {
      title: "請求確認項目",
      fields: [
        { label: "請求先", value: findRowValue(document.detailItems, [/請求先|宛先/], document.memberName ?? "-") },
        { label: "支払期限", value: findRowValue(document.detailItems, [/支払期限|支払日/], document.documentDate) },
        { label: "請求額", value: findRowValue(document.detailItems, [/請求額|合計請求額|税込|総額/]) },
      ],
    };
  }

  if (document.documentType === "payroll_statement") {
    return {
      title: "明細確認項目",
      fields: [
        { label: "対象月", value: findRowValue(document.detailItems, [/対象月|支給月/], document.documentDate) },
        { label: "支払日", value: findRowValue(document.detailItems, [/支払日|振込日/], document.documentDate) },
        { label: "差引支給額", value: findRowValue(document.detailItems, [/差引支給額|手取り|純支給/]) },
      ],
    };
  }

  if (document.documentType === "notice") {
    return {
      title: "通知確認項目",
      fields: [
        { label: "通知区分", value: findRowValue(document.detailItems, [/通知種別|シフト種別|種別/]) },
        { label: "通知日", value: findRowValue(document.detailItems, [/通知日|勤務日|日付/], document.documentDate) },
        { label: "対応先", value: findRowValue(document.detailItems, [/コース|勤務先|場所/]) },
      ],
    };
  }

  if (kind === "report_record") {
    return {
      title: "報告確認項目",
      fields: [
        { label: "報告種別", value: findRowValue(document.detailItems, [/報告種別|種別/]) },
        { label: "発生日時", value: findRowValue(document.detailItems, [/発生日時|実施日時|記録日/], document.documentDate) },
        { label: "報告ID", value: findRowValue(document.detailItems, [/報告ID|件名/], document.title) },
      ],
    };
  }

  if (kind === "rollcall_record") {
    return {
      title: "点呼確認項目",
      fields: [
        { label: "点呼区分", value: findRowValue(document.detailItems, [/点呼種別|点呼区分|種別/]) },
        { label: "実施日時", value: findRowValue(document.detailItems, [/実施日時|記録日|日時/], document.documentDate) },
        { label: "車両番号", value: findRowValue(document.detailItems, [/車両番号|車両|ナンバー/]) },
      ],
    };
  }

  if (kind === "other_record") {
    return {
      title: "記録確認項目",
      fields: [
        { label: "件名", value: findRowValue(document.detailItems, [/件名|記録名|種別/], document.title) },
        { label: "記録日", value: findRowValue(document.detailItems, [/記録日|発生日|日付/], document.documentDate) },
        { label: "状態", value: labelForDocumentStatus(document.status) },
      ],
    };
  }

  return {
    title: null,
    fields: [],
  };
}

function buildSections(
  companySettings: CompanySettings,
  document: Document,
  recipientName: string,
): DocumentPresentationSection[] {
  const rows = [...document.detailItems];
  const fallbackBody = defaultBodyForDocumentWithSettings(companySettings, document, recipientName);
  if (rows.length === 0) {
    return [
      {
        title: "詳細",
        rows: [{ label: "備考", value: fallbackBody ?? (document.note || "-") }],
      },
    ];
  }

  if (document.documentType === "invoice") {
    const first = pullRowsInOrder(rows, [
      [/請求先|宛先/],
      [/対象月|対象期間/],
      [/発行日|請求日/],
      [/支払期限|支払日/],
      [/案件|件名/],
    ]);
    const second = pullRowsInOrder(rows, [
      [/請求額|合計請求額|総額/],
      [/税抜|小計/],
      [/消費税|税額/],
      [/税込|合計|総額/],
      [/単価|数量/],
    ]);
    return [
      { title: "請求情報", rows: first },
      { title: "金額内訳", rows: second },
      { title: "補足", rows: rows.length ? rows : [{ label: "備考", value: document.note || "-" }] },
    ].filter((section) => section.rows.length > 0);
  }

  if (document.documentType === "payroll_statement") {
    const basics = pullRowsInOrder(rows, [[/対象者/], [/対象月|支給月/], [/支払日|振込日/]]);
    const earnings = pullRowsInOrder(rows, [[/基本給/], [/手当/], [/残業/], [/深夜/], [/総支給額|総支給/]]);
    const deductions = pullRowsInOrder(rows, [[/控除額|控除合計/], [/所得税|住民税|税/], [/保険|年金/]]);
    const settlement = pullRowsInOrder(rows, [[/差引支給額|手取り|純支給/], [/備考|精算/]]);
    return [
      { title: "基本情報", rows: basics },
      { title: "支給項目", rows: earnings },
      { title: "控除項目", rows: deductions },
      { title: "精算情報", rows: [...settlement, ...(rows.length ? rows : [])] },
    ].filter((section) => section.rows.length > 0);
  }

  if (document.documentType === "contract") {
    const terms = pullRowsInOrder(rows, [
      [contractTermPattern],
      [/対象者/],
      [/契約種別|契約区分|契約カテゴリ/],
      [/雇用形態|契約形態/],
      [/所属|部署|営業所/],
    ]);
    const compensation = pullRowsInOrder(rows, [[/報酬条件|報酬|単価|賃金/], [/支払日|支払条件|締日/], [/費用|精算/]]);
    return [
      { title: "契約条件", rows: terms },
      { title: "報酬条件", rows: compensation },
      { title: "補足", rows: rows.length ? rows : [{ label: "備考", value: document.note || "-" }] },
    ].filter((section) => section.rows.length > 0);
  }

  if (document.documentType === "notice") {
    const noticeInfo = pullRowsInOrder(rows, [[/対象者/], [/通知種別|シフト種別|種別/], [/通知日|勤務日|日付/], [/対象時刻|時刻/]]);
    const operationInfo = pullRowsInOrder(rows, [[/通知内容|件名/], [/コース|勤務先|場所/], [/担当者|指示者/]]);
    const fallbackNoticeBody = renderTemplate(companySettings.documentTexts.noticeDefaultBody, {
      companyName: companySettings.companyName,
      recipientName,
      document,
    });
    return [
      { title: "通知情報", rows: noticeInfo },
      {
        title: "対応内容",
        rows:
          operationInfo.length > 0
            ? operationInfo
            : rows.length > 0
              ? rows
              : [{ label: "通知内容", value: fallbackNoticeBody }],
      },
      { title: "補足", rows: rows.length ? rows : [{ label: "備考", value: document.note || "-" }] },
    ].filter((section) => section.rows.length > 0);
  }

  const recordInfo = pullRowsInOrder(rows, [[/対象者/], [/記録日|発生日/], [/件名|種別/], [/報告ID|点呼ID/], [/実施日時|発生日時/]]);
  const categorized = pickRows(rows, [operationsPattern, amountPattern]);
  return [
    { title: "記録情報", rows: recordInfo.length ? recordInfo : categorized.matched.length ? categorized.matched : rows },
    {
      title: "補足",
      rows:
        rows.length > 0
            ? rows
            : categorized.remaining.length > 0
              ? categorized.remaining
            : [{ label: "備考", value: fallbackBody ?? (document.note || "-") }],
    },
  ].filter((section) => section.rows.length > 0);
}

function summaryForDocument(document: Document) {
  if (document.documentType === "invoice") {
    const row = document.detailItems.find((item) => /請求額|合計請求額|税込|総額/.test(item.label));
    return row ? { label: row.label, value: row.value } : { label: null, value: null };
  }
  if (document.documentType === "payroll_statement") {
    const row = document.detailItems.find((item) => /差引支給額|手取り|総支給|支給額/.test(item.label));
    return row ? { label: row.label, value: row.value } : { label: null, value: null };
  }
  if (document.documentType === "contract") {
    const row = document.detailItems.find((item) => /契約期間|開始|終了/.test(item.label));
    return row ? { label: row.label, value: row.value } : { label: null, value: null };
  }
  if (document.documentType === "notice") {
    const row = document.detailItems.find((item) => /勤務日|通知日|時刻|シフト/.test(item.label));
    return row ? { label: row.label, value: row.value } : { label: null, value: null };
  }
  const row = document.detailItems.find((item) => /件名|実施日時|発生日時|種別/.test(item.label));
  return row ? { label: row.label, value: row.value } : { label: null, value: null };
}

export function buildDocumentPresentation(companySettings: CompanySettings, document: Document): DocumentPresentation {
  const recipientName = document.memberName ?? companySettings.companyName;
  const summary = summaryForDocument(document);
  const reviewCallout = buildReviewCallout(document);

  return {
    typeLabel: labelForDocumentType(document.documentType),
    statusLabel: labelForDocumentStatus(document.status),
    targetRoleLabel: labelForDocumentTargetRole(document.targetRole),
    recipientName,
    headerNote: renderTemplate(companySettings.documentTexts.headerNote, {
      companyName: companySettings.companyName,
      recipientName,
      document,
    }),
    intro: introForDocumentWithSettings(companySettings, document, recipientName),
    metaCards: buildMetaCards(companySettings.companyName, document, recipientName),
    reviewCalloutTitle: reviewCallout.title,
    reviewCallout: reviewCallout.fields,
    summaryLabel: summary.label,
    summaryValue: summary.value,
    closingNote: closingNoteForDocumentWithSettings(companySettings, document, recipientName),
    accent: accentForDocumentType(document.documentType),
    sections: buildSections(companySettings, document, recipientName),
    signatures: buildSignatures(companySettings.companyName, document, recipientName, companySettings.documentTexts),
  };
}
