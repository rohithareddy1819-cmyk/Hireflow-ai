import type { JobFormInput } from "@/types/recruitment";

export type JobValidationErrors = Partial<
  Record<
    | "title"
    | "department"
    | "location"
    | "openings"
    | "minimumSalary"
    | "maximumSalary"
    | "description"
    | "responsibilities"
    | "requiredSkills"
    | "qualifications"
    | "closingDate",
    string
  >
>;

export function validateJobInput(input: JobFormInput): {
  valid: boolean;
  errors: JobValidationErrors;
} {
  const errors: JobValidationErrors = {};

  const title = input.title.trim();
  if (!title) {
    errors.title = "Job title is required.";
  } else if (title.length < 3) {
    errors.title = "Job title must be at least 3 characters.";
  } else if (title.length > 120) {
    errors.title = "Job title cannot exceed 120 characters.";
  }

  if (!input.department.trim()) {
    errors.department = "Department is required.";
  }

  if (!input.location.trim()) {
    errors.location = "Location is required.";
  }

  if (
    !Number.isFinite(input.openings) ||
    !Number.isInteger(input.openings) ||
    input.openings < 1 ||
    input.openings > 999
  ) {
    errors.openings = "Number of openings must be a whole number between 1 and 999.";
  }

  if (input.minimumSalary !== null) {
    if (!Number.isFinite(input.minimumSalary) || input.minimumSalary < 0) {
      errors.minimumSalary = "Minimum salary must be a positive number.";
    }
  }

  if (input.maximumSalary !== null) {
    if (!Number.isFinite(input.maximumSalary) || input.maximumSalary < 0) {
      errors.maximumSalary = "Maximum salary must be a positive number.";
    } else if (
      input.minimumSalary !== null &&
      input.maximumSalary < input.minimumSalary
    ) {
      errors.maximumSalary =
        "Maximum salary must be greater than or equal to minimum salary.";
    }
  }

  const description = input.description.trim();
  if (!description) {
    errors.description = "Job description is required.";
  } else if (description.length < 20) {
    errors.description =
      "Please provide a meaningful job description (at least 20 characters).";
  }

  if (input.responsibilities.filter((r) => r.trim().length > 0).length === 0) {
    errors.responsibilities = "Add at least one key responsibility.";
  }

  if (input.requiredSkills.filter((s) => s.trim().length > 0).length === 0) {
    errors.requiredSkills = "Add at least one required skill.";
  }

  if (input.qualifications.filter((q) => q.trim().length > 0).length === 0) {
    errors.qualifications = "Add at least one qualification.";
  }

  if (input.closingDate) {
    const parsed = Date.parse(input.closingDate);
    if (Number.isNaN(parsed)) {
      errors.closingDate = "Please enter a valid closing date.";
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function formatSalaryRange(
  min: number | null,
  max: number | null,
  currency: string
): string | null {
  if (min === null && max === null) return null;

  const fmt = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  });

  if (min !== null && max !== null) {
    return `${fmt.format(min)} – ${fmt.format(max)}`;
  }
  if (min !== null) {
    return `From ${fmt.format(min)}`;
  }
  return `Up to ${fmt.format(max!)}`;
}

export function formatShortDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

