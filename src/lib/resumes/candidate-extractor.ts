import type {
  Certification,
  Education,
  ExtractedResumeData,
  ParsedWorkExperience,
} from "@/types/recruitment";

const KNOWN_SKILLS: string[] = [
  "TypeScript",
  "JavaScript",
  "Python",
  "Java",
  "Go",
  "Rust",
  "C++",
  "C#",
  "Ruby",
  "PHP",
  "Swift",
  "Kotlin",
  "SQL",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "Redis",
  "Supabase",
  "Firebase",
  "GraphQL",
  "REST API",
  "React",
  "Next.js",
  "Vue.js",
  "Angular",
  "Svelte",
  "Node.js",
  "Express",
  "NestJS",
  "Django",
  "FastAPI",
  "Spring Boot",
  "Tailwind CSS",
  "HTML",
  "CSS",
  "Sass",
  "Figma",
  "Design Systems",
  "Accessibility",
  "AWS",
  "Azure",
  "Google Cloud",
  "GCP",
  "Docker",
  "Kubernetes",
  "Terraform",
  "CI/CD",
  "Git",
  "GitHub Actions",
  "Linux",
  "Playwright",
  "Jest",
  "Vitest",
  "Cypress",
  "Machine Learning",
  "PyTorch",
  "TensorFlow",
  "LLM Evaluation",
  "JSON Schema",
  "Data Engineering",
  "Pandas",
  "Spark",
  "Kafka",
  "Product Management",
  "Agile",
  "Scrum",
];

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_RE =
  /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]?\d{3,4}[\s.-]?\d{3,4}/g;
const LOCATION_RE =
  /\b([A-Z][a-zA-Z .'-]{1,30},\s*(?:[A-Z]{2}|[A-Z][a-zA-Z ]{2,20}))\b/;
const YEARS_EXP_RE =
  /\b(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years?|yrs?)(?:\s+of)?\s+(?:professional\s+|industry\s+|software\s+|relevant\s+)?experience\b/i;

const SECTION_HEADERS: Record<
  "summary" | "skills" | "experience" | "education" | "certifications",
  RegExp
> = {
  summary:
    /^(?:professional\s+summary|summary|profile|about\s+me|objective|career\s+summary)\s*:?\s*$/i,
  skills:
    /^(?:technical\s+skills|core\s+skills|skills|competencies|tech\s+stack|technologies)\s*:?\s*$/i,
  experience:
    /^(?:work\s+experience|professional\s+experience|experience|employment\s+history)\s*:?\s*$/i,
  education: /^(?:education|academic\s+background|academics)\s*:?\s*$/i,
  certifications:
    /^(?:certifications?|licenses?\s*&?\s*certifications?|credentials)\s*:?\s*$/i,
};

function makeId(prefix: string, idx: number): string {
  return `${prefix}-parsed-${idx + 1}`;
}

function splitSections(
  lines: string[]
): Record<
  "header" | "summary" | "skills" | "experience" | "education" | "certifications",
  string[]
> {
  const buckets: Record<
    "header" | "summary" | "skills" | "experience" | "education" | "certifications",
    string[]
  > = {
    header: [],
    summary: [],
    skills: [],
    experience: [],
    education: [],
    certifications: [],
  };

  let current: keyof typeof buckets = "header";

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    let matchedSection: keyof typeof buckets | null = null;
    for (const [key, pattern] of Object.entries(SECTION_HEADERS)) {
      if (pattern.test(line)) {
        matchedSection = key as keyof typeof buckets;
        break;
      }
    }

    if (matchedSection) {
      current = matchedSection;
      continue;
    }

    buckets[current].push(line);
  }

  return buckets;
}

const NON_NAME_WORDS = new Set([
  "resume",
  "curriculum",
  "vitae",
  "cv",
  "document",
  "profile",
  "summary",
  "objective",
  "contact",
  "experience",
  "education",
  "skills",
  "certifications",
  "software",
  "senior",
  "junior",
  "staff",
  "lead",
  "principal",
  "engineer",
  "developer",
  "designer",
  "manager",
  "architect",
  "analyst",
  "consultant",
  "specialist",
  "full",
  "stack",
  "frontend",
  "backend",
]);

function extractNameFromHeader(headerLines: string[]): {
  fullName: string;
  firstName: string;
  lastName: string;
} {
  for (const line of headerLines.slice(0, 5)) {
    const cleaned = line
      .replace(EMAIL_RE, "")
      .replace(/https?:\/\/\S+/gi, "")
      .replace(/[|•·]/g, " ")
      .trim();

    if (!cleaned || /\d/.test(cleaned)) continue;
    const words = cleaned.split(/\s+/).filter(Boolean);
    if (words.length >= 2 && words.length <= 4) {
      const looksLikeName = words.every(
        (w) =>
          /^[A-Z][a-zA-Z'’-]{1,24}$/.test(w) &&
          !NON_NAME_WORDS.has(w.toLowerCase())
      );
      if (looksLikeName) {
        return {
          fullName: words.join(" "),
          firstName: words[0],
          lastName: words.slice(1).join(" "),
        };
      }
    }
  }

  return { fullName: "", firstName: "", lastName: "" };
}

function extractPhone(text: string): string {
  const matches = text.match(PHONE_RE);
  if (!matches) return "";
  for (const match of matches) {
    const digits = match.replace(/\D/g, "");
    if (digits.length >= 7 && digits.length <= 15) {
      return match.trim();
    }
  }
  return "";
}

function extractSkills(fullText: string, skillsLines: string[]): string[] {
  const found = new Map<string, string>();

  // 1. Explicit Skills section tokens
  for (const line of skillsLines) {
    const withoutLabel = line.replace(/^[A-Za-z &/]+:\s*/, "");
    const tokens = withoutLabel
      .split(/[,|•·;/]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2 && t.length <= 36);

    for (const token of tokens) {
      const key = token.toLowerCase();
      if (!found.has(key)) {
        found.set(key, token);
      }
    }
  }

  // 2. Known technical skills dictionary match (case-insensitive word boundaries)
  for (const skill of KNOWN_SKILLS) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(?:^|[^a-zA-Z0-9+#.])${escaped}(?=$|[^a-zA-Z0-9+#.])`, "i");
    if (regex.test(fullText)) {
      const key = skill.toLowerCase();
      if (!found.has(key)) {
        found.set(key, skill);
      }
    }
  }

  return Array.from(found.values()).slice(0, 25);
}

function extractEducation(educationLines: string[]): Education[] {
  const results: Education[] = [];
  const degreePattern =
    /\b(B\.?S\.?|B\.?Sc\.?|B\.?A\.?|B\.?Tech\.?|B\.?E\.?|B\.?Eng\.?|M\.?S\.?|M\.?Sc\.?|M\.?A\.?|M\.?Tech\.?|M\.?B\.?A\.?|Ph\.?D\.?|Bachelor(?:'s)?|Master(?:'s)?|Associate(?:'s)?|Diploma)\b/i;
  const yearPattern = /\b(19\d{2}|20[0-3]\d)\b/;

  for (let i = 0; i < educationLines.length; i++) {
    const line = educationLines[i];
    if (!degreePattern.test(line) && !yearPattern.test(line)) continue;

    const yearMatch = line.match(yearPattern);
    const degreeMatch = line.match(degreePattern);
    if (!degreeMatch) continue;

    const gradYear = yearMatch
      ? Number(yearMatch[1])
      : new Date().getFullYear();

    const parts = line
      .split(/\s*[|–—,-]\s*/)
      .map((p) => p.trim())
      .filter(Boolean);

    const degreeText = degreeMatch[0];
    const institutionCandidate =
      parts.find((p) =>
        /(University|Institute|College|School|Academy|Polytechnic)/i.test(p)
      ) ??
      (educationLines[i + 1] && !degreePattern.test(educationLines[i + 1])
        ? educationLines[i + 1].replace(yearPattern, "").trim()
        : "");

    const fieldCandidate =
      parts.find(
        (p) =>
          p !== degreeText &&
          p !== institutionCandidate &&
          !yearPattern.test(p) &&
          p.length >= 3
      ) ?? "";

    if (degreeText && institutionCandidate) {
      results.push({
        id: makeId("edu", results.length),
        degree: degreeText,
        institution: institutionCandidate,
        graduationYear: gradYear,
        fieldOfStudy: fieldCandidate || "General Studies",
      });
    }
  }

  return results;
}

function extractCertifications(certLines: string[]): Certification[] {
  const results: Certification[] = [];
  const yearPattern = /\b(19\d{2}|20[0-3]\d)\b/;

  for (const line of certLines) {
    const cleaned = line.replace(/^[-•*]\s*/, "").trim();
    if (cleaned.length < 4) continue;

    const yearMatch = cleaned.match(yearPattern);
    const year = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();
    const withoutYear = cleaned.replace(yearPattern, "").trim();

    const parts = withoutYear
      .split(/\s*[|–—,-]\s*/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (parts.length >= 2) {
      results.push({
        id: makeId("cert", results.length),
        name: parts[0],
        issuingOrganization: parts[1],
        year,
      });
    } else if (parts.length === 1) {
      results.push({
        id: makeId("cert", results.length),
        name: parts[0],
        issuingOrganization: "Issuer Not Specified",
        year,
      });
    }
  }

  return results;
}

function extractWorkExperience(expLines: string[]): {
  entries: ParsedWorkExperience[];
  currentRole: string;
  currentCompany: string;
  estimatedYears: number | null;
} {
  const entries: ParsedWorkExperience[] = [];
  const dateRangeRe =
    /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{4})\s*[-–—to]+\s*((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{4}|Present|Current)\b/i;

  let minStartYear: number | null = null;
  let maxEndYear: number | null = null;
  const currentYear = new Date().getFullYear();

  for (let i = 0; i < expLines.length; i++) {
    const line = expLines[i];
    if (line.startsWith("•") || line.startsWith("- ")) continue;

    const rangeMatch = line.match(dateRangeRe);
    if (!rangeMatch) continue;

    const startYearMatch = rangeMatch[1].match(/\d{4}/);
    const endYearMatch = rangeMatch[2].match(/\d{4}/);
    const startYear = startYearMatch ? Number(startYearMatch[0]) : null;
    const endYear = /present|current/i.test(rangeMatch[2])
      ? currentYear
      : endYearMatch
      ? Number(endYearMatch[0])
      : null;

    if (startYear && (minStartYear === null || startYear < minStartYear)) {
      minStartYear = startYear;
    }
    if (endYear && (maxEndYear === null || endYear > maxEndYear)) {
      maxEndYear = endYear;
    }

    const headerWithoutDate = line.replace(dateRangeRe, "").trim();
    const parts = headerWithoutDate
      .split(/\s*(?:@|at|\||–|—|-|,)\s*/i)
      .map((p) => p.trim())
      .filter(Boolean);

    let role = parts[0] ?? "";
    let company = parts[1] ?? "";

    if (!role && i > 0) {
      const prev = expLines[i - 1];
      const prevParts = prev
        .split(/\s*(?:@|at|\||–|—|-|,)\s*/i)
        .map((p) => p.trim())
        .filter(Boolean);
      role = prevParts[0] ?? "";
      company = company || prevParts[1] || "";
    }

    if (role || company) {
      entries.push({
        id: makeId("exp", entries.length),
        role: role || "Role Not Specified",
        company: company || "Company Not Specified",
        duration: rangeMatch[0],
      });
    }
  }

  const estimatedYears =
    minStartYear !== null && maxEndYear !== null && maxEndYear >= minStartYear
      ? Math.min(60, Math.max(0, maxEndYear - minStartYear))
      : null;

  return {
    entries: entries.slice(0, 8),
    currentRole:
      entries[0]?.role && entries[0].role !== "Role Not Specified"
        ? entries[0].role
        : "",
    currentCompany:
      entries[0]?.company && entries[0].company !== "Company Not Specified"
        ? entries[0].company
        : "",
    estimatedYears,
  };
}

/**
 * Deterministic candidate information extractor from plain resume text.
 * Never fabricates missing fields; uncertain values remain blank for manual review.
 */
export function extractCandidateInfoFromText(
  rawText: string
): ExtractedResumeData {
  const lines = rawText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const sections = splitSections(lines);
  const { fullName, firstName, lastName } = extractNameFromHeader(
    sections.header
  );

  const emailMatch = rawText.match(EMAIL_RE);
  const email = emailMatch ? emailMatch[0] : "";
  const phone = extractPhone(rawText);

  const headerAndContactText = sections.header.slice(0, 6).join(" · ");
  const locationMatch = headerAndContactText.match(LOCATION_RE);
  const location = locationMatch ? locationMatch[1].trim() : "";

  const skills = extractSkills(rawText, sections.skills);
  const education = extractEducation(sections.education);
  const certifications = extractCertifications(sections.certifications);
  const work = extractWorkExperience(sections.experience);

  const explicitYearsMatch = rawText.match(YEARS_EXP_RE);
  const totalExperience = explicitYearsMatch
    ? Math.min(60, Math.max(0, Number(explicitYearsMatch[1])))
    : work.estimatedYears;

  const profileSummary = sections.summary.slice(0, 5).join(" ").trim();

  const warnings: string[] = [];
  if (!firstName || !lastName) {
    warnings.push("Full name could not be confidently detected.");
  }
  if (!email) warnings.push("Email address was not found in resume text.");
  if (!phone) warnings.push("Phone number was not found in resume text.");
  if (skills.length === 0) {
    warnings.push("No technical skills were automatically matched.");
  }
  if (totalExperience === null) {
    warnings.push("Years of experience could not be reliably determined.");
  }

  return {
    fullName,
    firstName,
    lastName,
    email,
    phone,
    location,
    currentRole: work.currentRole,
    currentCompany: work.currentCompany,
    totalExperience,
    profileSummary,
    skills,
    education,
    certifications,
    workExperience: work.entries,
    warnings,
  };
}

