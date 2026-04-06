import type { DocumentStatus, DocumentTargetRole, DocumentType } from "./types";

export function formatDocumentTypeLabel(documentType: DocumentType) {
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
      return "その他";
  }
}

export function formatDocumentStatusLabel(status: DocumentStatus) {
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

export function formatDocumentTargetRoleLabel(targetRole: DocumentTargetRole) {
  switch (targetRole) {
    case "admin":
      return "管理者向け";
    case "driver":
      return "ドライバー向け";
  }
}
