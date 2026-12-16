"use client";

import * as React from "react";
import {
  Download,
  FileText,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ResumeUploadPanel } from "@/components/candidates/resume-upload-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatShortDate } from "@/lib/validators/job";
import { formatFileSize } from "@/lib/validators/resume";
import { ApiClientError, resumesApi } from "@/services/api-client";
import type { ExtractedResumeData, ResumeRecord } from "@/types/recruitment";

interface CandidateResumesSectionProps {
  candidateId: string;
  onApplyMissingFields?: (extracted: ExtractedResumeData) => Promise<void> | void;
}

export function CandidateResumesSection({
  candidateId,
  onApplyMissingFields,
}: CandidateResumesSectionProps) {
  const [resumes, setResumes] = React.useState<ResumeRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [downloadingId, setDownloadingId] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(
    null
  );
  const [expandedTextId, setExpandedTextId] = React.useState<string | null>(
    null
  );

  const loadResumes = React.useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await resumesApi.listByCandidateId(candidateId);
      setResumes(list);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : "Could not load candidate resumes."
      );
    } finally {
      setLoading(false);
    }
  }, [candidateId]);

  React.useEffect(() => {
    void loadResumes();
  }, [loadResumes]);

  const handleDownload = async (resume: ResumeRecord) => {
    setDownloadingId(resume.id);
    setErrorMsg(null);
    try {
      const signed = await resumesApi.getSignedDownloadUrl(resume.id);
      window.open(signed.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : "Could not generate secure download link."
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (resumeId: string) => {
    setErrorMsg(null);
    try {
      await resumesApi.deleteResume(resumeId);
      setConfirmDeleteId(null);
      setResumes((prev) => prev.filter((r) => r.id !== resumeId));
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : "Failed to delete resume."
      );
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-brand-indigo" />
            <CardTitle className="text-base">
              Resumes ({resumes.length})
            </CardTitle>
          </div>
          <Badge variant="outline">Private Storage · Signed URLs</Badge>
        </div>
        <CardDescription>
          Attach PDF resumes to this candidate, inspect parsing results, or download via short-lived signed URLs.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        <ResumeUploadPanel
          candidateId={candidateId}
          title="Attach New PDF Resume"
          description="Uploaded files are stored privately and never overwrite existing candidate profile fields automatically."
          onUploaded={({ resume }) => {
            setResumes((prev) => [
              resume,
              ...prev.filter((r) => r.id !== resume.id),
            ]);
          }}
        />

        {errorMsg && (
          <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
            {errorMsg}
          </p>
        )}

        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-16 w-full" />
          </div>
        ) : resumes.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No PDF resumes uploaded for this candidate yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {resumes.map((resume) => {
              const isExpanded = expandedTextId === resume.id;
              return (
                <li
                  key={resume.id}
                  className="rounded-lg border border-border bg-muted/20 p-4 space-y-3"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {resume.originalFilename}
                        </span>
                        <Badge
                          variant={
                            resume.parsingStatus === "completed"
                              ? "success"
                              : resume.parsingStatus === "ocr_required"
                              ? "warning"
                              : resume.parsingStatus === "failed"
                              ? "destructive"
                              : "secondary"
                          }
                        >
                          {resume.parsingStatus === "completed"
                            ? "Parsed"
                            : resume.parsingStatus === "ocr_required"
                            ? "OCR Required"
                            : resume.parsingStatus === "failed"
                            ? "Parse Failed"
                            : "Pending"}
                        </Badge>
                      </div>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {formatFileSize(resume.fileSize)} &middot;{" "}
                        {resume.pageCount !== null
                          ? `${resume.pageCount} ${resume.pageCount === 1 ? "page" : "pages"}`
                          : "Page count unknown"}{" "}
                        &middot; Uploaded {formatShortDate(resume.uploadedAt)}
                      </p>
                      {resume.parsingError && (
                        <p className="text-xs text-amber-700 dark:text-amber-300">
                          {resume.parsingError}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={downloadingId === resume.id}
                        onClick={() => void handleDownload(resume)}
                        className="h-8 text-xs"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {downloadingId === resume.id
                          ? "Generating link..."
                          : "View / Download"}
                      </Button>

                      {confirmDeleteId === resume.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={() => void handleDelete(resume.id)}
                            className="h-8 text-xs"
                          >
                            Confirm
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDeleteId(null)}
                            className="h-8 text-xs"
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete ${resume.originalFilename}`}
                          onClick={() => setConfirmDeleteId(resume.id)}
                          className="h-8 px-2.5 text-xs text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {resume.extractedText && (
                    <div className="border-t border-border/70 pt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedTextId(isExpanded ? null : resume.id)
                        }
                        className="text-xs font-medium text-brand-indigo hover:underline"
                      >
                        {isExpanded
                          ? "Hide extracted text preview"
                          : "Inspect extracted text preview"}
                      </button>

                      {resume.extractedData && onApplyMissingFields && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            void onApplyMissingFields(resume.extractedData!)
                          }
                          className="h-7 text-xs"
                        >
                          <Sparkles className="h-3 w-3 text-brand-indigo" />
                          Fill Missing Profile Fields Only
                        </Button>
                      )}
                    </div>
                  )}

                  {isExpanded && resume.extractedText && (
                    <pre className="max-h-52 overflow-auto rounded-md border border-border bg-background p-3 font-mono text-[11px] leading-relaxed text-muted-foreground whitespace-pre-wrap">
                      {resume.extractedText}
                    </pre>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

