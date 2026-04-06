import { BadRequestException } from "@nestjs/common";
import type { CompanySettings, Document } from "../../../../../shared/api-contract";
import { env, isSupabaseDocumentStorageConfigured } from "../../config/env";
import { getSupabaseAdminClient } from "../../integrations/supabase";
import { generateDocumentPdfBuffer, generateDocumentPdfFile, generatedDocumentDownloadPath, readGeneratedDocumentFile } from "./document-pdf";

function storageKeyForDocument(tenantId: string, documentId: string) {
  return `${tenantId}/${documentId}.pdf`;
}

function encodeSupabaseStoragePath(bucket: string, key: string) {
  return `supabase:${bucket}/${key}`;
}

function parseSupabaseStoragePath(storagePath: string) {
  if (!storagePath.startsWith("supabase:")) {
    return null;
  }

  const raw = storagePath.slice("supabase:".length);
  const slashIndex = raw.indexOf("/");
  if (slashIndex <= 0) {
    return null;
  }

  return {
    bucket: raw.slice(0, slashIndex),
    key: raw.slice(slashIndex + 1),
  };
}

export async function persistGeneratedDocument(
  tenantId: string,
  document: Document,
  companySettings: CompanySettings,
): Promise<{ fileName: string; downloadUrl: string; storagePath: string }> {
  if (!isSupabaseDocumentStorageConfigured()) {
    const file = await generateDocumentPdfFile(document, companySettings);
    return {
      ...file,
      storagePath: `local:${file.storagePath}`,
    };
  }

  const client = getSupabaseAdminClient();
  if (!client) {
    throw new BadRequestException("Supabase client が初期化されていません");
  }

  const generated = generateDocumentPdfBuffer(document, companySettings);
  const key = storageKeyForDocument(tenantId, document.documentId);
  const upload = await client.storage.from(env.supabaseDocumentsBucket).upload(key, generated.buffer, {
    contentType: "application/pdf",
    upsert: true,
  });
  if (upload.error) {
    throw new BadRequestException(upload.error.message);
  }

  return {
    fileName: generated.fileName,
    downloadUrl: generatedDocumentDownloadPath(document.documentId),
    storagePath: encodeSupabaseStoragePath(env.supabaseDocumentsBucket, key),
  };
}

export async function readStoredDocumentFile(storagePath: string) {
  if (storagePath.startsWith("local:")) {
    return readGeneratedDocumentFile(storagePath.slice("local:".length));
  }

  const supabasePath = parseSupabaseStoragePath(storagePath);
  if (!supabasePath) {
    return readGeneratedDocumentFile(storagePath);
  }

  const client = getSupabaseAdminClient();
  if (!client) {
    throw new BadRequestException("Supabase client が初期化されていません");
  }

  const download = await client.storage.from(supabasePath.bucket).download(supabasePath.key);
  if (download.error) {
    throw new BadRequestException(download.error.message);
  }

  const buffer = Buffer.from(await download.data.arrayBuffer());
  return buffer;
}
