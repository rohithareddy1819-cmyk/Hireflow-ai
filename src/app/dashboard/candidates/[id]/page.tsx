import type { Metadata } from "next";
import { CandidateProfileView } from "@/components/candidates/candidate-profile-view";

export const metadata: Metadata = {
  title: "Candidate Profile",
};

export default async function CandidateProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CandidateProfileView candidateId={id} />;
}

