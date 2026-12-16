import "server-only";

import { extractText, getDocumentProxy, inspectPages } from "unpdf";
import { hasPdfMagicBytes } from "@/lib/validators/resume";
import type { ResumeParsingStatus } from "@/types/recruitment";

export interface PdfExtractionResult {
  status: ResumeParsingStatus;
  pageCount: number | null;
  text: string | null;
  error: string | null;
}

/**
 * Extracts selectable text from a PDF buffer server-side using unpdf.
 * Detects empty, corrupted, password-protected, and image-only/scanned PDFs cleanly.
 */
export async function extractTextFromPdfBuffer(
  buffer: Uint8Array
): Promise<PdfExtractionResult> {
  if (!buffer || buffer.length === 0) {
    return {
      status: "failed",
      pageCount: 0,
      text: null,
      error: "The uploaded PDF file is empty (0 bytes).",
    };
  }

  if (!hasPdfMagicBytes(buffer)) {
    return {
      status: "failed",
      pageCount: null,
      text: null,
      error:
        "The uploaded file does not have a valid PDF header (%PDF-). It may be corrupted or renamed.",
    };
  }

  let pdfProxy: Awaited<ReturnType<typeof getDocumentProxy>> | null = null;

  try {
    pdfProxy = await getDocumentProxy(new Uint8Array(buffer));
    const [{ totalPages, text }, inspection] = await Promise.all([
      extractText(pdfProxy, { mergePages: true }),
      inspectPages(pdfProxy).catch(() => null),
    ]);

    const normalizedText = (text ?? "")
      .replace(/\r\n/g, "\n")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    const nonWhitespaceChars = normalizedText.replace(/\s+/g, "").length;
    const totalImages =
      inspection?.pages.reduce((sum, p) => sum + p.imageCount, 0) ?? 0;

    if (totalPages === 0) {
      return {
        status: "failed",
        pageCount: 0,
        text: null,
        error: "The PDF contains zero pages.",
      };
    }

    if (nonWhitespaceChars < 20) {
      return {
        status: "ocr_required",
        pageCount: totalPages,
        text: normalizedText || null,
        error:
          totalImages > 0
            ? "This PDF appears to be a scanned or image-only document with no selectable text. OCR is required; please enter candidate details manually."
            : "No extractable text was found in this PDF (scanned or blank pages). OCR is required; please fill in candidate fields manually.",
      };
    }

    return {
      status: "completed",
      pageCount: totalPages,
      text: normalizedText,
      error: null,
    };
  } catch (err) {
    const errName = err instanceof Error ? err.name : "";
    const errMessage = err instanceof Error ? err.message : String(err);

    if (
      errName === "PasswordException" ||
      /password/i.test(errMessage) ||
      /encrypted/i.test(errMessage)
    ) {
      return {
        status: "failed",
        pageCount: null,
        text: null,
        error:
          "This PDF is password-protected or encrypted. Please upload an unlocked PDF or enter details manually.",
      };
    }

    return {
      status: "failed",
      pageCount: null,
      text: null,
      error:
        "Could not parse this PDF because the file appears corrupted or malformed. Please verify the file or enter candidate details manually.",
    };
  } finally {
    const disposable = pdfProxy as { cleanup?: () => Promise<void> } | null;
    if (disposable && typeof disposable.cleanup === "function") {
      await disposable.cleanup().catch(() => {});
    }
  }
}
