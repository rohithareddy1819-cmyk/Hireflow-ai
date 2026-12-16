"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  ScanText,
  UploadCloud,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  formatFileSize,
  validateResumeFileMetadata,
} from "@/lib/validators/resume";
import { ApiClientError, resumesApi } from "@/services/api-client";
import { cn } from "@/lib/utils";
import type { ResumeRecord } from "@/types/recruitment";

interface ResumeUploadPanelProps {
  candidateId?: string | null;
  onUploaded: (result: {
    resume: ResumeRecord;
    deduplicated: boolean;
  }) => void;
  title?: string;
  description?: string;
}

export function ResumeUploadPanel({
  candidateId = null,
  onUploaded,
  title = "Upload PDF Resume",
  description = "Upload a PDF resume (max 10 MB) to store securely in private storage and extract candidate fields for review.",
}: ResumeUploadPanelProps) {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [lastResult, setLastResult] = React.useState<{
    resume: ResumeRecord;
    deduplicated: boolean;
  } | null>(null);

  const processFile = async (file: File) => {
    setErrorMsg(null);
    const check = validateResumeFileMetadata({
      name: file.name,
      type: file.type,
      size: file.size,
    });

    if (!check.valid) {
      setErrorMsg(check.error);
      return;
    }

    setUploading(true);
    setProgress(5);

    try {
      const result = await resumesApi.uploadResume(
        file,
        candidateId,
        (pct) => setProgress(pct)
      );
      setLastResult(result);
      onUploaded(result);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Failed to upload and parse the PDF resume.");
      }
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (uploading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!uploading) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={cn(
          "flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors",
          dragOver
            ? "border-brand-indigo bg-brand-indigo/5"
            : "border-border bg-muted/20 hover:bg-muted/35"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileChange}
          disabled={uploading}
          className="sr-only"
          aria-label={title}
        />

        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-indigo/10 text-brand-indigo">
          <UploadCloud className="h-5 w-5" />
        </span>

        <p className="mt-3 text-sm font-semibold text-foreground">{title}</p>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          {description}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button
            type="button"
            variant="indigo"
            size="sm"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            <FileText className="h-3.5 w-3.5" />
            {uploading ? "Uploading & Parsing..." : "Select PDF Resume"}
          </Button>
          <span className="text-[11px] text-muted-foreground">
            PDF only &middot; Up to 10 MB
          </span>
        </div>

        {uploading && (
          <div className="mt-4 w-full max-w-xs space-y-1.5">
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>
                {progress < 95 ? "Uploading to private storage..." : "Extracting PDF text..."}
              </span>
              <span className="font-mono">{progress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-brand-indigo transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {lastResult && !errorMsg && (
        <div
          role="status"
          className={cn(
            "rounded-lg border px-3.5 py-3 text-xs",
            lastResult.resume.parsingStatus === "ocr_required"
              ? "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              {lastResult.resume.parsingStatus === "ocr_required" ? (
                <ScanText className="h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              )}
              {lastResult.resume.originalFilename} (
              {formatFileSize(lastResult.resume.fileSize)})
            </span>
            <div className="flex items-center gap-1.5">
              {lastResult.deduplicated && (
                <Badge variant="outline" className="text-[10px]">
                  Reused Existing Upload
                </Badge>
              )}
              <Badge
                variant={
                  lastResult.resume.parsingStatus === "completed"
                    ? "success"
                    : lastResult.resume.parsingStatus === "ocr_required"
                    ? "warning"
                    : "destructive"
                }
                className="text-[10px]"
              >
                {lastResult.resume.parsingStatus === "completed"
                  ? "Text Extracted"
                  : lastResult.resume.parsingStatus === "ocr_required"
                  ? "OCR Required"
                  : "Parse Failed"}
              </Badge>
            </div>
          </div>

          {lastResult.resume.parsingError && (
            <p className="mt-1.5 leading-relaxed">
              {lastResult.resume.parsingError}
            </p>
          )}

          {lastResult.resume.extractedData?.warnings &&
            lastResult.resume.extractedData.warnings.length > 0 && (
              <p className="mt-1.5 text-[11px] opacity-90">
                Review notes:{" "}
                {lastResult.resume.extractedData.warnings.join(" ")}
              </p>
            )}
        </div>
      )}
    </div>
  );
}

