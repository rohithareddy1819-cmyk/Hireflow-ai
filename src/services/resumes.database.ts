import "server-only";

import { createHash, randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { extractCandidateInfoFromText } from "@/lib/resumes/candidate-extractor";
import { extractTextFromPdfBuffer } from "@/lib/resumes/pdf-extractor";
import {
  DatabaseAccessError,
  resolveDevelopmentTenantContext,
} from "@/lib/supabase/server";
import {
  ALLOWED_RESUME_MIME_TYPE,
  hasPdfMagicBytes,
  MAX_RESUME_FILE_SIZE_BYTES,
  sanitizeResumeFilename,
  validateResumeFileMetadata,
} from "@/lib/validators/resume";
import { isUuid } from "@/services/jobs.database";
import type { DbResumeRow } from "@/types/database";
import type { ExtractedResumeData, ResumeRecord } from "@/types/recruitment";

const DEFAULT_BUCKET = "resumes";

function getBucketName(): string {
  return process.env.SUPABASE_RESUMES_BUCKET?.trim() || DEFAULT_BUCKET;
}

function mapDbResumeRow(row: DbResumeRow): ResumeRecord {
  return {
    id: row.id,
    organizationId: row.organization_id,
    candidateId: row.candidate_id,
    storageBucket: row.storage_bucket,
    storagePath: row.storage_path,
    originalFilename: row.original_filename,
    mimeType: row.mime_type,
    fileSize: Number(row.file_size),
    fileSha256: row.file_sha256,
    parsingStatus: row.parsing_status,
    parsingError: row.parsing_error,
    pageCount: row.page_count,
    extractedText: row.extracted_text,
    extractedData: row.extracted_data,
    uploadedAt: row.uploaded_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function ensurePrivateResumesBucket(
  supabase: SupabaseClient,
  bucketName: string
): Promise<void> {
  const { data: existing, error: getError } =
    await supabase.storage.getBucket(bucketName);

  if (existing) {
    if (existing.public) {
      await supabase.storage.updateBucket(bucketName, {
        public: false,
        fileSizeLimit: MAX_RESUME_FILE_SIZE_BYTES,
        allowedMimeTypes: [ALLOWED_RESUME_MIME_TYPE],
      });
    }
    return;
  }

  if (getError && !/not found/i.test(getError.message)) {
    throw new DatabaseAccessError(
      "DATABASE_ERROR",
      `Failed to verify Supabase Storage bucket "${bucketName}": ${getError.message}`,
      500
    );
  }

  const { error: createError } = await supabase.storage.createBucket(
    bucketName,
    {
      public: false,
      fileSizeLimit: MAX_RESUME_FILE_SIZE_BYTES,
      allowedMimeTypes: [ALLOWED_RESUME_MIME_TYPE],
    }
  );

  if (createError && !/already exists/i.test(createError.message)) {
    throw new DatabaseAccessError(
      "DATABASE_ERROR",
      `Failed to initialize private Supabase Storage bucket "${bucketName}": ${createError.message}`,
      500,
      [
        "Run supabase/migrations/003_resumes_and_storage.sql in your Supabase SQL Editor.",
      ]
    );
  }
}

export const resumesDatabase = {
  async listByCandidateId(candidateId: string): Promise<ResumeRecord[]> {
    if (!isUuid(candidateId)) {
      return [];
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const { data, error } = await supabase
      .from("resumes")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("candidate_id", candidateId)
      .order("uploaded_at", { ascending: false });

    if (error) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to fetch candidate resumes: ${error.message}`,
        500
      );
    }

    return ((data ?? []) as DbResumeRow[]).map(mapDbResumeRow);
  },

  async uploadAndParseResume(params: {
    fileName: string;
    mimeType: string;
    fileBuffer: Uint8Array;
    candidateId?: string | null;
  }): Promise<{ resume: ResumeRecord; deduplicated: boolean }> {
    const metaCheck = validateResumeFileMetadata({
      name: params.fileName,
      type: params.mimeType,
      size: params.fileBuffer.byteLength,
    });
    if (!metaCheck.valid) {
      throw new DatabaseAccessError("VALIDATION_ERROR", metaCheck.error, 400);
    }

    if (!hasPdfMagicBytes(params.fileBuffer)) {
      throw new DatabaseAccessError(
        "VALIDATION_ERROR",
        "Invalid PDF file: missing %PDF- file signature. Please upload a genuine PDF document.",
        400
      );
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    let targetCandidateId: string | null = null;
    if (params.candidateId) {
      if (!isUuid(params.candidateId)) {
        throw new DatabaseAccessError(
          "VALIDATION_ERROR",
          "Invalid candidateId format.",
          400
        );
      }

      const { data: candRow, error: candErr } = await supabase
        .from("candidates")
        .select("id")
        .eq("organization_id", organizationId)
        .eq("id", params.candidateId)
        .maybeSingle();

      if (candErr) {
        throw new DatabaseAccessError(
          "DATABASE_ERROR",
          `Failed to verify candidate: ${candErr.message}`,
          500
        );
      }
      if (!candRow) {
        throw new DatabaseAccessError(
          "NOT_FOUND",
          "Target candidate was not found in this organization.",
          404
        );
      }
      targetCandidateId = candRow.id;
    }

    const sha256 = createHash("sha256").update(params.fileBuffer).digest("hex");

    // Prevent duplicate uploads for the same candidate (or reuse matching unassigned upload)
    if (targetCandidateId) {
      const { data: dupForCand, error: dupErr } = await supabase
        .from("resumes")
        .select("*")
        .eq("organization_id", organizationId)
        .eq("candidate_id", targetCandidateId)
        .eq("file_sha256", sha256)
        .maybeSingle();

      if (dupErr) {
        throw new DatabaseAccessError(
          "DATABASE_ERROR",
          `Failed to check duplicate resumes: ${dupErr.message}`,
          500
        );
      }

      if (dupForCand) {
        throw new DatabaseAccessError(
          "CONFLICT",
          "This exact PDF resume is already uploaded for this candidate.",
          409
        );
      }
    } else {
      const { data: existingUnassigned } = await supabase
        .from("resumes")
        .select("*")
        .eq("organization_id", organizationId)
        .is("candidate_id", null)
        .eq("file_sha256", sha256)
        .maybeSingle();

      if (existingUnassigned) {
        return {
          resume: mapDbResumeRow(existingUnassigned as DbResumeRow),
          deduplicated: true,
        };
      }
    }

    // Extract text & structured fields server-side
    const extraction = await extractTextFromPdfBuffer(params.fileBuffer);

    if (extraction.status === "failed" && !targetCandidateId) {
      throw new DatabaseAccessError(
        "VALIDATION_ERROR",
        extraction.error ?? "Could not extract text from the uploaded PDF.",
        422
      );
    }

    const extractedData: ExtractedResumeData | null =
      extraction.status === "completed" && extraction.text
        ? extractCandidateInfoFromText(extraction.text)
        : null;

    const bucketName = getBucketName();
    await ensurePrivateResumesBucket(supabase, bucketName);

    const safeFileName = sanitizeResumeFilename(params.fileName);
    const storagePath = `${organizationId}/${targetCandidateId ?? "unassigned"}/${randomUUID()}-${safeFileName}`;

    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(storagePath, params.fileBuffer, {
        contentType: ALLOWED_RESUME_MIME_TYPE,
        upsert: false,
      });

    if (uploadError) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to store PDF in private Supabase Storage: ${uploadError.message}`,
        500
      );
    }

    const { data: inserted, error: insertError } = await supabase
      .from("resumes")
      .insert({
        organization_id: organizationId,
        candidate_id: targetCandidateId,
        storage_bucket: bucketName,
        storage_path: storagePath,
        original_filename: params.fileName.trim() || safeFileName,
        mime_type: ALLOWED_RESUME_MIME_TYPE,
        file_size: params.fileBuffer.byteLength,
        file_sha256: sha256,
        parsing_status: extraction.status,
        parsing_error: extraction.error,
        page_count: extraction.pageCount,
        extracted_text: extraction.text,
        extracted_data: extractedData,
      })
      .select("*")
      .single();

    if (insertError || !inserted) {
      // Roll back storage upload to avoid orphaned blobs
      await supabase.storage.from(bucketName).remove([storagePath]);
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to save resume metadata: ${insertError?.message ?? "Unknown error"}`,
        500
      );
    }

    return {
      resume: mapDbResumeRow(inserted as DbResumeRow),
      deduplicated: false,
    };
  },

  async attachToCandidate(
    resumeId: string,
    candidateId: string
  ): Promise<ResumeRecord> {
    if (!isUuid(resumeId) || !isUuid(candidateId)) {
      throw new DatabaseAccessError(
        "VALIDATION_ERROR",
        "Invalid resumeId or candidateId.",
        400
      );
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const [resumeRes, candRes] = await Promise.all([
      supabase
        .from("resumes")
        .select("*")
        .eq("organization_id", organizationId)
        .eq("id", resumeId)
        .maybeSingle(),
      supabase
        .from("candidates")
        .select("id")
        .eq("organization_id", organizationId)
        .eq("id", candidateId)
        .maybeSingle(),
    ]);

    if (resumeRes.error || !resumeRes.data) {
      throw new DatabaseAccessError(
        "NOT_FOUND",
        "Uploaded resume record was not found.",
        404
      );
    }
    if (candRes.error || !candRes.data) {
      throw new DatabaseAccessError(
        "NOT_FOUND",
        "Target candidate was not found.",
        404
      );
    }

    const sourceResume = resumeRes.data as DbResumeRow;

    const { data: dupCheck } = await supabase
      .from("resumes")
      .select("id")
      .eq("organization_id", organizationId)
      .eq("candidate_id", candidateId)
      .eq("file_sha256", sourceResume.file_sha256)
      .neq("id", resumeId)
      .maybeSingle();

    if (dupCheck) {
      throw new DatabaseAccessError(
        "CONFLICT",
        "A resume with identical contents is already attached to this candidate.",
        409
      );
    }

    const { data: updated, error: updateErr } = await supabase
      .from("resumes")
      .update({ candidate_id: candidateId })
      .eq("organization_id", organizationId)
      .eq("id", resumeId)
      .select("*")
      .single();

    if (updateErr || !updated) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to attach resume to candidate: ${updateErr?.message ?? "Unknown error"}`,
        500
      );
    }

    return mapDbResumeRow(updated as DbResumeRow);
  },

  async createSignedDownloadUrl(
    resumeId: string,
    expiresInSeconds = 120
  ): Promise<{ url: string; filename: string; expiresInSeconds: number }> {
    if (!isUuid(resumeId)) {
      throw new DatabaseAccessError("NOT_FOUND", "Resume not found.", 404);
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const { data: row, error } = await supabase
      .from("resumes")
      .select("id, storage_bucket, storage_path, original_filename")
      .eq("organization_id", organizationId)
      .eq("id", resumeId)
      .maybeSingle();

    if (error) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to look up resume: ${error.message}`,
        500
      );
    }

    if (!row) {
      throw new DatabaseAccessError("NOT_FOUND", "Resume not found.", 404);
    }

    const { data: signed, error: signError } = await supabase.storage
      .from(row.storage_bucket)
      .createSignedUrl(row.storage_path, expiresInSeconds);

    if (signError || !signed?.signedUrl) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to generate signed download URL: ${signError?.message ?? "Unknown error"}`,
        500
      );
    }

    return {
      url: signed.signedUrl,
      filename: row.original_filename,
      expiresInSeconds,
    };
  },

  async deleteResume(resumeId: string): Promise<boolean> {
    if (!isUuid(resumeId)) {
      return false;
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const { data: deletedRows, error } = await supabase
      .from("resumes")
      .delete()
      .eq("organization_id", organizationId)
      .eq("id", resumeId)
      .select("id, storage_bucket, storage_path");

    if (error) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to delete resume: ${error.message}`,
        500
      );
    }

    if (!deletedRows || deletedRows.length === 0) {
      return false;
    }

    const target = deletedRows[0];
    await supabase.storage
      .from(target.storage_bucket)
      .remove([target.storage_path]);

    return true;
  },
};

