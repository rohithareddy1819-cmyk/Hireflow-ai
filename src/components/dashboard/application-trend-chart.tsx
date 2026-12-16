"use client";

import * as React from "react";
import { TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ApplicationTrendPoint } from "@/types/recruitment";

interface ApplicationTrendChartProps {
  data: ApplicationTrendPoint[];
  rangeLabel: string;
}

export function ApplicationTrendChart({
  data,
  rangeLabel,
}: ApplicationTrendChartProps) {
  const [activeIndex, setActiveIndex] = React.useState<number>(
    Math.max(data.length - 1, 0)
  );

  React.useEffect(() => {
    setActiveIndex(Math.max(data.length - 1, 0));
  }, [data]);

  const width = 620;
  const height = 240;
  const padLeft = 40;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 34;

  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const maxVal = Math.max(
    ...data.map((d) => Math.max(d.applications, d.shortlisted)),
    10
  );
  const yMax = Math.ceil((maxVal * 1.15) / 5) * 5;
  const yTicks = [0, Math.round(yMax * 0.5), yMax];

  const getX = (idx: number) => {
    if (data.length <= 1) return padLeft + plotWidth / 2;
    return padLeft + (idx / (data.length - 1)) * plotWidth;
  };

  const getY = (val: number) => {
    return padTop + plotHeight - (val / yMax) * plotHeight;
  };

  const applicationsPoints = data.map((d, i) => ({
    x: getX(i),
    y: getY(d.applications),
  }));
  const shortlistedPoints = data.map((d, i) => ({
    x: getX(i),
    y: getY(d.shortlisted),
  }));

  const buildLinePath = (pts: { x: number; y: number }[]) =>
    pts
      .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(" ");

  const buildAreaPath = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return "";
    const baseline = padTop + plotHeight;
    return `${buildLinePath(pts)} L ${pts[pts.length - 1].x.toFixed(1)} ${baseline} L ${pts[0].x.toFixed(1)} ${baseline} Z`;
  };

  const activePoint = data[activeIndex] ?? data[0];
  const activeAppsX = getX(activeIndex);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-brand-indigo" />
            <CardTitle>Candidate Application Trend</CardTitle>
          </div>
          <CardDescription className="mt-1">
            Sample application and shortlist volume for{" "}
            <span className="font-medium text-foreground">{rangeLabel}</span>.
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <span className="h-2.5 w-2.5 rounded-full bg-brand-indigo" />
              Applications
            </span>
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <span className="h-2.5 w-2.5 rounded-full bg-brand-violet" />
              Shortlisted
            </span>
          </div>
          <Badge variant="outline">Sample Trend</Badge>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between space-y-4">
        <div className="relative w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`Candidate application trend chart for ${rangeLabel}`}
            className="h-60 w-full select-none"
          >
            <defs>
              <linearGradient
                id="hireflowAppsArea"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#6366F1" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#6366F1" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Horizontal gridlines & Y ticks */}
            {yTicks.map((tick) => {
              const y = getY(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity="0.12"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-muted-foreground text-[11px] font-mono"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Vertical hover crosshair */}
            <line
              x1={activeAppsX}
              y1={padTop}
              x2={activeAppsX}
              y2={padTop + plotHeight}
              stroke="#6366F1"
              strokeOpacity="0.35"
              strokeWidth="1.5"
            />

            {/* Area fill & lines */}
            <path
              d={buildAreaPath(applicationsPoints)}
              fill="url(#hireflowAppsArea)"
            />
            <path
              d={buildLinePath(applicationsPoints)}
              fill="none"
              stroke="#6366F1"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={buildLinePath(shortlistedPoints)}
              fill="none"
              stroke="#8B5CF6"
              strokeWidth="2"
              strokeDasharray="5 4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Interactive data points & X labels */}
            {data.map((point, idx) => {
              const x = getX(idx);
              const yApps = getY(point.applications);
              const yShort = getY(point.shortlisted);
              const isSelected = idx === activeIndex;

              return (
                <g key={point.label}>
                  <text
                    x={x}
                    y={height - 10}
                    textAnchor="middle"
                    className="fill-muted-foreground text-[11px]"
                  >
                    {point.label}
                  </text>

                  <circle
                    cx={x}
                    cy={yApps}
                    r={isSelected ? 5.5 : 3.5}
                    fill="#6366F1"
                    stroke="hsl(var(--card))"
                    strokeWidth="2"
                  />
                  <circle
                    cx={x}
                    cy={yShort}
                    r={isSelected ? 5 : 3}
                    fill="#8B5CF6"
                    stroke="hsl(var(--card))"
                    strokeWidth="2"
                  />

                  {/* Accessible interactive hit target */}
                  <rect
                    x={x - plotWidth / Math.max(data.length * 2, 2)}
                    y={padTop}
                    width={plotWidth / Math.max(data.length, 1)}
                    height={plotHeight + 24}
                    fill="transparent"
                    tabIndex={0}
                    role="button"
                    aria-label={`${point.fullDateLabel}: ${point.applications} applications, ${point.shortlisted} shortlisted`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onFocus={() => setActiveIndex(idx)}
                    onClick={() => setActiveIndex(idx)}
                    className="cursor-pointer outline-none"
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Tooltip / Selected Point Readout */}
        {activePoint && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-4 py-2.5 text-xs">
            <div>
              <span className="font-semibold text-foreground">
                {activePoint.fullDateLabel}
              </span>
              <span className="ml-2 text-muted-foreground">
                (Hover or focus points to inspect)
              </span>
            </div>
            <div className="flex items-center gap-4 font-mono">
              <span className="text-brand-indigo font-semibold">
                {activePoint.applications} applied
              </span>
              <span className="text-brand-violet font-semibold">
                {activePoint.shortlisted} shortlisted
              </span>
              <span className="text-muted-foreground">
                {activePoint.applications > 0
                  ? `${Math.round((activePoint.shortlisted / activePoint.applications) * 100)}% rate`
                  : "0% rate"}
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

