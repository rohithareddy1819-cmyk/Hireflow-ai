import { Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface SampleDataBannerProps {
  message: string;
}

export function SampleDataBanner({ message }: SampleDataBannerProps) {
  return (
    <div
      role="status"
      className="flex flex-col gap-2 rounded-xl border border-brand-indigo/25 bg-brand-indigo/5 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5 sm:items-center">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-indigo sm:mt-0" />
        <p className="text-xs leading-relaxed text-foreground sm:text-sm">
          {message}
        </p>
      </div>
      <Badge variant="indigo" className="w-fit shrink-0">
        Development Sample Data
      </Badge>
    </div>
  );
}

