import type { CandidateFormInput } from "@/types/recruitment";

export type CandidateValidationErrors = Partial<
  Record<
    | "firstName"
    | "lastName"
    | "email"
    | "phone"
    | "location"
    | "currentRole"
    | "currentCompany"
    | "totalExperience"
    | "profileSummary"
    | "skills"
    | "education"
    | "certifications",
    string
  >
>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_ALLOWED_REGEX = /^[+\d()\-\s.]{7,24}$/;

export function validateCandidateInput(input: CandidateFormInput): {
  valid: boolean;
  errors: CandidateValidationErrors;
} {
  const errors: CandidateValidationErrors = {};
  const maxYear = new Date().getFullYear() + 6;

  if (!input.firstName.trim() || input.firstName.trim().length < 2) {
    errors.firstName = "First name is required (at least 2 characters).";
  }

  if (!input.lastName.trim() || input.lastName.trim().length < 2) {
    errors.lastName = "Last name is required (at least 2 characters).";
  }

  const email = input.email.trim();
  if (!email) {
    errors.email = "Email address is required.";
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  const phone = input.phone.trim();
  const digitCount = phone.replace(/\D/g, "").length;
  if (!phone) {
    errors.phone = "Phone number is required.";
  } else if (!PHONE_ALLOWED_REGEX.test(phone) || digitCount < 7 || digitCount > 15) {
    errors.phone = "Please enter a valid phone number (7–15 digits).";
  }

  if (!input.location.trim()) {
    errors.location = "Location is required.";
  }

  if (!input.currentRole.trim()) {
    errors.currentRole = "Current role is required.";
  }

  if (!input.currentCompany.trim()) {
    errors.currentCompany = "Current company is required.";
  }

  if (
    !Number.isFinite(input.totalExperience) ||
    input.totalExperience < 0 ||
    input.totalExperience > 60
  ) {
    errors.totalExperience =
      "Total experience must be between 0 and 60 years.";
  }

  if (!input.profileSummary.trim() || input.profileSummary.trim().length < 15) {
    errors.profileSummary =
      "Profile summary must be at least 15 characters.";
  }

  if (input.skills.filter((s) => s.trim().length > 0).length === 0) {
    errors.skills = "Add at least one skill.";
  }

  for (const edu of input.education) {
    if (
      !edu.degree.trim() ||
      !edu.institution.trim() ||
      !edu.fieldOfStudy.trim()
    ) {
      errors.education =
        "Each education entry requires degree, institution, and field of study.";
      break;
    }
    if (
      !Number.isInteger(edu.graduationYear) ||
      edu.graduationYear < 1950 ||
      edu.graduationYear > maxYear
    ) {
      errors.education = `Graduation year must be between 1950 and ${maxYear}.`;
      break;
    }
  }

  for (const cert of input.certifications) {
    if (!cert.name.trim() || !cert.issuingOrganization.trim()) {
      errors.certifications =
        "Each certification entry requires name and issuing organization.";
      break;
    }
    if (
      !Number.isInteger(cert.year) ||
      cert.year < 1950 ||
      cert.year > maxYear
    ) {
      errors.certifications = `Certification year must be between 1950 and ${maxYear}.`;
      break;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function getCandidateFullName(candidate: {
  firstName: string;
  lastName: string;
}): string {
  return `${candidate.firstName} ${candidate.lastName}`.trim();
}

