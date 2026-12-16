import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Building2 } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Sign Up",
};

export default function SignupPlaceholderPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
      <div className="mb-6">
        <BrandLogo href="/" />
      </div>
      <Card className="w-full max-w-md">
        <CardHeader>
          <Badge variant="indigo" className="w-fit mb-2">
            <Building2 className="h-3 w-3" />
            Deferred to Final Phase
          </Badge>
          <CardTitle>Workspace Registration Deferred</CardTitle>
          <CardDescription>
            Authentication and company workspace signup will be implemented in the final development phase. You can explore the Phase 1 dashboard preview now.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ variant: "indigo" }), "w-full")}
          >
            Open Dashboard Preview
          </Link>
          <Link
            href="/"
            className={cn(buttonVariants({ variant: "outline" }), "w-full")}
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Landing Page
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

