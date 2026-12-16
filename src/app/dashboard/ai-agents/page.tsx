import type { Metadata } from "next";
import { AiAgentsConsole } from "@/components/ai-agents/ai-agents-console";

export const metadata: Metadata = {
  title: "AI Agents",
};

export default function AiAgentsPage() {
  return <AiAgentsConsole />;
}
