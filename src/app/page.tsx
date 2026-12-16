import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Bot,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Layers,
  Lock,
  Mail,
  MessageSquareText,
  Scale,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarketingNavbar } from "@/components/marketing/navbar";
import { HeroPreview } from "@/components/marketing/hero-preview";
import { PricingSection } from "@/components/marketing/pricing-section";
import { FaqAccordion } from "@/components/marketing/faq-accordion";
import { MarketingFooter } from "@/components/marketing/footer";
import { cn } from "@/lib/utils";

const TEAM_TYPES = [
  { label: "High-Growth Startups", icon: Sparkles },
  { label: "Engineering Organizations", icon: Layers },
  { label: "Enterprise Talent Ops", icon: Building2 },
  { label: "Multi-Site HR Departments", icon: Users },
];

const CORE_FEATURES = [
  {
    title: "Structured Job & JD Parsing",
    description:
      "Turn raw job descriptions into normalized required skills, preferred qualifications, and responsibilities in seconds.",
    icon: Briefcase,
  },
  {
    title: "Automated Resume Extraction",
    description:
      "Upload single or bulk PDF and DOCX resumes with schema-validated extraction of skills, experience, and education.",
    icon: UploadCloud,
  },
  {
    title: "Explainable Candidate Scoring",
    description:
      "Every matching score includes matched skills, missing requirements, and evidence grounded directly in the resume.",
    icon: ClipboardCheck,
  },
  {
    title: "Pipeline & Stage Tracking",
    description:
      "Move candidates seamlessly from Applied and Screening through Shortlisted, Interview, and Selected with full history.",
    icon: Users,
  },
  {
    title: "Personalized Interview Prep",
    description:
      "Generate technical, problem-solving, experience, and behavioral questions tailored to each candidate and role.",
    icon: MessageSquareText,
  },
  {
    title: "Multi-Tenant Data Isolation",
    description:
      "Strict PostgreSQL Row Level Security guarantees every company workspace operates in complete isolation.",
    icon: Lock,
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Create & structure the role",
    description:
      "Paste an existing job description or author from scratch. The JD Parser extracts structured skills and requirements.",
  },
  {
    step: "02",
    title: "Upload candidate resumes",
    description:
      "Drop PDF or DOCX resumes securely into your isolated company bucket. Files are validated and parsed automatically.",
  },
  {
    step: "03",
    title: "Review explainable rankings",
    description:
      "The Screening and Ranking agents compare resume evidence against job criteria without using protected attributes.",
  },
  {
    step: "04",
    title: "Interview, draft & hire",
    description:
      "Generate role-specific interview guides, review AI email drafts before sending, and track funnel metrics in real time.",
  },
];

const AI_AGENTS = [
  {
    code: "Agent 01",
    name: "JD Parser",
    purpose:
      "Extracts job title, required skills, preferred skills, experience level, responsibilities, and qualifications into validated JSON.",
    icon: FileText,
  },
  {
    code: "Agent 02",
    name: "Resume Parser",
    purpose:
      "Converts PDF and DOCX resumes into structured candidate profiles covering skills, work history, education, and projects.",
    icon: UploadCloud,
  },
  {
    code: "Agent 03",
    name: "Resume Screening Agent",
    purpose:
      "Evaluates candidate alignment against job requirements and produces an explainable score grounded in resume evidence.",
    icon: ClipboardCheck,
  },
  {
    code: "Agent 04",
    name: "Candidate Ranking Agent",
    purpose:
      "Compares shortlisted applicants across skills and experience with transparent rationales that recruiters can override.",
    icon: Scale,
  },
  {
    code: "Agent 05",
    name: "Interview Question Generator",
    purpose:
      "Builds tailored technical, problem-solving, experience-based, and behavioral questions with evaluation criteria.",
    icon: MessageSquareText,
  },
  {
    code: "Agent 06",
    name: "Candidate Communication Agent",
    purpose:
      "Drafts acknowledgements, interview invites, reminders, and status updates—always requiring explicit recruiter approval.",
    icon: Mail,
  },
  {
    code: "Agent 07",
    name: "Recruitment Insights Agent",
    purpose:
      "Analyzes real workspace database records to surface pipeline bottlenecks, conversion rates, and time-to-hire trends.",
    icon: BarChart3,
  },
];

const SAMPLE_TESTIMONIALS = [
  {
    quote:
      "Having matched skills and exact resume evidence side by side cut our initial engineering screen reviews down dramatically while keeping hiring managers aligned.",
    author: "Sample Persona — Maya Lin",
    role: "VP of Talent, Example SaaS Co.",
  },
  {
    quote:
      "The draft-first communication workflow and strict workspace isolation meant our compliance team approved adoption without friction.",
    author: "Sample Persona — David Okafor",
    role: "Head of People Operations, Example FinTech",
  },
  {
    quote:
      "Tailored interview questions generated from the candidate's actual project history improved signal quality in every technical round.",
    author: "Sample Persona — Sofia Alvarez",
    role: "Engineering Manager, Example Cloud",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNavbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border bg-background pt-16 pb-20 sm:pt-24 sm:pb-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.12),_transparent_70%)]"
          />
          <div className="container">
            <div className="mx-auto max-w-3xl text-center">
              <Badge variant="indigo" className="mb-5">
                <Bot className="h-3.5 w-3.5" />
                Multi-Tenant AI Recruitment Platform
              </Badge>

              <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-[3.5rem] lg:leading-[1.1]">
                Recruit Smarter. Hire Faster.
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Let AI handle the busywork. Transform your recruitment workflow with intelligent AI agents that parse job descriptions, screen resumes, rank candidates transparently, and simplify hiring.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/dashboard"
                  className={cn(
                    buttonVariants({ variant: "indigo", size: "lg" })
                  )}
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/#features"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" })
                  )}
                >
                  Explore Features
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Explainable scoring
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Human-in-the-loop decisions
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  PostgreSQL RLS tenant isolation
                </span>
              </div>
            </div>

            <HeroPreview />
          </div>
        </section>

        {/* Built For Section (No Fabricated Logos) */}
        <section className="border-b border-border bg-card py-10">
          <div className="container">
            <p className="text-center text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Engineered for modern talent teams across every hiring model
            </p>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {TEAM_TYPES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-center justify-center gap-2.5 rounded-lg border border-border/80 bg-background/60 px-4 py-3 text-sm font-medium text-foreground"
                  >
                    <Icon className="h-4 w-4 text-brand-indigo" />
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Feature Highlights */}
        <section id="features" className="py-20 sm:py-24">
          <div className="container">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="outline" className="mb-3">
                Platform Capabilities
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Everything recruiters need in one cohesive workspace
              </h2>
              <p className="mt-3 text-base text-muted-foreground">
                Built from the ground up with real database pipelines, role-based access, and modular AI orchestration.
              </p>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {CORE_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <Card key={feature.title} className="transition-shadow hover:shadow-elevated">
                    <CardHeader>
                      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-indigo/10 text-brand-indigo">
                        <Icon className="h-5 w-5" />
                      </div>
                      <CardTitle>{feature.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {feature.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-y border-border bg-muted/30 py-20 sm:py-24"
        >
          <div className="container">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="indigo" className="mb-3">
                End-to-End Workflow
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                From job posting to shortlist in four structured steps
              </h2>
              <p className="mt-3 text-base text-muted-foreground">
                Each stage records structured state in PostgreSQL so nothing gets lost in spreadsheets or email threads.
              </p>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS.map((item) => (
                <div
                  key={item.step}
                  className="relative rounded-xl border border-border bg-card p-6 shadow-card"
                >
                  <span className="font-mono text-xs font-semibold text-brand-indigo">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-2 text-base font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* AI Agent Architecture */}
        <section id="ai-agents" className="py-20 sm:py-24">
          <div className="container">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <Badge variant="violet" className="mb-3">
                  Modular AI Architecture
                </Badge>
                <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                  Seven specialized agents. One accountable workflow.
                </h2>
                <p className="mt-3 text-base text-muted-foreground">
                  Instead of a single opaque prompt, HireFlow AI separates parsing, screening, ranking, interviewing, communication, and analytics into discrete, schema-validated agents.
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>
                  Fairness Guardrail: Zero protected attributes &amp; no auto-rejections
                </span>
              </div>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {AI_AGENTS.map((agent) => {
                const Icon = agent.icon;
                return (
                  <Card key={agent.name} className="flex flex-col justify-between">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold text-brand-indigo">
                          {agent.code}
                        </span>
                        <Icon className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <CardTitle className="pt-1 text-base">{agent.name}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {agent.purpose}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="border-t border-border bg-brand-navy py-20 text-white sm:py-24">
          <div className="container">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5">
                <Badge className="mb-3 border-brand-indigo/40 bg-brand-indigo/20 text-indigo-200">
                  Why HireFlow AI
                </Badge>
                <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  Built for speed without sacrificing rigor or trust
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
                  Recruiting software handles sensitive candidate careers and private company data. HireFlow AI combines structured Gemini intelligence with enterprise PostgreSQL security.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
                {[
                  {
                    title: "Explainable Evidence",
                    text: "Inspect exact matched skills, missing qualifications, and grounded rationales for every score.",
                  },
                  {
                    title: "Strict Tenant Isolation",
                    text: "Organization IDs and database-level RLS policies isolate every company's jobs and resumes.",
                  },
                  {
                    title: "Human Final Decision",
                    text: "Recruiters can override rankings, edit drafts, and control every pipeline transition.",
                  },
                  {
                    title: "Real Database Analytics",
                    text: "Track conversion rates, screening progress, and bottlenecks from live query data.",
                  },
                ].map((benefit) => (
                  <div
                    key={benefit.title}
                    className="rounded-xl border border-white/10 bg-white/5 p-5"
                  >
                    <h3 className="text-base font-semibold text-white">
                      {benefit.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">
                      {benefit.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials (Clearly Marked Sample Content) */}
        <section className="py-20 sm:py-24">
          <div className="container">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="outline" className="mb-3">
                Sample Testimonials — Illustrative Feedback
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Designed around real recruiter workflows
              </h2>
              <p className="mt-3 text-sm text-muted-foreground">
                The quotes below are illustrative sample scenarios showing how talent teams apply HireFlow AI.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {SAMPLE_TESTIMONIALS.map((item) => (
                <Card key={item.author} className="flex flex-col justify-between">
                  <CardContent className="pt-6">
                    <p className="text-sm leading-relaxed text-foreground">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                  </CardContent>
                  <div className="border-t border-border px-6 py-4">
                    <p className="text-sm font-semibold text-foreground">
                      {item.author}
                    </p>
                    <p className="text-xs text-muted-foreground">{item.role}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <PricingSection />

        {/* FAQ */}
        <section id="faq" className="py-20 sm:py-24">
          <div className="container">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <Badge variant="outline" className="mb-3">
                Frequently Asked Questions
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Architecture, AI fairness, and security
              </h2>
              <p className="mt-3 text-base text-muted-foreground">
                Clear answers on how multi-tenancy, resume screening, and human oversight work inside HireFlow AI.
              </p>
            </div>

            <FaqAccordion />

            <div className="mx-auto mt-14 max-w-3xl rounded-2xl border border-border bg-card p-8 text-center shadow-card">
              <h3 className="text-2xl font-bold tracking-tight text-foreground">
                Explore the HireFlow AI workspace preview
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Inspect the Phase 1 dashboard foundation, sidebar navigation, and recruitment pipeline preview using development sample data.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  href="/dashboard"
                  className={cn(
                    buttonVariants({ variant: "indigo", size: "lg" })
                  )}
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/#ai-agents"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" })
                  )}
                >
                  View AI Agents
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}

