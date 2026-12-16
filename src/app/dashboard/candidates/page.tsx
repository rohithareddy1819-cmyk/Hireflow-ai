import type { Metadata } from "next";
import { CandidatesManager } from "@/components/candidates/candidates-manager";

export const metadata: Metadata = {
  title: "Candidate Management",
};

export default function CandidatesPage() {
  return <CandidatesManager />;
}
