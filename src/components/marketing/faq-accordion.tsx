"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "How does HireFlow AI keep company data isolated across tenants?",
    answer:
      "Every tenant-owned record (jobs, candidates, resumes, screening results, interviews, notes, and audit logs) carries an organization_id enforced by PostgreSQL Row Level Security (RLS) policies and verified server-side on every request. Users in Company A can never read or mutate Company B's data.",
  },
  {
    question: "Does the AI automatically reject candidates?",
    answer:
      "No. HireFlow AI is designed with strict human-in-the-loop governance. The Resume Screening and Ranking agents surface explainable scores grounded in resume evidence alongside matched and missing skills, while human recruiters always make status and hiring decisions.",
  },
  {
    question: "How do you prevent demographic bias in AI scoring?",
    answer:
      "Our screening prompt templates and JSON validation schemas explicitly evaluate only job-relevant criteria—skills, experience, education, and project evidence—and exclude protected characteristics such as age, gender, race, religion, disability, or nationality.",
  },
  {
    question: "Which resume file formats are supported?",
    answer:
      "Recruiters can upload PDF and DOCX resumes with server-side MIME type and size validation. Files are stored privately in Supabase Storage scoped by organization ID.",
  },
  {
    question: "Are candidate emails sent automatically by the Communication Agent?",
    answer:
      "Never without approval. The Candidate Communication Agent generates structured email drafts (acknowledgements, interview invitations, reminders, and status updates) that a recruiter must review and explicitly approve before sending.",
  },
  {
    question: "Can multiple team members collaborate with different permissions?",
    answer:
      "Yes. Organizations support four roles—Owner, Admin, Recruiter, and Hiring Manager—enforcing role-based permissions across team management, job publishing, candidate evaluation, and workspace settings.",
  },
];

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = React.useState<number | null>(0);

  return (
    <div className="mx-auto max-w-3xl divide-y divide-border rounded-xl border border-border bg-card shadow-card">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.question} className="px-6 py-4">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 py-1 text-left text-sm font-semibold text-foreground sm:text-base"
            >
              <span>{item.question}</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
                  isOpen && "rotate-180 text-brand-indigo"
                )}
              />
            </button>
            {isOpen && (
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                {item.answer}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

