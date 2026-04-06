import { BadRequestException, Body, Controller, ForbiddenException, Get, Param, Patch, Post, Query, Req, Res, StreamableFile } from "@nestjs/common";
import { list, ok } from "../../common/api-response";
import type { AppRequest } from "../../common/http-request";
import { getRequestId, resolveRequesterForRequest } from "../../common/requester";
import { hakobinRepository } from "../../data/hakobin-repository";
import { buildDocumentPresentation } from "./document-presentation";
import { persistGeneratedDocument, readStoredDocumentFile } from "./document-storage";
import { CreateDocumentDto, DocumentListQueryDto, UpdateDocumentDto } from "./document.dto";

type HeaderWritableResponse = {
  setHeader: (name: string, value: string) => void;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderPreviewHtml(input: {
  companySettings: Awaited<ReturnType<typeof hakobinRepository.getCompanySettings>>;
  document: Awaited<ReturnType<typeof hakobinRepository.getDocumentAsset>>["document"];
  printMode?: boolean;
}) {
  const { companySettings, document, printMode } = input;
  const presentation = buildDocumentPresentation(companySettings, document);
  const metaCards = presentation.metaCards
    .map(
      (item) =>
        `<div class="meta-card"><dt>${escapeHtml(item.label)}</dt><dd>${escapeHtml(item.value)}</dd></div>`,
    )
    .join("");
  const sectionBlocks = presentation.sections
    .map((section) => {
      const rows = section.rows
        .map((item) => `<tr><th>${escapeHtml(item.label)}</th><td>${escapeHtml(item.value)}</td></tr>`)
        .join("");
      return `<section class="detail-section"><h2>${escapeHtml(section.title)}</h2><table><tbody>${rows}</tbody></table></section>`;
    })
    .join("");
  const signatureBlocks = presentation.signatures
    .map(
      (signature) => `<div class="signature-card">
        <div class="signature-label">${escapeHtml(signature.label)}</div>
        <div class="signature-name">${escapeHtml(signature.name)}</div>
        <div class="signature-line"></div>
        <div class="signature-meta">${escapeHtml(signature.dateLabel)}: __________________</div>
        <div class="signature-note">${escapeHtml(signature.note)}</div>
      </div>`,
    )
    .join("");
  const reviewCallout =
    presentation.reviewCallout.length > 0 && presentation.reviewCalloutTitle
      ? `<section class="contract-callout"><div class="contract-callout-title">${escapeHtml(presentation.reviewCalloutTitle)}</div><dl class="contract-callout-grid">${presentation.reviewCallout
          .map(
            (item) =>
              `<div class="contract-callout-card"><dt>${escapeHtml(item.label)}</dt><dd>${escapeHtml(item.value)}</dd></div>`,
          )
          .join("")}</dl></section>`
      : "";
  const actionBar = printMode
    ? ""
    : `<div class="actions"><button type="button" onclick="window.print()">印刷する</button></div>`;
  const autoPrintScript = printMode
    ? `<script>window.addEventListener("load", () => window.print());</script>`
    : "";

  return `<!doctype html>
<html lang="ja">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(document.title)} | プレビュー</title>
    <style>
      :root { color-scheme: light; }
      body { --accent: ${presentation.accent.primary}; --surface: ${presentation.accent.surface}; --border: ${presentation.accent.border}; }
      body { margin: 0; background: #efe7da; color: #1f2937; font-family: "Hiragino Sans", "Yu Gothic", "Meiryo", sans-serif; }
      .sheet { max-width: 920px; margin: 32px auto; background: #fffdf8; border: 1px solid #d6c8b0; border-radius: 24px; box-shadow: 0 24px 60px rgba(15,23,42,0.08); overflow: hidden; }
      .hero { padding: 40px 48px 28px; background: linear-gradient(135deg, var(--surface) 0%, #fffdf8 60%, color-mix(in srgb, var(--surface) 62%, white) 100%); border-bottom: 1px solid var(--border); }
      .eyebrow { font-size: 12px; letter-spacing: 0.24em; text-transform: uppercase; color: var(--accent); }
      h1 { margin: 12px 0 0; font-size: 34px; line-height: 1.2; }
      .meta { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 12px; margin-top: 24px; }
      .meta-card { background: rgba(255,255,255,0.72); border: 1px solid var(--border); border-radius: 18px; padding: 14px 16px; }
      .meta-card dt { font-size: 11px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--accent); }
      .meta-card dd { margin: 8px 0 0; font-size: 15px; font-weight: 700; color: #111827; }
      .content { padding: 32px 48px 48px; }
      .section-title { font-size: 14px; letter-spacing: 0.2em; text-transform: uppercase; color: var(--accent); margin: 0 0 16px; }
      .recipient { font-size: 20px; font-weight: 700; margin-bottom: 20px; }
      .note { margin: 20px 0 28px; padding: 16px 18px; background: #f8f4ea; border-left: 4px solid var(--accent); border-radius: 16px; line-height: 1.8; }
      .highlight { margin: 0 0 24px; padding: 20px 22px; background: color-mix(in srgb, var(--surface) 76%, white); border: 1px solid var(--border); border-radius: 20px; }
      .highlight-label { font-size: 12px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--accent); }
      .highlight-value { margin-top: 10px; font-size: 28px; font-weight: 800; color: #111827; }
      .detail-section + .detail-section { margin-top: 28px; }
      .detail-section h2 { margin: 0 0 12px; font-size: 16px; color: #111827; }
      .closing-note { margin-top: 28px; padding: 18px 20px; border: 1px solid var(--border); background: color-mix(in srgb, var(--surface) 52%, white); border-radius: 18px; line-height: 1.8; }
      .contract-callout { margin-top: 28px; padding: 20px 22px; border: 1px solid var(--border); background: color-mix(in srgb, var(--surface) 70%, white); border-radius: 20px; }
      .contract-callout-title { font-size: 12px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--accent); }
      .contract-callout-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 14px; }
      .contract-callout-card { margin: 0; padding: 14px 16px; border-radius: 16px; border: 1px solid var(--border); background: rgba(255,255,255,0.82); }
      .contract-callout-card dt { font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--accent); }
      .contract-callout-card dd { margin: 8px 0 0; font-size: 16px; font-weight: 700; color: #111827; }
      .signatures { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 16px; margin-top: 28px; }
      .signature-card { border: 1px solid var(--border); border-radius: 20px; padding: 18px 18px 16px; background: #fff; }
      .signature-label { font-size: 12px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--accent); }
      .signature-name { margin-top: 16px; font-size: 18px; font-weight: 700; min-height: 30px; }
      .signature-line { margin-top: 14px; border-bottom: 1px solid #94a3b8; }
      .signature-meta, .signature-note { margin-top: 10px; font-size: 12px; color: #64748b; }
      table { width: 100%; border-collapse: collapse; }
      th, td { padding: 14px 16px; border-bottom: 1px solid #ece3d1; text-align: left; vertical-align: top; }
      th { width: 28%; color: #7c6441; font-size: 13px; letter-spacing: 0.08em; }
      .footer { margin-top: 36px; display: flex; justify-content: space-between; gap: 24px; color: #6b7280; font-size: 13px; }
      .actions { position: sticky; top: 12px; z-index: 1; display: flex; justify-content: center; margin: 20px auto -12px; }
      .actions button { border: none; border-radius: 999px; padding: 12px 18px; background: #111827; color: #fffdf8; font: inherit; font-weight: 700; cursor: pointer; box-shadow: 0 12px 24px rgba(15,23,42,0.16); }
      @page { size: A4 portrait; margin: 12mm; }
      @media print { body { background: #fff; } .sheet { box-shadow: none; margin: 0; border-radius: 0; border: none; max-width: none; } .actions { display: none; } }
      @media (max-width: 900px) { .hero, .content { padding: 24px; } .meta { grid-template-columns: repeat(2, minmax(0,1fr)); } .contract-callout-grid { grid-template-columns: 1fr; } .signatures { grid-template-columns: 1fr; } }
    </style>
  </head>
  <body>
    ${actionBar}
    <article class="sheet">
      <header class="hero">
        <div class="eyebrow">${escapeHtml(presentation.typeLabel)}</div>
        <h1>${escapeHtml(document.title)}</h1>
        <dl class="meta">${metaCards}</dl>
      </header>
      <section class="content">
        <p class="section-title">Document Detail</p>
        <div class="recipient">${escapeHtml(presentation.recipientName)} 様</div>
        <div class="note">${escapeHtml(presentation.headerNote)}</div>
        <div class="note">${escapeHtml(presentation.intro)}</div>
        ${
          presentation.summaryLabel && presentation.summaryValue
            ? `<section class="highlight"><div class="highlight-label">${escapeHtml(presentation.summaryLabel)}</div><div class="highlight-value">${escapeHtml(presentation.summaryValue)}</div></section>`
            : ""
        }
        ${sectionBlocks}
        <section class="closing-note">${escapeHtml(presentation.closingNote)}</section>
        ${reviewCallout}
        <section class="signatures">${signatureBlocks}</section>
        <footer class="footer">
          <div>ファイル名: ${escapeHtml(document.fileName)} / ${escapeHtml(presentation.targetRoleLabel)}</div>
          <div>文書ID: ${escapeHtml(document.documentId)}</div>
        </footer>
      </section>
    </article>
    ${autoPrintScript}
  </body>
</html>`;
}

@Controller("api/v1/documents")
export class DocumentsController {
  @Get()
  async findAll(@Req() req: AppRequest, @Query() query: DocumentListQueryDto) {
    const requester = await resolveRequesterForRequest(req);
    const data = await hakobinRepository.listDocuments(requester, query);
    return list(data, getRequestId(req.headers));
  }

  @Post()
  async create(@Req() req: AppRequest, @Body() body: CreateDocumentDto) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role !== "admin") {
      throw new ForbiddenException("管理者のみ書類を登録できます");
    }

    const document = await hakobinRepository.createDocument(requester.tenantId, {
      title: body.title.trim(),
      documentType: body.documentType,
      targetRole: body.targetRole,
      memberId: body.memberId ?? null,
      documentDate: body.documentDate.trim(),
      fileName: body.fileName.trim(),
      downloadUrl: body.downloadUrl?.trim() ?? null,
      note: body.note?.trim() ?? "",
      detailItems: body.detailItems?.map((item) => ({
        label: item.label.trim(),
        value: item.value.trim(),
      })) ?? [],
      status: body.status ?? "draft",
    });
    return ok(document, getRequestId(req.headers));
  }

  @Patch(":documentId")
  async update(
    @Req() req: AppRequest,
    @Param("documentId") documentId: string,
    @Body() body: UpdateDocumentDto,
  ) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role === "driver") {
      if (body.status !== "acknowledged") {
        throw new BadRequestException("driver は acknowledged のみ更新できます");
      }
      const document = await hakobinRepository.updateDocument(requester, documentId, { status: "acknowledged" });
      return ok(document, getRequestId(req.headers));
    }

    const document = await hakobinRepository.updateDocument(requester, documentId, {
      title: body.title?.trim(),
      documentType: body.documentType,
      targetRole: body.targetRole,
      memberId: body.memberId,
      documentDate: body.documentDate?.trim(),
      fileName: body.fileName?.trim(),
      downloadUrl: body.downloadUrl?.trim() ?? body.downloadUrl,
      note: body.note?.trim(),
      detailItems: body.detailItems?.map((item) => ({
        label: item.label.trim(),
        value: item.value.trim(),
      })),
      status: body.status,
    });
    return ok(document, getRequestId(req.headers));
  }

  @Get(":documentId/preview")
  async preview(
    @Req() req: AppRequest,
    @Param("documentId") documentId: string,
    @Res({ passthrough: true }) res: HeaderWritableResponse,
    @Query("print") print: string | undefined,
  ) {
    const requester = await resolveRequesterForRequest(req);
    const asset = await hakobinRepository.getDocumentAsset(requester, documentId);
    const companySettings = await hakobinRepository.getCompanySettings(requester.tenantId);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return renderPreviewHtml({
      companySettings,
      document: asset.document,
      printMode: print === "1" || print === "true",
    });
  }

  @Post(":documentId/generate-pdf")
  async generatePdf(@Req() req: AppRequest, @Param("documentId") documentId: string) {
    const requester = await resolveRequesterForRequest(req);
    if (requester.role !== "admin") {
      throw new ForbiddenException("管理者のみ PDF を生成できます");
    }

    const asset = await hakobinRepository.getDocumentAsset(requester, documentId);
    const companySettings = await hakobinRepository.getCompanySettings(requester.tenantId);
    const file = await persistGeneratedDocument(requester.tenantId, asset.document, companySettings);
    const document = await hakobinRepository.attachGeneratedDocumentFile(requester, documentId, file);
    return ok(document, getRequestId(req.headers));
  }

  @Get(":documentId/file")
  async downloadFile(
    @Req() req: AppRequest,
    @Param("documentId") documentId: string,
    @Res({ passthrough: true }) res: HeaderWritableResponse,
  ) {
    const requester = await resolveRequesterForRequest(req);
    const asset = await hakobinRepository.getDocumentAsset(requester, documentId);
    if (!asset.storagePath) {
      throw new BadRequestException("生成済みファイルがありません");
    }

    const buffer = await readStoredDocumentFile(asset.storagePath);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="${encodeURIComponent(asset.document.fileName)}"`);
    return new StreamableFile(buffer);
  }
}
