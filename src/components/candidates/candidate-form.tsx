"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { ResumeUploadPanel } from "@/components/candidates/resume-upload-panel";
import { JobStatusBadge } from "@/components/jobs/job-status-badge";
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
  CANDIDATE_SOURCE_OPTIONS,
  CANDIDATE_STAGE_OPTIONS,
} from "@/lib/sample-data";
import {
  type CandidateValidationErrors,
  validateCandidateInput,
} from "@/lib/validators/candidate";
import {
  ApiClientError,
  candidatesApi,
  jobsApi,
  resumesApi,
} from "@/services/api-client";
import { cn } from "@/lib/utils";
import type {
  Candidate,
  CandidateFormInput,
  CandidateSource,
  CandidateStage,
  Certification,
  Education,
  ExtractedResumeData,
  Job,
  ResumeRecord,
} from "@/types/recruitment";

interface CandidateFormProps {
  mode: "create" | "edit";
  initialCandidate?: Candidate;
}

function makeTempId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export function CandidateForm({ mode, initialCandidate }: CandidateFormProps) {
  const router = useRouter();
  const [availableJobs, setAvailableJobs] = React.useState<Job[]>([]);

  const [firstName, setFirstName] = React.useState(
    initialCandidate?.firstName ?? ""
  );
  const [lastName, setLastName] = React.useState(
    initialCandidate?.lastName ?? ""
  );
  const [email, setEmail] = React.useState(initialCandidate?.email ?? "");
  const [phone, setPhone] = React.useState(initialCandidate?.phone ?? "");
  const [location, setLocation] = React.useState(
    initialCandidate?.location ?? ""
  );

  const [currentRole, setCurrentRole] = React.useState(
    initialCandidate?.currentRole ?? ""
  );
  const [currentCompany, setCurrentCompany] = React.useState(
    initialCandidate?.currentCompany ?? ""
  );
  const [totalExperience, setTotalExperience] = React.useState(
    String(initialCandidate?.totalExperience ?? 2)
  );
  const [profileSummary, setProfileSummary] = React.useState(
    initialCandidate?.profileSummary ?? ""
  );

  const [skills, setSkills] = React.useState<string[]>(
    initialCandidate?.skills ?? []
  );
  const [skillInput, setSkillInput] = React.useState("");

  const [education, setEducation] = React.useState<Education[]>(
    initialCandidate?.education ?? []
  );
  const [certifications, setCertifications] = React.useState<Certification[]>(
    initialCandidate?.certifications ?? []
  );

  const [linkedJobIds, setLinkedJobIds] = React.useState<string[]>(
    initialCandidate?.linkedJobIds ?? []
  );
  const [stage, setStage] = React.useState<CandidateStage>(
    initialCandidate?.stage ?? "applied"
  );
  const [source, setSource] = React.useState<CandidateSource>(
    initialCandidate?.source ?? "Direct Application"
  );

  const [errors, setErrors] = React.useState<CandidateValidationErrors>({});
  const [uploadedResume, setUploadedResume] =
    React.useState<ResumeRecord | null>(null);
  const [formMessage, setFormMessage] = React.useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const applyExtractedData = (
    extracted: ExtractedResumeData,
    overwriteExisting: boolean
  ) => {
    if (extracted.firstName && (overwriteExisting || !firstName.trim())) {
      setFirstName(extracted.firstName);
    }
    if (extracted.lastName && (overwriteExisting || !lastName.trim())) {
      setLastName(extracted.lastName);
    }
    if (extracted.email && (overwriteExisting || !email.trim())) {
      setEmail(extracted.email);
    }
    if (extracted.phone && (overwriteExisting || !phone.trim())) {
      setPhone(extracted.phone);
    }
    if (extracted.location && (overwriteExisting || !location.trim())) {
      setLocation(extracted.location);
    }
    if (extracted.currentRole && (overwriteExisting || !currentRole.trim())) {
      setCurrentRole(extracted.currentRole);
    }
    if (
      extracted.currentCompany &&
      (overwriteExisting || !currentCompany.trim())
    ) {
      setCurrentCompany(extracted.currentCompany);
    }
    if (
      extracted.totalExperience !== null &&
      (overwriteExisting || totalExperience === "2")
    ) {
      setTotalExperience(String(extracted.totalExperience));
    }
    if (
      extracted.profileSummary &&
      (overwriteExisting || !profileSummary.trim())
    ) {
      setProfileSummary(extracted.profileSummary);
    }
    if (extracted.skills.length > 0) {
      setSkills((prev) => {
        if (overwriteExisting) return extracted.skills;
        const lower = new Set(prev.map((s) => s.toLowerCase()));
        return [
          ...prev,
          ...extracted.skills.filter((s) => !lower.has(s.toLowerCase())),
        ];
      });
    }
    if (
      extracted.education.length > 0 &&
      (overwriteExisting || education.length === 0)
    ) {
      setEducation(extracted.education);
    }
    if (
      extracted.certifications.length > 0 &&
      (overwriteExisting || certifications.length === 0)
    ) {
      setCertifications(extracted.certifications);
    }
  };

  React.useEffect(() => {
    let active = true;
    jobsApi
      .listJobs()
      .then((rows) => {
        if (active) setAvailableJobs(rows);
      })
      .catch(() => {
        if (active) setAvailableJobs([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const addSkillsFromText = (raw: string) => {
    const incoming = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (incoming.length === 0) return;

    setSkills((prev) => {
      const existingLower = new Set(prev.map((s) => s.toLowerCase()));
      const uniqueNew = incoming.filter(
        (s) => !existingLower.has(s.toLowerCase())
      );
      return [...prev, ...uniqueNew];
    });
    setSkillInput("");
    setErrors((prev) => ({ ...prev, skills: undefined }));
  };

  const removeSkill = (target: string) => {
    setSkills((prev) => prev.filter((s) => s !== target));
  };

  const addEducationRow = () => {
    setEducation((prev) => [
      ...prev,
      {
        id: makeTempId("edu"),
        degree: "",
        institution: "",
        fieldOfStudy: "",
        graduationYear: new Date().getFullYear(),
      },
    ]);
  };

  const updateEducationRow = (
    id: string,
    patch: Partial<Education>
  ) => {
    setEducation((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
  };

  const removeEducationRow = (id: string) => {
    setEducation((prev) => prev.filter((row) => row.id !== id));
  };

  const addCertificationRow = () => {
    setCertifications((prev) => [
      ...prev,
      {
        id: makeTempId("cert"),
        name: "",
        issuingOrganization: "",
        year: new Date().getFullYear(),
      },
    ]);
  };

  const updateCertificationRow = (
    id: string,
    patch: Partial<Certification>
  ) => {
    setCertifications((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
  };

  const removeCertificationRow = (id: string) => {
    setCertifications((prev) => prev.filter((row) => row.id !== id));
  };

  const toggleJobSelection = (jobId: string) => {
    setLinkedJobIds((prev) =>
      prev.includes(jobId)
        ? prev.filter((id) => id !== jobId)
        : [...prev, jobId]
    );
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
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

    const parsedExp = Number(totalExperience);
    const payload: CandidateFormInput = {
      firstName,
      lastName,
      email,
      phone,
      location,
      profileSummary,
      currentRole,
      currentCompany,
      totalExperience: Number.isNaN(parsedExp) ? -1 : parsedExp,
      skills: mergedSkills,
      education,
      certifications,
      linkedJobIds,
      stage,
      source,
    };

    const validation = validateCandidateInput(payload);
    if (!validation.valid) {
      setErrors(validation.errors);
      setFormMessage({
        type: "error",
        text: "Please fix the highlighted fields before saving.",
      });
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    setFormMessage(null);

    try {
      if (mode === "create") {
        const created = await candidatesApi.createCandidate(payload);
        if (uploadedResume) {
          await resumesApi
            .attachToCandidate(uploadedResume.id, created.id)
            .catch(() => {
              // Candidate saved cleanly; resume attachment error is non-fatal
            });
        }
        setFormMessage({
          type: "success",
          text: `Saved candidate "${created.firstName} ${created.lastName}" in Supabase.`,
        });
        router.push(`/dashboard/candidates/${created.id}`);
      } else if (initialCandidate) {
        const updated = await candidatesApi.updateCandidate(
          initialCandidate.id,
          payload
        );
        setFormMessage({
          type: "success",
          text: `Updated candidate "${updated.firstName} ${updated.lastName}".`,
        });
        router.push(`/dashboard/candidates/${updated.id}`);
      }
    } catch (err) {
      setFormMessage({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Failed to save candidate to Supabase database.",
      });
      setIsSubmitting(false);
    }
  };

  const selectClass =
    "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  const textareaClass =
    "flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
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
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Resume Upload &amp; Parsing (Optional)
            </CardTitle>
            <CardDescription>
              Upload a candidate PDF resume first to pre-fill available fields for review. Uncertain fields stay blank for manual input.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ResumeUploadPanel
              onUploaded={({ resume }) => {
                setUploadedResume(resume);
                if (resume.extractedData) {
                  applyExtractedData(resume.extractedData, false);
                  setFormMessage({
                    type: "success",
                    text: "Extracted available fields from PDF resume. Please review and correct below before saving.",
                  });
                }
              }}
            />

            {uploadedResume?.extractedData && (
              <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">
                    Parsed Resume Review Ready
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      applyExtractedData(uploadedResume.extractedData!, true)
                    }
                    className="h-7 text-xs"
                  >
                    Re-apply Extracted Fields
                  </Button>
                </div>
                {uploadedResume.extractedData.workExperience.length > 0 && (
                  <div>
                    <p className="font-medium text-muted-foreground mb-1">
                      Detected Work Experience:
                    </p>
                    <ul className="space-y-1 text-foreground">
                      {uploadedResume.extractedData.workExperience.map((exp) => (
                        <li key={exp.id}>
                          &bull; <strong>{exp.role}</strong> at {exp.company} (
                          {exp.duration})
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* A. Personal Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">A. Personal Information</CardTitle>
          <CardDescription>
            Candidate contact details and location.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label
              htmlFor="cand-first-name"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              First Name <span className="text-destructive">*</span>
            </label>
            <Input
              id="cand-first-name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="e.g. Jordan"
              aria-invalid={Boolean(errors.firstName)}
            />
            {errors.firstName && (
              <p className="mt-1 text-xs text-destructive">
                {errors.firstName}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="cand-last-name"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Last Name <span className="text-destructive">*</span>
            </label>
            <Input
              id="cand-last-name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="e.g. Alvarez"
              aria-invalid={Boolean(errors.lastName)}
            />
            {errors.lastName && (
              <p className="mt-1 text-xs text-destructive">{errors.lastName}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="cand-email"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Email <span className="text-destructive">*</span>
            </label>
            <Input
              id="cand-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. jordan.alvarez@example.com"
              aria-invalid={Boolean(errors.email)}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-destructive">{errors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="cand-phone"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Phone <span className="text-destructive">*</span>
            </label>
            <Input
              id="cand-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. +1 (415) 555-0199"
              aria-invalid={Boolean(errors.phone)}
            />
            {errors.phone && (
              <p className="mt-1 text-xs text-destructive">{errors.phone}</p>
            )}
          </div>

          <div className="sm:col-span-2 lg:col-span-2">
            <label
              htmlFor="cand-location"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Location <span className="text-destructive">*</span>
            </label>
            <Input
              id="cand-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Chicago, IL or Remote (EU)"
              aria-invalid={Boolean(errors.location)}
            />
            {errors.location && (
              <p className="mt-1 text-xs text-destructive">{errors.location}</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* B. Professional Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            B. Professional Information
          </CardTitle>
          <CardDescription>
            Current role, employer, experience, and summary.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="cand-role"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Current Role <span className="text-destructive">*</span>
              </label>
              <Input
                id="cand-role"
                value={currentRole}
                onChange={(e) => setCurrentRole(e.target.value)}
                placeholder="e.g. Senior Backend Engineer"
                aria-invalid={Boolean(errors.currentRole)}
              />
              {errors.currentRole && (
                <p className="mt-1 text-xs text-destructive">
                  {errors.currentRole}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="cand-company"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Current Company <span className="text-destructive">*</span>
              </label>
              <Input
                id="cand-company"
                value={currentCompany}
                onChange={(e) => setCurrentCompany(e.target.value)}
                placeholder="e.g. Acme Systems"
                aria-invalid={Boolean(errors.currentCompany)}
              />
              {errors.currentCompany && (
                <p className="mt-1 text-xs text-destructive">
                  {errors.currentCompany}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="cand-experience"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Total Experience (Years){" "}
                <span className="text-destructive">*</span>
              </label>
              <Input
                id="cand-experience"
                type="number"
                min={0}
                max={60}
                step="0.5"
                value={totalExperience}
                onChange={(e) => setTotalExperience(e.target.value)}
                aria-invalid={Boolean(errors.totalExperience)}
              />
              {errors.totalExperience && (
                <p className="mt-1 text-xs text-destructive">
                  {errors.totalExperience}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="cand-summary"
              className="mb-1.5 block text-xs font-semibold text-foreground"
            >
              Profile Summary <span className="text-destructive">*</span>
            </label>
            <textarea
              id="cand-summary"
              value={profileSummary}
              onChange={(e) => setProfileSummary(e.target.value)}
              placeholder="Summarize background, core strengths, and notable achievements..."
              className={textareaClass}
              aria-invalid={Boolean(errors.profileSummary)}
            />
            {errors.profileSummary && (
              <p className="mt-1 text-xs text-destructive">
                {errors.profileSummary}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* C. Skills */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">C. Skills</CardTitle>
          <CardDescription>
            Add multiple technical or domain skills as removable tags (duplicates prevented automatically).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="cand-skills-input"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addSkillsFromText(skillInput);
                }
              }}
              placeholder="Type skill(s) and press Enter or comma"
              aria-invalid={Boolean(errors.skills)}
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
            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => (
                <Badge key={skill} variant="indigo" className="gap-1.5 pr-1.5">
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

          {errors.skills && (
            <p className="text-xs text-destructive">{errors.skills}</p>
          )}
        </CardContent>
      </Card>

      {/* D. Education */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
          <div>
            <CardTitle className="text-base">D. Education</CardTitle>
            <CardDescription className="mt-1">
              Academic degrees and graduation details.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addEducationRow}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Education
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {education.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No education entries added yet. Click &ldquo;Add Education&rdquo; to include academic history.
            </p>
          ) : (
            education.map((edu, index) => (
              <div
                key={edu.id}
                className="rounded-lg border border-border bg-muted/20 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Education #{index + 1}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeEducationRow(edu.id)}
                    className="h-7 px-2 text-xs text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Input
                    value={edu.degree}
                    onChange={(e) =>
                      updateEducationRow(edu.id, { degree: e.target.value })
                    }
                    placeholder="Degree (e.g. B.S. CS)"
                    aria-label={`Degree ${index + 1}`}
                  />
                  <Input
                    value={edu.institution}
                    onChange={(e) =>
                      updateEducationRow(edu.id, {
                        institution: e.target.value,
                      })
                    }
                    placeholder="Institution"
                    aria-label={`Institution ${index + 1}`}
                  />
                  <Input
                    value={edu.fieldOfStudy}
                    onChange={(e) =>
                      updateEducationRow(edu.id, {
                        fieldOfStudy: e.target.value,
                      })
                    }
                    placeholder="Field of study"
                    aria-label={`Field of study ${index + 1}`}
                  />
                  <Input
                    type="number"
                    min={1950}
                    max={new Date().getFullYear() + 6}
                    value={edu.graduationYear}
                    onChange={(e) =>
                      updateEducationRow(edu.id, {
                        graduationYear: Number(e.target.value) || 0,
                      })
                    }
                    placeholder="Graduation year"
                    aria-label={`Graduation year ${index + 1}`}
                  />
                </div>
              </div>
            ))
          )}
          {errors.education && (
            <p className="text-xs text-destructive">{errors.education}</p>
          )}
        </CardContent>
      </Card>

      {/* E. Certifications */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
          <div>
            <CardTitle className="text-base">E. Certifications</CardTitle>
            <CardDescription className="mt-1">
              Optional professional credentials and licenses.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addCertificationRow}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Certification
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {certifications.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No certifications added yet.
            </p>
          ) : (
            certifications.map((cert, index) => (
              <div
                key={cert.id}
                className="rounded-lg border border-border bg-muted/20 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Certification #{index + 1}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeCertificationRow(cert.id)}
                    className="h-7 px-2 text-xs text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Input
                    value={cert.name}
                    onChange={(e) =>
                      updateCertificationRow(cert.id, { name: e.target.value })
                    }
                    placeholder="Certification name"
                    aria-label={`Certification name ${index + 1}`}
                  />
                  <Input
                    value={cert.issuingOrganization}
                    onChange={(e) =>
                      updateCertificationRow(cert.id, {
                        issuingOrganization: e.target.value,
                      })
                    }
                    placeholder="Issuing organization"
                    aria-label={`Issuing organization ${index + 1}`}
                  />
                  <Input
                    type="number"
                    min={1950}
                    max={new Date().getFullYear() + 6}
                    value={cert.year}
                    onChange={(e) =>
                      updateCertificationRow(cert.id, {
                        year: Number(e.target.value) || 0,
                      })
                    }
                    placeholder="Year"
                    aria-label={`Certification year ${index + 1}`}
                  />
                </div>
              </div>
            ))
          )}
          {errors.certifications && (
            <p className="text-xs text-destructive">{errors.certifications}</p>
          )}
        </CardContent>
      </Card>

      {/* F. Job Application */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">F. Job Application</CardTitle>
          <CardDescription>
            Associate this candidate with one or more existing jobs. Application counts update automatically.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {availableJobs.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No jobs exist in local storage yet. Create a job first to link candidates.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {availableJobs.map((job) => {
                const checked = linkedJobIds.includes(job.id);
                return (
                  <label
                    key={job.id}
                    className={cn(
                      "flex cursor-pointer items-start justify-between gap-3 rounded-lg border p-3.5 transition-colors",
                      checked
                        ? "border-brand-indigo bg-brand-indigo/5"
                        : "border-border bg-background hover:bg-muted/40"
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleJobSelection(job.id)}
                        className="mt-1 h-4 w-4 rounded border-input accent-brand-indigo"
                      />
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {job.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {job.department} &middot; {job.location}
                        </p>
                      </div>
                    </div>
                    <JobStatusBadge status={job.status} />
                  </label>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* G. Recruitment Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">G. Recruitment Information</CardTitle>
          <CardDescription>
            Initial or current recruitment pipeline stage and acquisition source.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cand-stage"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Recruitment Stage
              </label>
              <select
                id="cand-stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as CandidateStage)}
                className={selectClass}
              >
                {CANDIDATE_STAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="cand-source"
                className="mb-1.5 block text-xs font-semibold text-foreground"
              >
                Candidate Source
              </label>
              <select
                id="cand-source"
                value={source}
                onChange={(e) => setSource(e.target.value as CandidateSource)}
                className={selectClass}
              >
                {CANDIDATE_SOURCE_OPTIONS.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-4">
            <Link
              href={
                mode === "edit" && initialCandidate
                  ? `/dashboard/candidates/${initialCandidate.id}`
                  : "/dashboard/candidates"
              }
              className={cn(buttonVariants({ variant: "ghost", size: "default" }))}
            >
              Cancel
            </Link>
            <Button type="submit" variant="indigo" disabled={isSubmitting}>
              <Save className="h-4 w-4" />
              {isSubmitting
                ? "Saving..."
                : mode === "create"
                ? "Save Candidate"
                : "Save Changes"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}

