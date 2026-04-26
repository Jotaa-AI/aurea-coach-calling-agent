"use client";

import { Download, FileJson, FileText, RotateCcw, Volume2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useCallStore } from "@/lib/callStore";
import {
  downloadJsonReport,
  downloadMarkdownReport,
  formatDuration,
} from "@/lib/reportGenerator";

export function FinalReport() {
  const session = useCallStore((state) => state.session);
  const reset = useCallStore((state) => state.reset);
  const report = session?.report;

  if (!session || !report) return null;

  return (
    <section className="mx-auto grid min-h-[100dvh] max-w-6xl gap-5 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 border-b border-zinc-200 pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <Badge className="mb-3 border-[#0f2d5c]/15 bg-[#f5f8fc] text-[#0f2d5c]" variant="outline">
            Aurea Coach
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-950">Reporte final</h1>
          <p className="mt-2 text-sm text-zinc-600">
            {report.clinicName} · {new Date(report.dateTime).toLocaleString("es-ES")} · {formatDuration(report.duration)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            className="h-10"
            onClick={() => downloadMarkdownReport(report)}
            type="button"
            variant="outline"
          >
            <FileText className="size-4" />
            Descargar Markdown
          </Button>
          <Button
            className="h-10"
            onClick={() => downloadJsonReport(report)}
            type="button"
            variant="outline"
          >
            <FileJson className="size-4" />
            Descargar JSON
          </Button>
          <Button className="h-10 bg-[#0f2d5c] text-white hover:bg-[#173d78]" onClick={reset} type="button">
            <RotateCcw className="size-4" />
            Nueva llamada
          </Button>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <Card className="border-zinc-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle>Resultado</CardTitle>
            <CardDescription>Lectura rapida para decidir siguiente paso.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid grid-cols-2 gap-3">
              <Kpi label="Resultado" value={report.outcome} />
              <Kpi label="Interes" value={report.interestLevel} />
              <Kpi label="Dolores" value={String(report.detectedPains.length)} />
              <Kpi label="Objeciones" value={String(report.detectedObjections.length)} />
            </div>
            <Separator />
            <Section title="Resumen corto" items={[report.summary]} />
            <Section title="Proxima accion recomendada" items={[report.nextAction]} />
            {report.audioBlobUrl && (
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                <div className="mb-2 flex items-center gap-2 text-sm font-medium text-zinc-900">
                  <Volume2 className="size-4 text-[#0f2d5c]" />
                  Audio grabado
                </div>
                <audio className="w-full" controls src={report.audioBlobUrl}>
                  <track kind="captions" />
                </audio>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-zinc-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle>Seguimiento</CardTitle>
            <CardDescription>Mensajes posteriores listos para adaptar.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <CopyBlock title="WhatsApp posterior sugerido" text={report.whatsappFollowUp} />
            <CopyBlock title="Email posterior sugerido" text={report.emailFollowUp} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="border-zinc-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle>Dolores y objeciones</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-5">
            <Section
              empty="Sin dolores claros detectados."
              items={report.detectedPains.map((pain) => `${pain.label}: ${pain.evidence}`)}
              title="Dolores detectados"
            />
            <Section
              empty="Sin objeciones detectadas."
              items={report.detectedObjections.map((objection) => `${objection.label}: ${objection.evidence}`)}
              title="Objeciones detectadas"
            />
          </CardContent>
        </Card>

        <Card className="border-zinc-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle>Aprendizaje comercial</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-5">
            <Section
              empty="No hay suficientes preguntas registradas."
              items={report.questionsThatWorked}
              title="Preguntas que funcionaron"
            />
            <Section
              empty="Sin momentos claros."
              items={report.bestMoments}
              title="Momentos positivos"
            />
            <Section
              empty="Sin mejoras claras."
              items={report.improvementMoments}
              title="Momentos donde mejorar"
            />
          </CardContent>
        </Card>
      </div>

      <Card className="border-zinc-200 bg-white shadow-sm">
        <CardHeader>
          <CardTitle>Transcripcion completa</CardTitle>
          <CardDescription>Incluida tambien en Markdown y JSON.</CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="max-h-[460px] overflow-auto rounded-lg border border-zinc-200 bg-zinc-50 p-4 whitespace-pre-wrap text-sm leading-6 text-zinc-700">
            {report.fullTranscript || "Sin transcripcion."}
          </pre>
        </CardContent>
      </Card>

      <div className="flex items-center justify-end pb-8">
        <Button
          className="h-10"
          onClick={() => downloadMarkdownReport(report)}
          type="button"
          variant="outline"
        >
          <Download className="size-4" />
          Exportar reporte
        </Button>
      </div>
    </section>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
      <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">
        {label}
      </div>
      <div className="mt-2 text-base font-semibold text-zinc-950">{value}</div>
    </div>
  );
}

function Section({
  empty,
  items,
  title,
}: {
  empty?: string;
  items: string[];
  title: string;
}) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold text-zinc-950">{title}</h2>
      <div className="grid gap-2">
        {items.length ? (
          items.map((item) => (
            <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm leading-6 text-zinc-700" key={item}>
              {item}
            </p>
          ))
        ) : (
          <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm leading-6 text-zinc-500">
            {empty}
          </p>
        )}
      </div>
    </section>
  );
}

function CopyBlock({ text, title }: { text: string; title: string }) {
  return (
    <section className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
      <h2 className="mb-2 text-sm font-semibold text-zinc-950">{title}</h2>
      <p className="whitespace-pre-wrap text-sm leading-6 text-zinc-700">{text}</p>
    </section>
  );
}
