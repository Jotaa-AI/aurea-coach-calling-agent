"use client";

import { useEffect, useRef, useState } from "react";
import { MessageSquare, PenLine, UserRoundCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { SpeakerType, TranscriptSegment } from "@/types/call";
import { SPEAKER_LABELS } from "@/types/call";

const speakerStyles: Record<SpeakerType, string> = {
  commercial: "border-[#0f2d5c]/20 bg-[#f5f8fc]",
  clinic: "border-emerald-200 bg-emerald-50/70",
  unknown: "border-amber-200 bg-amber-50/70",
};

export function TranscriptPanel({
  compact,
  interimTranscript,
  onAddManualSegment,
  onUpdateSpeaker,
  segments,
}: {
  compact?: boolean;
  interimTranscript: string;
  onAddManualSegment: (text: string, speaker: SpeakerType) => void;
  onUpdateSpeaker: (segmentId: string, speaker: SpeakerType) => void;
  segments: TranscriptSegment[];
}) {
  const [manualText, setManualText] = useState("");
  const [manualSpeaker, setManualSpeaker] = useState<SpeakerType>("clinic");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [segments.length, interimTranscript]);

  function submitManual() {
    onAddManualSegment(manualText, manualSpeaker);
    setManualText("");
  }

  return (
    <Card className="border-zinc-200 bg-white shadow-sm">
      {!compact && (
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <MessageSquare className="size-4 text-[#0f2d5c]" />
              Transcripcion
            </CardTitle>
            <Badge className="border-zinc-200 bg-zinc-50 text-zinc-600" variant="outline">
              {segments.length} turnos
            </Badge>
          </div>
        </CardHeader>
      )}
      <CardContent className={cn("grid gap-4", compact && "p-0")}>
        <ScrollArea className={cn("rounded-lg border border-zinc-200 bg-zinc-50/70", compact ? "h-52" : "h-[56vh] min-h-96")}>
          <div className="grid gap-3 p-3">
            {segments.length === 0 && !interimTranscript && (
              <div className="flex min-h-40 flex-col items-center justify-center rounded-lg border border-dashed border-zinc-200 bg-white p-6 text-center">
                <UserRoundCheck className="mb-3 size-6 text-zinc-400" />
                <p className="text-sm font-medium text-zinc-800">Aun no hay transcripcion</p>
                <p className="mt-1 max-w-xs text-xs leading-5 text-zinc-500">
                  El coach empezara con la pregunta inicial y actualizara recomendaciones con cada turno.
                </p>
              </div>
            )}

            {segments.map((segment) => (
              <article
                className={cn("rounded-lg border p-3", speakerStyles[segment.speaker])}
                key={segment.id}
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-white text-zinc-700" variant="outline">
                      {SPEAKER_LABELS[segment.speaker]}
                    </Badge>
                    <span className="font-mono text-[11px] text-zinc-500">
                      {new Date(segment.timestamp).toLocaleTimeString("es-ES", {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </span>
                  </div>
                  <Select
                    onValueChange={(value) => onUpdateSpeaker(segment.id, value as SpeakerType)}
                    value={segment.speaker}
                  >
                    <SelectTrigger className="h-8 w-44 border-zinc-200 bg-white text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="commercial">Joel / Comercial</SelectItem>
                      <SelectItem value="clinic">Clinica / Interlocutor</SelectItem>
                      <SelectItem value="unknown">Speaker desconocido</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <p className="text-sm leading-6 text-zinc-800">{segment.text}</p>
                <div className="mt-2 text-[11px] text-zinc-500">
                  confianza {(segment.confidence * 100).toFixed(0)}% · {segment.source || "speech"}
                </div>
              </article>
            ))}

            {interimTranscript && (
              <article className="rounded-lg border border-dashed border-zinc-300 bg-white p-3">
                <Badge className="mb-2 border-zinc-200 bg-zinc-50 text-zinc-600" variant="outline">
                  escuchando...
                </Badge>
                <p className="text-sm leading-6 text-zinc-500">{interimTranscript}</p>
              </article>
            )}
            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        <div className="grid gap-2 rounded-lg border border-zinc-200 bg-white p-3">
          <div className="flex items-center gap-2 text-sm font-medium text-zinc-800">
            <PenLine className="size-4 text-[#0f2d5c]" />
            Modo simulacion / correccion manual
          </div>
          <Textarea
            className="min-h-20 resize-none border-zinc-200 text-sm shadow-none focus-visible:ring-[#0f2d5c]/15"
            onChange={(event) => setManualText(event.target.value)}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") submitManual();
            }}
            placeholder="Pega aqui una intervencion: 'Tenemos muchas consultas por WhatsApp pero no siempre contestamos al momento...'"
            value={manualText}
          />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Select onValueChange={(value) => setManualSpeaker(value as SpeakerType)} value={manualSpeaker}>
              <SelectTrigger className="h-9 border-zinc-200 bg-white text-sm sm:w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="commercial">Joel / Comercial</SelectItem>
                <SelectItem value="clinic">Clinica / Interlocutor</SelectItem>
                <SelectItem value="unknown">Speaker desconocido</SelectItem>
              </SelectContent>
            </Select>
            <Button
              className="h-9 bg-[#0f2d5c] text-white hover:bg-[#173d78]"
              onClick={submitManual}
              type="button"
            >
              Anadir turno
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
