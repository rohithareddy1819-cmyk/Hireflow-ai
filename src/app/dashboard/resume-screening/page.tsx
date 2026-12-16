import type { Metadata } from "next";
import { ResumeScreeningWorkspace } from "@/components/screening/resume-screening-workspace";

export const metadata: Metadata = {
  title: "Resume Screening",
};

export default function ResumeScreeningPage() {
  return <ResumeScreeningWorkspace />;
}
