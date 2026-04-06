import type { CompanyInvoiceSettings } from "../../../../../shared/api-contract";
import { env } from "../../config/env";

type DueDayRule = "EOM" | number;

function parseMonth(month: string) {
  const source = new Date(`${month}-01T00:00:00Z`);
  if (Number.isNaN(source.getTime())) {
    return null;
  }
  return source;
}

function lastDayOfMonth(year: number, monthIndex: number) {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function parseTaxRatePercent(source = env.invoiceTaxRatePercent) {
  const parsed = Number(source);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 10;
  }
  return parsed;
}

function parseDueMonthOffset(source = env.invoiceDueMonthOffset) {
  const parsed = Number(source);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 12) {
    return 0;
  }
  return parsed;
}

function parseDueDay(source = env.invoiceDueDay): DueDayRule {
  if (source.toUpperCase() === "EOM") {
    return "EOM";
  }

  const parsed = Number(source);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 31) {
    return "EOM";
  }
  return parsed;
}

function resolveInvoiceRuleSource(settings?: Partial<CompanyInvoiceSettings>) {
  return {
    numberPrefix: settings?.numberPrefix ?? env.invoiceNumberPrefix,
    taxRatePercent: String(settings?.taxRatePercent ?? env.invoiceTaxRatePercent),
    dueDay: settings?.dueDay ?? env.invoiceDueDay,
    dueMonthOffset: String(settings?.dueMonthOffset ?? env.invoiceDueMonthOffset),
  };
}

export function resolveInvoiceIssueDate(payrollMonth: string) {
  return `${payrollMonth}-01`;
}

export function resolveInvoiceDueDate(payrollMonth: string, settings?: Partial<CompanyInvoiceSettings>) {
  const source = parseMonth(payrollMonth);
  if (!source) {
    return `${payrollMonth}-01`;
  }

  const resolved = resolveInvoiceRuleSource(settings);
  const targetYear = source.getUTCFullYear();
  const targetMonthIndex = source.getUTCMonth() + parseDueMonthOffset(resolved.dueMonthOffset);
  const rolled = new Date(Date.UTC(targetYear, targetMonthIndex, 1));
  const dueDay = parseDueDay(resolved.dueDay);
  const year = rolled.getUTCFullYear();
  const monthIndex = rolled.getUTCMonth();
  const day = dueDay === "EOM" ? lastDayOfMonth(year, monthIndex) : Math.min(dueDay, lastDayOfMonth(year, monthIndex));

  return new Date(Date.UTC(year, monthIndex, day)).toISOString().slice(0, 10);
}

export function calculateInvoiceTaxAmount(baseAmount: number, settings?: Partial<CompanyInvoiceSettings>) {
  const resolved = resolveInvoiceRuleSource(settings);
  return Math.round(baseAmount * (parseTaxRatePercent(resolved.taxRatePercent) / 100));
}

export function buildPayrollInvoiceNumber(
  payrollMonth: string,
  payrollId: string,
  memberInvoiceNumber?: string | null,
  settings?: Partial<CompanyInvoiceSettings>,
) {
  if (memberInvoiceNumber?.trim()) {
    return memberInvoiceNumber.trim();
  }

  const compactMonth = payrollMonth.replace(/-/g, "");
  const resolved = resolveInvoiceRuleSource(settings);
  return `${resolved.numberPrefix}-${compactMonth}-${payrollId}`;
}

export function describeInvoiceRule(settings?: Partial<CompanyInvoiceSettings>): CompanyInvoiceSettings {
  const resolved = resolveInvoiceRuleSource(settings);
  const dueDay = parseDueDay(resolved.dueDay);
  return {
    numberPrefix: resolved.numberPrefix,
    taxRatePercent: parseTaxRatePercent(resolved.taxRatePercent),
    dueMonthOffset: parseDueMonthOffset(resolved.dueMonthOffset),
    dueDay: dueDay === "EOM" ? "EOM" : String(dueDay),
  };
}
