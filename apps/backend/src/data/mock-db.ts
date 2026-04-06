export const tenants: Array<{
  tenantId: string;
  tenantName: string;
  companyName: string;
  featureFlags: {
    companyTab: boolean;
    companySettings: Record<string, unknown> | null;
  };
}> = [
  {
    tenantId: "tenant_trustme",
    tenantName: "trustme",
    companyName: "合同会社Trust Me",
    featureFlags: {
      companyTab: true,
      companySettings: null,
    },
  },
];

export const members = [
  {
    memberId: "mem_001",
    tenantId: "tenant_trustme",
    name: "伊藤 美咲",
    officeNames: ["豊橋本社"],
    position: "主任",
    contractEmploymentType: "正社員",
    contractCategory: "総合職契約",
    contractCompensationType: "月額固定",
    licenseExpiry: "2026-05-10",
    employmentStatus: "active",
  },
  {
    memberId: "mem_002",
    tenantId: "tenant_trustme",
    name: "高橋 剛",
    officeNames: ["豊川営業所"],
    position: "ドライバー",
    contractEmploymentType: "業務委託",
    contractCategory: "配送業務委託契約",
    contractCompensationType: "出来高制",
    licenseExpiry: "2026-08-01",
    employmentStatus: "active",
  },
  {
    memberId: "mem_003",
    tenantId: "tenant_trustme",
    name: "佐藤 花",
    officeNames: ["豊橋本社"],
    position: "ドライバー",
    contractEmploymentType: "契約社員",
    contractCategory: "有期雇用契約",
    contractCompensationType: "日額固定",
    licenseExpiry: "2026-04-02",
    employmentStatus: "active",
  },
];

export const tasks = [
  {
    taskId: "task_001",
    tenantId: "tenant_trustme",
    title: "契約書回収",
    description: "3月未回収分の契約書を営業所別に整理する",
    status: "todo",
    priority: "high",
    dueDate: "2026-03-28",
    assigneeMemberIds: ["mem_001"],
  },
  {
    taskId: "task_002",
    tenantId: "tenant_trustme",
    title: "給与差戻し対応",
    description: "明細コメント反映後に再送信する",
    status: "in_progress",
    priority: "medium",
    dueDate: "2026-03-29",
    assigneeMemberIds: ["mem_002"],
  },
  {
    taskId: "task_003",
    tenantId: "tenant_trustme",
    title: "点呼異常確認",
    description: "朝点呼で体調不良申告のあったドライバーを確認する",
    status: "done",
    priority: "medium",
    dueDate: "2026-03-26",
    assigneeMemberIds: ["mem_003"],
  },
];

export const vehicles = [
  {
    vehicleId: "veh_001",
    tenantId: "tenant_trustme",
    plateNumber: "豊橋480あ1234",
    carName: "ハイエース 2号車",
    status: "active",
    inspectionExpiry: "2026-04-18",
    insuranceExpiry: "2026-05-01",
  },
  {
    vehicleId: "veh_002",
    tenantId: "tenant_trustme",
    plateNumber: "豊橋480い4567",
    carName: "キャラバン 4号車",
    status: "scheduled_for_retirement",
    inspectionExpiry: "2026-03-30",
    insuranceExpiry: "2026-04-03",
  },
  {
    vehicleId: "veh_003",
    tenantId: "tenant_trustme",
    plateNumber: "豊橋480う8910",
    carName: "軽配送 1号車",
    status: "active",
    inspectionExpiry: "2026-06-12",
    insuranceExpiry: "2026-06-18",
  },
];

export const shiftRequests = [
  {
    requestId: "sreq_001",
    tenantId: "tenant_trustme",
    memberId: "mem_002",
    date: "2026-04-02",
    shiftType: "off",
    status: "requested",
    memo: "私用",
  },
  {
    requestId: "sreq_002",
    tenantId: "tenant_trustme",
    memberId: "mem_003",
    date: "2026-04-05",
    shiftType: "late",
    status: "requested",
    memo: "午前通院",
  },
];

export const confirmedShifts = [
  {
    confirmedShiftId: "csh_001",
    tenantId: "tenant_trustme",
    memberId: "mem_001",
    date: "2026-03-27",
    shiftType: "day",
    courseName: "A-12",
    memo: "新人同乗あり",
  },
  {
    confirmedShiftId: "csh_002",
    tenantId: "tenant_trustme",
    memberId: "mem_002",
    date: "2026-03-27",
    shiftType: "off",
    courseName: "-",
    memo: "有給",
  },
  {
    confirmedShiftId: "csh_003",
    tenantId: "tenant_trustme",
    memberId: "mem_003",
    date: "2026-03-27",
    shiftType: "night",
    courseName: "B-03",
    memo: "",
  },
];

export const rollcalls = [
  {
    rollcallId: "roll_001",
    tenantId: "tenant_trustme",
    memberId: "mem_003",
    type: "業務前点呼",
    executedAt: "2026-03-26T07:20:00+09:00",
    vehicleNumber: "豊橋480あ1234",
    conditionStatus: "軽度頭痛",
    alertStatus: "alerted",
  },
  {
    rollcallId: "roll_002",
    tenantId: "tenant_trustme",
    memberId: "mem_001",
    type: "業務後点呼",
    executedAt: "2026-03-26T18:15:00+09:00",
    vehicleNumber: "豊橋480う8910",
    conditionStatus: "良好",
    alertStatus: "normal",
  },
];

export const reports = [
  {
    reportId: "rep_001",
    tenantId: "tenant_trustme",
    memberId: "mem_003",
    type: "事故報告",
    title: "左折時の接触",
    occurredAt: "2026-03-26T09:30:00+09:00",
    status: "submitted",
    seenAt: null,
  },
  {
    reportId: "rep_002",
    tenantId: "tenant_trustme",
    memberId: "mem_002",
    type: "メンテナンス",
    title: "タイヤ空気圧確認依頼",
    occurredAt: "2026-03-25T17:00:00+09:00",
    status: "reviewed",
    seenAt: "2026-03-25T18:05:00+09:00",
  },
];

export const notifications: Array<{
  notificationId: string;
  tenantId: string;
  targetRole: "admin" | "driver";
  memberId: string | null;
  category: "task" | "shift" | "report" | "rollcall" | "system";
  title: string;
  body: string;
  linkTab: string | null;
  createdAt: string;
  readAt: string | null;
}> = [
  {
    notificationId: "ntf_001",
    tenantId: "tenant_trustme",
    targetRole: "admin",
    memberId: null,
    category: "report",
    title: "事故報告が提出されました",
    body: "佐藤 花さんから事故報告「左折時の接触」が届いています。",
    linkTab: "reports",
    createdAt: "2026-03-26T09:35:00+09:00",
    readAt: null,
  },
  {
    notificationId: "ntf_002",
    tenantId: "tenant_trustme",
    targetRole: "driver",
    memberId: "mem_002",
    category: "shift",
    title: "シフト希望が承認されました",
    body: "2026-04-02 の off 希望が承認されました。",
    linkTab: "driver",
    createdAt: "2026-03-26T12:00:00+09:00",
    readAt: null,
  },
  {
    notificationId: "ntf_003",
    tenantId: "tenant_trustme",
    targetRole: "admin",
    memberId: null,
    category: "rollcall",
    title: "体調申告ありの点呼",
    body: "佐藤 花さんの業務前点呼で確認が必要な申告があります。",
    linkTab: "rollcalls",
    createdAt: "2026-03-26T07:25:00+09:00",
    readAt: null,
  },
];

export const payrolls: Array<{
  payrollId: string;
  tenantId: string;
  memberId: string;
  payrollMonth: string;
  baseAmount: number;
  allowanceAmount: number;
  deductionAmount: number;
  netAmount: number;
  status: "draft" | "sent" | "confirmed" | "paid";
  note: string;
  sentAt: string | null;
  confirmedAt: string | null;
  paidAt: string | null;
}> = [
  {
    payrollId: "pay_001",
    tenantId: "tenant_trustme",
    memberId: "mem_002",
    payrollMonth: "2026-03",
    baseAmount: 280000,
    allowanceAmount: 24000,
    deductionAmount: 18000,
    netAmount: 286000,
    status: "sent",
    note: "深夜手当を含む",
    sentAt: "2026-03-29T10:00:00+09:00",
    confirmedAt: null,
    paidAt: null,
  },
  {
    payrollId: "pay_002",
    tenantId: "tenant_trustme",
    memberId: "mem_003",
    payrollMonth: "2026-03",
    baseAmount: 265000,
    allowanceAmount: 18000,
    deductionAmount: 14000,
    netAmount: 269000,
    status: "draft",
    note: "事故報告反映待ち",
    sentAt: null,
    confirmedAt: null,
    paidAt: null,
  },
];

export const documents: Array<{
  documentId: string;
  tenantId: string;
  title: string;
  documentType: "contract" | "invoice" | "payroll_statement" | "notice" | "other";
  targetRole: "admin" | "driver";
  memberId: string | null;
  documentDate: string;
  fileName: string;
  downloadUrl: string | null;
  storagePath: string | null;
  status: "draft" | "issued" | "acknowledged" | "archived";
  note: string;
  detailItems: Array<{ label: string; value: string }>;
  issuedAt: string | null;
  acknowledgedAt: string | null;
}> = [
  {
    documentId: "doc_001",
    tenantId: "tenant_trustme",
    title: "4月契約更新書",
    documentType: "contract",
    targetRole: "driver",
    memberId: "mem_002",
    documentDate: "2026-04-01",
    fileName: "contract-2026-04-takahashi.pdf",
    downloadUrl: "https://example.com/docs/contract-2026-04-takahashi.pdf",
    storagePath: null,
    status: "issued",
    note: "署名前に内容確認をお願いします。",
    detailItems: [
      { label: "契約期間", value: "2026-04-01 から 2027-03-31" },
      { label: "所属", value: "豊川営業所" },
      { label: "契約種別", value: "配送業務委託契約" },
      { label: "雇用形態", value: "業務委託" },
      { label: "報酬条件", value: "出来高制" },
      { label: "支払日", value: "毎月末締め翌月末払い" },
    ],
    issuedAt: "2026-04-01T09:00:00+09:00",
    acknowledgedAt: null,
  },
  {
    documentId: "doc_002",
    tenantId: "tenant_trustme",
    title: "3月請求書",
    documentType: "invoice",
    targetRole: "admin",
    memberId: null,
    documentDate: "2026-03-31",
    fileName: "invoice-2026-03.pdf",
    downloadUrl: "https://example.com/docs/invoice-2026-03.pdf",
    storagePath: null,
    status: "draft",
    note: "入金確認後にアーカイブ予定",
    detailItems: [
      { label: "請求先", value: "合同会社Trust Me" },
      { label: "対象月", value: "2026年3月分" },
      { label: "発行日", value: "2026-03-31" },
      { label: "支払期限", value: "2026-04-30" },
      { label: "税抜金額", value: "¥1,127,273" },
      { label: "消費税", value: "¥112,727" },
      { label: "請求額", value: "¥1,240,000" },
    ],
    issuedAt: null,
    acknowledgedAt: null,
  },
  {
    documentId: "doc_003",
    tenantId: "tenant_trustme",
    title: "高橋 剛 給与明細",
    documentType: "payroll_statement",
    targetRole: "driver",
    memberId: "mem_002",
    documentDate: "2026-03-31",
    fileName: "payroll-2026-03-takahashi.pdf",
    downloadUrl: null,
    storagePath: null,
    status: "issued",
    note: "内容確認後に受領対応をお願いします。",
    detailItems: [
      { label: "対象者", value: "高橋 剛" },
      { label: "所属", value: "豊川営業所" },
      { label: "役職", value: "ドライバー" },
      { label: "対象月", value: "2026年3月分" },
      { label: "支払日", value: "2026-03-31" },
      { label: "総支給額", value: "¥304,000" },
      { label: "控除額", value: "¥18,000" },
      { label: "差引支給額", value: "¥286,000" },
    ],
    issuedAt: "2026-03-31T10:00:00+09:00",
    acknowledgedAt: null,
  },
  {
    documentId: "doc_004",
    tenantId: "tenant_trustme",
    title: "高橋 剛 通知書",
    documentType: "notice",
    targetRole: "driver",
    memberId: "mem_002",
    documentDate: "2026-04-07",
    fileName: "notice-2026-04-07-takahashi.pdf",
    downloadUrl: null,
    storagePath: null,
    status: "issued",
    note: "当日は 15 分前までに集合してください。",
    detailItems: [
      { label: "対象者", value: "高橋 剛" },
      { label: "勤務先", value: "豊川営業所" },
      { label: "担当役割", value: "ドライバー" },
      { label: "通知種別", value: "業務連絡" },
      { label: "通知日", value: "2026-04-07" },
      { label: "対象時刻", value: "09:00" },
      { label: "コース", value: "A-12" },
      { label: "通知内容", value: "運行準備をお願いします" },
    ],
    issuedAt: "2026-04-06T18:00:00+09:00",
    acknowledgedAt: null,
  },
  {
    documentId: "doc_005",
    tenantId: "tenant_trustme",
    title: "事故報告控え",
    documentType: "other",
    targetRole: "driver",
    memberId: "mem_003",
    documentDate: "2026-03-26",
    fileName: "report-record-2026-03-26-sato.pdf",
    downloadUrl: null,
    storagePath: null,
    status: "issued",
    note: "事故写真の添付有無を再確認してください。",
    detailItems: [
      { label: "対象者", value: "佐藤 花" },
      { label: "報告種別", value: "事故報告" },
      { label: "報告ID", value: "rep_001" },
      { label: "発生日時", value: "2026-03-26T09:30:00+09:00" },
      { label: "件名", value: "左折時の接触" },
      { label: "ステータス", value: "submitted" },
    ],
    issuedAt: "2026-03-26T12:00:00+09:00",
    acknowledgedAt: null,
  },
  {
    documentId: "doc_006",
    tenantId: "tenant_trustme",
    title: "点呼記録票",
    documentType: "other",
    targetRole: "driver",
    memberId: "mem_003",
    documentDate: "2026-03-26",
    fileName: "rollcall-record-2026-03-26-sato.pdf",
    downloadUrl: null,
    storagePath: null,
    status: "issued",
    note: "体調変化がある場合は管理者へ報告してください。",
    detailItems: [
      { label: "対象者", value: "佐藤 花" },
      { label: "点呼種別", value: "業務前点呼" },
      { label: "点呼ID", value: "roll_001" },
      { label: "実施日時", value: "2026-03-26T07:20:00+09:00" },
      { label: "車両番号", value: "豊橋480あ1234" },
      { label: "体調", value: "軽度頭痛" },
    ],
    issuedAt: "2026-03-26T08:00:00+09:00",
    acknowledgedAt: null,
  },
  {
    documentId: "doc_007",
    tenantId: "tenant_trustme",
    title: "社内共有メモ",
    documentType: "other",
    targetRole: "admin",
    memberId: null,
    documentDate: "2026-04-06",
    fileName: "memo-2026-04-06.pdf",
    downloadUrl: null,
    storagePath: null,
    status: "draft",
    note: "今週の改善提案を取りまとめ中です。",
    detailItems: [
      { label: "件名", value: "社内共有メモ" },
      { label: "記録日", value: "2026-04-06" },
      { label: "種別", value: "業務メモ" },
    ],
    issuedAt: null,
    acknowledgedAt: null,
  },
];
