import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, KeyRound } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Forgot Password",
};

export default function ForgotPasswordPlaceholderPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
      <div className="mb-6">
        <BrandLogo href="/" />
      </div>
      <Card className="w-full max-w-md">
        <CardHeader>
          <Badge variant="indigo" className="w-fit mb-2">
            <KeyRound className="h-3 w-3" />
            Deferred to Final Phase
          </Badge>
          <CardTitle>Password Recovery Deferred</CardTitle>
          <CardDescription>
            Password reset and authentication will be implemented in the final development phase.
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

