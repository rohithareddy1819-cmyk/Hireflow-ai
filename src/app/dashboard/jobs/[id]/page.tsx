import type { Metadata } from "next";
import { JobDetailsView } from "@/components/jobs/job-details-view";

export const metadata: Metadata = {
  title: "Job Details",
};

export default async function JobDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <JobDetailsView jobId={id} />;
}

