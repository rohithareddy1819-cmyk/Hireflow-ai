import Link from "next/link";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  href?: string;
  className?: string;
  compact?: boolean;
}

export function BrandLogo({
  href = "/",
  className,
  compact = false,
}: BrandLogoProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-navy text-white shadow-subtle ring-1 ring-brand-indigo/30 dark:bg-brand-indigo">
        <Sparkles className="h-4 w-4 text-brand-violet dark:text-white" />
      </span>
      {!compact && (
        <span className="flex items-baseline gap-1 text-base font-semibold tracking-tight text-foreground">
          <span>HireFlow</span>
          <span className="text-brand-indigo">AI</span>
        </span>
      )}
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {content}
    </Link>
  );
}

