"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Plus,
  Save,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  EMPLOYMENT_TYPE_OPTIONS,
  EXPERIENCE_LEVEL_OPTIONS,
  JOB_STATUS_OPTIONS,
  SALARY_CURRENCY_OPTIONS,
  WORKPLACE_TYPE_OPTIONS,
} from "@/lib/sample-data";
import {
  type JobValidationErrors,
  validateJobInput,
} from "@/lib/validators/job";
import { ApiClientError, aiApi, jobsApi } from "@/services/api-client";
import { cn } from "@/lib/utils";
import type {
  EmploymentType,
  ExperienceLevel,
  Job,
  JobFormInput,
  JobStatus,
  SalaryCurrency,
  WorkplaceType,
} from "@/types/recruitment";

interface JobFormProps {
  mode: "create" | "edit";
  initialJob?: Job;
}

export function JobForm({ mode, initialJob }: JobFormProps) {
  const router = useRouter();

  const [title, setTitle] = React.useState(initialJob?.title ?? "");
  const [department, setDepartment] = React.useState(
    initialJob?.department ?? ""
  );
  const [openings, setOpenings] = React.useState(
    String(initialJob?.openings ?? 1)
  );
  const [employmentType, setEmploymentType] = React.useState<EmploymentType>(
    initialJob?.employmentType ?? "Full-time"
  );
  const [workplaceType, setWorkplaceType] = React.useState<WorkplaceType>(
    initialJob?.workplaceType ?? "Remote"
  );
  const [location, setLocation] = React.useState(initialJob?.location ?? "");
  const [experienceLevel, setExperienceLevel] = React.useState<ExperienceLevel>(
    initialJob?.experienceLevel ?? "Mid-level"
  );
  const [closingDate, setClosingDate] = React.useState(
    initialJob?.closingDate ?? ""
  );
  const [minimumSalary, setMinimumSalary] = React.useState(
    initialJob?.minimumSalary !== null && initialJob?.minimumSalary !== undefined
      ? String(initialJob.minimumSalary)
      : ""
  );
  const [maximumSalary, setMaximumSalary] = React.useState(
    initialJob?.maximumSalary !== null && initialJob?.maximumSalary !== undefined
      ? String(initialJob.maximumSalary)
      : ""
  );
  const [salaryCurrency, setSalaryCurrency] = React.useState<SalaryCurrency>(
    initialJob?.salaryCurrency ?? "USD"
  );
  const [description, setDescription] = React.useState(
    initialJob?.description ?? ""
  );
  const [responsibilitiesText, setResponsibilitiesText] = React.useState(
    initialJob?.responsibilities.join("\n") ?? ""
  );
  const [qualificationsText, setQualificationsText] = React.useState(
    initialJob?.qualifications.join("\n") ?? ""
  );
  const [skills, setSkills] = React.useState<string[]>(
    initialJob?.requiredSkills ?? []
  );
  const [skillInput, setSkillInput] = React.useState("");
  const [status, setStatus] = React.useState<JobStatus>(
    initialJob?.status ?? "active"
  );

  const [errors, setErrors] = React.useState<JobValidationErrors>({});
  const [formMessage, setFormMessage] = React.useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [showJdHelper, setShowJdHelper] = React.useState(false);
  const [rawJdText, setRawJdText] = React.useState("");
  const [isParsingJd, setIsParsingJd] = React.useState(false);
  const [jdHelperMessage, setJdHelperMessage] = React.useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const handleParseJd = async () => {
    if (rawJdText.trim().length < 20) {
      setJdHelperMessage({
        type: "error",
        text: "Paste at least 20 characters of job description text to parse with Gemini AI.",
      });
      return;
    }

    setIsParsingJd(true);
    setJdHelperMessage(null);

    try {
      const result = await aiApi.parseJobDescription(rawJdText);
      const parsed = result.parsed;

      if (parsed.job_title && !title.trim()) {
        setTitle(parsed.job_title);
      } else if (parsed.job_title) {
        setTitle(parsed.job_title);
      }

      if (parsed.employment_type) {
        setEmploymentType(parsed.employment_type);
      }

      if (parsed.required_skills.length > 0) {
        setSkills((prev) => {
          const seen = new Set(prev.map((s) => s.toLowerCase()));
          const additions = parsed.required_skills.filter(
            (s) => !seen.has(s.toLowerCase())
          );
          return [...prev, ...additions];
        });
      }

      if (parsed.responsibilities.length > 0) {
        setResponsibilitiesText(parsed.responsibilities.join("\n"));
      }

      if (parsed.qualifications.length > 0) {
        setQualificationsText(parsed.qualifications.join("\n"));
      }

      if (!description.trim()) {
        setDescription(rawJdText.trim());
      }

      setErrors((prev) => ({
        ...prev,
        title: undefined,
        requiredSkills: undefined,
        responsibilities: undefined,
        qualifications: undefined,
        description: undefined,
      }));

      setJdHelperMessage({
        type: "success",
        text: `Auto-filled fields via ${result.model} (${result.latencyMs}ms). Review and edit all fields before saving.`,
      });
    } catch (err) {
      setJdHelperMessage({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Failed to parse job description with AI.",
      });
    } finally {
      setIsParsingJd(false);
    }
  };

  const addSkillsFromText = (raw: string) => {
    const incoming = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (incoming.length === 0) return;
    setSkills((prev) => {
      const existingLower = new Set(prev.map((p) => p.toLowerCase()));
      const additions = incoming.filter(
        (item) => !existingLower.has(item.toLowerCase())
      );
      return [...prev, ...additions];
    });
    setSkillInput("");
    setErrors((prev) => ({ ...prev, requiredSkills: undefined }));
  };

  const removeSkill = (target: string) => {
    setSkills((prev) => prev.filter((s) => s !== target));
  };

  const parseOptionalNumber = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const parsed = Number(trimmed);
    return Number.isNaN(parsed) ? -1 : parsed;
  };

  const handleSubmit = async (overrideStatus?: JobStatus) => {
    if (isSubmitting) return;

    const mergedSkills = skillInput.trim()
      ? Array.from(
          new Set([
            ...skills,
            ...skillInput
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
          ])
        )
      : skills;

    const targetStatus = overrideStatus ?? status;

    const payload: JobFormInput = {
      title,
      department,
      location,
      employmentType,
      workplaceType,
      experienceLevel,
      minimumSalary: parseOptionalNumber(minimumSalary),
      maximumSalary: parseOptionalNumber(maximumSalary),
      salaryCurrency,
      description,
      responsibilities: responsibilitiesText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      requiredSkills: mergedSkills,
      qualifications: qualificationsText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      status: targetStatus,
      openings: Number(openings),
      closingDate: closingDate.trim() || null,
    };

    const validation = validateJobInput(payload);
    if (!validation.valid) {
      setErrors(validation.errors);
      setFormMessage({
        type: "error",
        text: "Please review the highlighted fields before saving.",
      });
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    setFormMessage(null);

    try {
      if (mode === "create") {
        const created = await jobsApi.createJob(payload);
        setFormMessage({
          type: "success",
          text:
            targetStatus === "draft"
              ? `Saved "${created.title}" as a draft in Supabase.`
              : `Published "${created.title}" to Supabase.`,
        });
        router.push(`/dashboard/jobs/${created.id}`);
      } else if (initialJob) {
        const updated = await jobsApi.updateJob(initialJob.id, payload);
        setFormMessage({
          type: "success",
          text: `Saved changes to "${updated.title}".`,
        });
        router.push(`/dashboard/jobs/${updated.id}`);
      }
    } catch (err) {
      setFormMessage({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Failed to save job to Supabase database.",
      });
      setIsSubmitting(false);
    }
  };

  const selectClasses =
    "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  const textareaClasses =
    "flex min-h-[110px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        handleSubmit();
      }}
      noValidate
      className="space-y-6"
    >
      {formMessage && (
        <div
          role="alert"
          className={cn(
            "flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm",
            formMessage.type === "error"
              ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          )}
        >
          {formMessage.type === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span>{formMessage.text}</span>
        </div>
      )}

      {mode === "create" && (
        <Card className="border-brand-indigo/25 bg-brand-indigo/[0.02]">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-brand-indigo" />
                <CardTitle className="text-base">
                  Auto-Fill with AI JD Parser (Optional)
                </CardTitle>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowJdHelper((prev) => !prev)}
              >
                {showJdHelper ? "Hide Parser" : "Paste Job Description"}
              </Button>
            </div>
            <CardDescription>
              Paste an unstructured job description and let Gemini extract title,
              skills, employment type, responsibilities, and qualifications for
              your review.
            </CardDescription>
          </CardHeader>
          {showJdHelper && (
            <CardContent className="space-y-3 pt-0">
              {jdHelperMessage && (
                <div
                  role="status"
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs",
                    jdHelperMessage.type === "error"
                      ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
                      : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  )}
                >
                  {jdHelperMessage.type === "error" ? (
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{jdHelperMessage.text}</span>
                </div>
              )}
              <textarea
                aria-label="Raw job description for AI parsing"
                value={rawJdText}
                onChange={(e) => setRawJdText(e.target.value)}
                rows={4}
                placeholder="Paste raw job description text here..."
                className={textareaClasses}
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={isParsingJd}
                  onClick={() => void handleParseJd()}
                >
                  <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                  {isParsingJd ? "Parsing JD..." : "Extract Fields with AI"}
                </Button>
              </div>
            </CardContent>
          )}
        </Card>
      )}

      {/* A. Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">A. Basic Information</CardTitle>
          <CardDescription>
            Core role identity, owning department, and open headcount.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2 lg:col-span-1">
            <label
              htmlFor="job-title"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Job Title <span className="text-destructive">*</span>
            </label>
            <Input
              id="job-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Senior Backend Engineer"
              aria-invalid={Boolean(errors.title)}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-destructive">{errors.title}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="job-department"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Department <span className="text-destructive">*</span>
            </label>
            <Input
              id="job-department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. Engineering, Design, People Ops"
              aria-invalid={Boolean(errors.department)}
            />
            {errors.department && (
              <p className="mt-1 text-xs text-destructive">
                {errors.department}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="job-openings"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Number of Openings <span className="text-destructive">*</span>
            </label>
            <Input
              id="job-openings"
              type="number"
              min={1}
              max={999}
              value={openings}
              onChange={(e) => setOpenings(e.target.value)}
              aria-invalid={Boolean(errors.openings)}
            />
            {errors.openings && (
              <p className="mt-1 text-xs text-destructive">{errors.openings}</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* B. Job Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">B. Job Details</CardTitle>
          <CardDescription>
            Work arrangement, location, seniority, and optional application deadline.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label
              htmlFor="job-employment-type"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Employment Type
            </label>
            <select
              id="job-employment-type"
              value={employmentType}
              onChange={(e) =>
                setEmploymentType(e.target.value as EmploymentType)
              }
              className={selectClasses}
            >
              {EMPLOYMENT_TYPE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="job-workplace-type"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Workplace Type
            </label>
            <select
              id="job-workplace-type"
              value={workplaceType}
              onChange={(e) =>
                setWorkplaceType(e.target.value as WorkplaceType)
              }
              className={selectClasses}
            >
              {WORKPLACE_TYPE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="job-location"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Location <span className="text-destructive">*</span>
            </label>
            <Input
              id="job-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. San Francisco, CA or US / EU"
              aria-invalid={Boolean(errors.location)}
            />
            {errors.location && (
              <p className="mt-1 text-xs text-destructive">{errors.location}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="job-experience-level"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Experience Level
            </label>
            <select
              id="job-experience-level"
              value={experienceLevel}
              onChange={(e) =>
                setExperienceLevel(e.target.value as ExperienceLevel)
              }
              className={selectClasses}
            >
              {EXPERIENCE_LEVEL_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="job-closing-date"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Closing Date (Optional)
            </label>
            <Input
              id="job-closing-date"
              type="date"
              value={closingDate}
              onChange={(e) => setClosingDate(e.target.value)}
              aria-invalid={Boolean(errors.closingDate)}
            />
            {errors.closingDate && (
              <p className="mt-1 text-xs text-destructive">
                {errors.closingDate}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* C. Compensation */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">C. Compensation</CardTitle>
          <CardDescription>
            Optional salary band displayed to candidates and recruiters.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="job-min-salary"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Minimum Salary
            </label>
            <Input
              id="job-min-salary"
              type="number"
              min={0}
              value={minimumSalary}
              onChange={(e) => setMinimumSalary(e.target.value)}
              placeholder="e.g. 120000"
              aria-invalid={Boolean(errors.minimumSalary)}
            />
            {errors.minimumSalary && (
              <p className="mt-1 text-xs text-destructive">
                {errors.minimumSalary}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="job-max-salary"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Maximum Salary
            </label>
            <Input
              id="job-max-salary"
              type="number"
              min={0}
              value={maximumSalary}
              onChange={(e) => setMaximumSalary(e.target.value)}
              placeholder="e.g. 160000"
              aria-invalid={Boolean(errors.maximumSalary)}
            />
            {errors.maximumSalary && (
              <p className="mt-1 text-xs text-destructive">
                {errors.maximumSalary}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="job-currency"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Currency
            </label>
            <select
              id="job-currency"
              value={salaryCurrency}
              onChange={(e) =>
                setSalaryCurrency(e.target.value as SalaryCurrency)
              }
              className={selectClasses}
            >
              {SALARY_CURRENCY_OPTIONS.map((curr) => (
                <option key={curr} value={curr}>
                  {curr}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* D. Job Description */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">D. Job Description</CardTitle>
          <CardDescription>
            Role overview, key responsibilities, required skills, and candidate qualifications.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div>
            <label
              htmlFor="job-description"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Job Description <span className="text-destructive">*</span>
            </label>
            <textarea
              id="job-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the team mission, impact of this role, and key challenges..."
              className={textareaClasses}
              aria-invalid={Boolean(errors.description)}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-destructive">
                {errors.description}
              </p>
            )}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <label
                htmlFor="job-responsibilities"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Responsibilities (one per line){" "}
                <span className="text-destructive">*</span>
              </label>
              <textarea
                id="job-responsibilities"
                value={responsibilitiesText}
                onChange={(e) => setResponsibilitiesText(e.target.value)}
                placeholder={
                  "Architect scalable TypeScript APIs\nMentor junior engineers through code reviews"
                }
                className={textareaClasses}
                aria-invalid={Boolean(errors.responsibilities)}
              />
              {errors.responsibilities && (
                <p className="mt-1 text-xs text-destructive">
                  {errors.responsibilities}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="job-qualifications"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Qualifications (one per line){" "}
                <span className="text-destructive">*</span>
              </label>
              <textarea
                id="job-qualifications"
                value={qualificationsText}
                onChange={(e) => setQualificationsText(e.target.value)}
                placeholder={
                  "4+ years of production full-stack experience\nStrong SQL & relational modeling fundamentals"
                }
                className={textareaClasses}
                aria-invalid={Boolean(errors.qualifications)}
              />
              {errors.qualifications && (
                <p className="mt-1 text-xs text-destructive">
                  {errors.qualifications}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="job-skills-input"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Required Skills <span className="text-destructive">*</span>
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="job-skills-input"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    addSkillsFromText(skillInput);
                  }
                }}
                placeholder="Type a skill and press Enter (or comma-separated)"
                aria-invalid={Boolean(errors.requiredSkills)}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => addSkillsFromText(skillInput)}
                className="shrink-0"
              >
                <Plus className="h-4 w-4" />
                Add Skill
              </Button>
            </div>

            {skills.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <Badge
                    key={skill}
                    variant="indigo"
                    className="gap-1.5 pr-1.5"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      aria-label={`Remove skill ${skill}`}
                      onClick={() => removeSkill(skill)}
                      className="rounded-full p-0.5 hover:bg-brand-indigo/20"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
            {errors.requiredSkills && (
              <p className="mt-1.5 text-xs text-destructive">
                {errors.requiredSkills}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* E. Publishing */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">E. Publishing</CardTitle>
          <CardDescription>
            {mode === "create"
              ? "Save as a private draft or publish as an active requisition in development storage."
              : "Update status or save edits to development storage."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {mode === "edit" ? (
            <div className="w-full sm:w-56">
              <label
                htmlFor="job-edit-status"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Job Status
              </label>
              <select
                id="job-edit-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as JobStatus)}
                className={selectClasses}
              >
                {JOB_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Stored in browser localStorage for Phase 3 preview (Supabase persistence connects in Phase 5).
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
            <Link
              href={
                mode === "edit" && initialJob
                  ? `/dashboard/jobs/${initialJob.id}`
                  : "/dashboard/jobs"
              }
              className={cn(buttonVariants({ variant: "ghost", size: "default" }))}
            >
              Cancel
            </Link>

            {mode === "create" ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={() => handleSubmit("draft")}
                >
                  <Save className="h-4 w-4" />
                  Save as Draft
                </Button>
                <Button
                  type="button"
                  variant="indigo"
                  disabled={isSubmitting}
                  onClick={() => handleSubmit("active")}
                >
                  <Send className="h-4 w-4" />
                  {isSubmitting ? "Publishing..." : "Publish Job"}
                </Button>
              </>
            ) : (
              <Button
                type="submit"
                variant="indigo"
                disabled={isSubmitting}
              >
                <Save className="h-4 w-4" />
                {isSubmitting ? "Saving..." : "Save Changes"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </form>
  );
}

