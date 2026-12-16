import type { Metadata } from "next";
import { CandidateEditView } from "@/components/candidates/candidate-edit-view";

export const metadata: Metadata = {
  title: "Edit Candidate",
};

export default async function EditCandidatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CandidateEditView candidateId={id} />;
}

