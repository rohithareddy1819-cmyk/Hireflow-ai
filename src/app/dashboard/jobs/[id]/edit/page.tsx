import type { Metadata } from "next";
import { JobEditView } from "@/components/jobs/job-edit-view";

export const metadata: Metadata = {
  title: "Edit Job",
};

export default async function EditJobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <JobEditView jobId={id} />;
}

