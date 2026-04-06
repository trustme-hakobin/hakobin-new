export const env = {
  appUrl: process.env.APP_URL ?? "http://localhost:5173",
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID ?? "",
  firebaseClientEmail: process.env.FIREBASE_CLIENT_EMAIL ?? "",
  firebasePrivateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n") ?? "",
  supabaseUrl: process.env.SUPABASE_URL ?? "",
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  supabaseDocumentsBucket: process.env.SUPABASE_DOCUMENTS_BUCKET ?? "",
  invoiceNumberPrefix: process.env.INVOICE_NUMBER_PREFIX ?? "INV",
  invoiceTaxRatePercent: process.env.INVOICE_TAX_RATE_PERCENT ?? "10",
  invoiceDueDay: process.env.INVOICE_DUE_DAY ?? "EOM",
  invoiceDueMonthOffset: process.env.INVOICE_DUE_MONTH_OFFSET ?? "0",
};

export function isFirebaseAdminConfigured() {
  return Boolean(env.firebaseProjectId && env.firebaseClientEmail && env.firebasePrivateKey);
}

export function isSupabaseConfigured() {
  return Boolean(env.supabaseUrl && env.supabaseServiceRoleKey);
}

export function isSupabaseDocumentStorageConfigured() {
  return Boolean(isSupabaseConfigured() && env.supabaseDocumentsBucket);
}
