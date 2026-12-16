import type { Metadata } from "next";
import { JobsManager } from "@/components/jobs/jobs-manager";

export const metadata: Metadata = {
  title: "Job Management",
};

export default function JobsPage() {
  return <JobsManager />;
}
