"use client";

import {
  AlertTriangle,
  Ear,
  Handshake,
  PauseCircle,
  ShieldAlert,
  Target,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { CallStage, CallStatus, CoachAnalysis, CoachState, SignalLevel } from "@/types/call";
import { COACH_STATE_LABELS } from "@/types/call";

const stateStyles: Record<CoachState, string> = {
  listening: "border-zinc-200 bg-zinc-50 text-zinc-700",
  pain_detected: "border-sky-200 bg-sky-50 text-sky-800",
  objection_detected: "border-amber-200 bg-amber-50 text-amber-900",
  dig_deeper: "border-indigo-200 bg-indigo-50 text-indigo-800",
  ask_meeting: "border-emerald-200 bg-emerald-50 text-emerald-800",
  closing_suggested: "border-emerald-200 bg-emerald-50 text-emerald-800",
  aggressive_risk: "border-red-200 bg-red-50 text-red-800",
  do_not_sell_yet: "border-zinc-200 bg-zinc-50 text-zinc-700",
  paused: "border-zinc-200 bg-zinc-50 text-zinc-600",
};

const levelValue: Record<SignalLevel, number> = {
  bajo: 28,
  medio: 62,
  alto: 88,
};

const stageLabels: Record<CallStage, string> = {
  apertura: "Apertura",
  diagnostico: "Diagnostico",
  dolor: "Dolor",
  cierre: "Cierre",
  seguimiento: "Siguiente paso",
};

export function AureaCoachCard({
  analysis,
  status,
}: {
  analysis: CoachAnalysis;
  status: CallStatus;
}) {
  return (
    <Card className="sticky top-28 border-zinc-200 bg-white shadow-sm">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="text-lg">Aurea Coach</CardTitle>
            <CardDescription>Lectura comercial de la llamada en directo</CardDescription>
          </div>
          <div className="flex size-10 items-center justify-center rounded-lg border border-[#0f2d5c]/15 bg-[#f5f8fc] text-[#0f2d5c]">
            <StateIcon state={analysis.state} />
          </div>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className={cn("rounded-lg border px-3 py-3", stateStyles[analysis.state])}>
          <div className="text-xs font-medium uppercase tracking-[0.12em] opacity-70">
            Estado actual
          </div>
          <div className="mt-1 text-base font-semibold">
            {status === "paused" ? COACH_STATE_LABELS.paused : COACH_STATE_LABELS[analysis.state]}
          </div>
        </div>

        <Metric label="Nivel de interes estimado" level={analysis.interestLevel} />
        <Metric label="Urgencia comercial" level={analysis.urgencyLevel} />

        <div className="grid grid-cols-3 gap-2">
          <MiniMetric label="Etapa" value={stageLabels[analysis.callStage]} />
          <MiniMetric label="Score" value={`${analysis.qualityScore}/100`} />
          <MiniMetric label="Habla Joel" value={`${analysis.talkRatio}%`} />
        </div>

        <div className="grid gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3">
          <InfoLine label="Dolor principal detectado" value={analysis.primaryPain} />
          <InfoLine label="Objecion principal detectada" value={analysis.primaryObjection} />
          <InfoLine label="Proxima accion recomendada" value={analysis.nextRecommendedAction} />
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge className="border-zinc-200 bg-white text-zinc-700" variant="outline">
            Riesgo {analysis.riskLevel}
          </Badge>
          {analysis.closingSignal && (
            <Badge className="border-emerald-200 bg-emerald-50 text-emerald-800" variant="outline">
              Senal de cierre
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-2">
      <div className="text-[10px] font-medium uppercase tracking-[0.12em] text-zinc-500">
        {label}
      </div>
      <div className="mt-1 truncate font-mono text-xs font-semibold text-zinc-900">{value}</div>
    </div>
  );
}

function Metric({ label, level }: { label: string; level: SignalLevel }) {
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-zinc-600">{label}</span>
        <span className="font-medium text-zinc-950">{level}</span>
      </div>
      <Progress className="h-2 bg-zinc-100" value={levelValue[level]} />
    </div>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">
        {label}
      </div>
      <div className="mt-1 text-sm leading-5 text-zinc-800">{value}</div>
    </div>
  );
}

function StateIcon({ state }: { state: CoachState }) {
  if (state === "objection_detected") return <AlertTriangle className="size-5" />;
  if (state === "ask_meeting" || state === "closing_suggested") {
    return <Handshake className="size-5" />;
  }
  if (state === "aggressive_risk") return <ShieldAlert className="size-5" />;
  if (state === "dig_deeper" || state === "pain_detected") {
    return <Target className="size-5" />;
  }
  if (state === "paused") return <PauseCircle className="size-5" />;
  if (state === "do_not_sell_yet") return <TrendingUp className="size-5" />;
  return <Ear className="size-5" />;
}
