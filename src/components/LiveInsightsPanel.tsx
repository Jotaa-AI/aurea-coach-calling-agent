"use client";

import { AlertTriangle, CheckCircle2, Circle, Gauge, ListChecks } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { CoachAnalysis } from "@/types/call";

export function LiveInsightsPanel({ analysis }: { analysis: CoachAnalysis }) {
  return (
    <Card className="border-zinc-200 bg-white shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Gauge className="size-4 text-[#0f2d5c]" />
          Inteligencia de llamada
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        <section className="grid gap-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-zinc-800">Calidad en vivo</span>
            <span className="font-mono text-zinc-700">{analysis.qualityScore}/100</span>
          </div>
          <Progress className="h-2 bg-zinc-100" value={analysis.qualityScore} />
          <div className="grid grid-cols-2 gap-2 text-xs">
            <MetricPill label="Preguntas" value={String(analysis.questionCount)} />
            <MetricPill label="Ratio Joel" value={`${analysis.talkRatio}%`} />
          </div>
        </section>

        <section className="grid gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-zinc-800">
            <ListChecks className="size-4 text-[#0f2d5c]" />
            Playbook minimo
          </div>
          <div className="grid gap-2">
            {analysis.playbookChecks.map((check) => (
              <div
                className={cn(
                  "flex gap-2 rounded-lg border px-3 py-2 text-sm",
                  check.done
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-zinc-200 bg-zinc-50 text-zinc-600"
                )}
                key={check.id}
              >
                {check.done ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                ) : (
                  <Circle className="mt-0.5 size-4 shrink-0" />
                )}
                <div>
                  <div className="font-medium">{check.label}</div>
                  {!check.done && <div className="mt-0.5 text-xs leading-5">{check.hint}</div>}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-medium text-zinc-800">
              <AlertTriangle className="size-4 text-amber-700" />
              Riesgos
            </div>
            <Badge className="border-zinc-200 bg-zinc-50 text-zinc-600" variant="outline">
              {analysis.dealRisks.length}
            </Badge>
          </div>
          <div className="grid gap-2">
            {analysis.dealRisks.map((risk) => (
              <p
                className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-5 text-amber-950"
                key={risk}
              >
                {risk}
              </p>
            ))}
          </div>
        </section>
      </CardContent>
    </Card>
  );
}

function MetricPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2">
      <div className="text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-500">
        {label}
      </div>
      <div className="mt-1 font-mono font-semibold text-zinc-900">{value}</div>
    </div>
  );
}
