"use client";

import * as React from "react";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCandidateFullName } from "@/lib/validators/candidate";
import type { Candidate } from "@/types/recruitment";

interface DeleteCandidateDialogProps {
  candidate: Candidate | null;
  onCancel: () => void;
  onConfirm: (candidate: Candidate) => void;
}

export function DeleteCandidateDialog({
  candidate,
  onCancel,
  onConfirm,
}: DeleteCandidateDialogProps) {
  if (!candidate) return null;

  const fullName = getCandidateFullName(candidate);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-candidate-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-elevated">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500/10 text-destructive">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="delete-candidate-dialog-title"
                className="text-base font-bold text-foreground"
              >
                Delete Candidate Record?
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                This removes the development candidate record from browser storage and updates associated job application counts.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Cancel deletion"
            onClick={onCancel}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="mt-4 rounded-lg border border-border bg-muted/40 p-3.5 text-sm">
          <p className="font-semibold text-foreground">{fullName}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {candidate.currentRole} at {candidate.currentCompany} &middot;{" "}
            {candidate.email}
          </p>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => onConfirm(candidate)}
          >
            Delete Candidate
          </Button>
        </div>
      </div>
    </div>
  );
}

