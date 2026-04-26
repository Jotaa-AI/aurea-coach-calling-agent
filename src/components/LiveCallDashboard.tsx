"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  CalendarClock,
  CheckCircle2,
  CircleSlash,
  Clock,
  FileText,
  Focus,
  Info,
  Mic,
  Pause,
  PhoneOff,
  Play,
  Radio,
  SearchCheck,
  Send,
  XCircle,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { AureaCoachCard } from "@/components/AureaCoachCard";
import { LiveInsightsPanel } from "@/components/LiveInsightsPanel";
import { SuggestionPanel } from "@/components/SuggestionPanel";
import { TranscriptPanel } from "@/components/TranscriptPanel";
import type { AudioRecorderController } from "@/lib/audioRecorder";
import {
  pauseRecording,
  resumeRecording,
  startRecording,
  stopRecording,
} from "@/lib/audioRecorder";
import { useCallStore } from "@/lib/callStore";
import {
  createLiveTranscriber,
  transcribeAudioChunk,
  type LiveTranscriberController,
} from "@/lib/transcriptionClient";
import { formatDuration } from "@/lib/reportGenerator";
import type { CallOutcome, SpeakerType } from "@/types/call";

export function LiveCallDashboard() {
  const session = useCallStore((state) => state.session);
  const status = useCallStore((state) => state.status);
  const focusMode = useCallStore((state) => state.focusMode);
  const interimTranscript = useCallStore((state) => state.interimTranscript);
  const lastError = useCallStore((state) => state.lastError);
  const appendTranscriptSegment = useCallStore((state) => state.appendTranscriptSegment);
  const updateTranscriptSpeaker = useCallStore((state) => state.updateTranscriptSpeaker);
  const setInterimTranscript = useCallStore((state) => state.setInterimTranscript);
  const setStatus = useCallStore((state) => state.setStatus);
  const setFocusMode = useCallStore((state) => state.setFocusMode);
  const setDuration = useCallStore((state) => state.setDuration);
  const setError = useCallStore((state) => state.setError);
  const setQuickOutcome = useCallStore((state) => state.setQuickOutcome);
  const finishSession = useCallStore((state) => state.finishSession);
  const refreshAnalysisFromEndpoint = useCallStore((state) => state.refreshAnalysisFromEndpoint);

  const recorderRef = useRef<AudioRecorderController | null>(null);
  const transcriberRef = useRef<LiveTranscriberController | null>(null);
  const initializedRef = useRef(false);
  const finishingRef = useRef(false);
  const [shortcutMessage, setShortcutMessage] = useState("");
  const [transcriptionMode, setTranscriptionMode] = useState<"api" | "browser" | "manual">("manual");

  const latestSuggestion = session?.suggestions.at(-1);
  const hasEndpoint = Boolean(process.env.NEXT_PUBLIC_TRANSCRIPTION_ENDPOINT);
  const hasAnalysisEndpoint = Boolean(process.env.NEXT_PUBLIC_ANALYSIS_ENDPOINT);
  const latestTranscriptId = session?.transcript.at(-1)?.id || "";

  const markOutcome = useCallback(
    (outcome: CallOutcome) => {
      setQuickOutcome(outcome);
      setShortcutMessage(`Marcado: ${outcome}`);
      window.setTimeout(() => setShortcutMessage(""), 1600);
    },
    [setQuickOutcome]
  );

  useEffect(() => {
    if (!session || initializedRef.current) return;
    initializedRef.current = true;

    async function boot() {
      if (!session) return;

      try {
        if (session.mode === "practice") {
          setTranscriptionMode("manual");
          setStatus("listening");
          return;
        }

        if (session.mode === "recorded") {
          const recorder = await startRecording({
            timesliceMs: 12_000,
            onChunk: async (chunk) => {
              if (!process.env.NEXT_PUBLIC_TRANSCRIPTION_ENDPOINT) return;
              try {
                const result = await transcribeAudioChunk(chunk, {
                  sessionId: session.id,
                  language: "es",
                });
                if (result.text.trim()) {
                  appendTranscriptSegment({
                    id: crypto.randomUUID(),
                    timestamp: Date.now(),
                    speaker: result.speaker,
                    text: result.text.trim(),
                    confidence: result.confidence,
                    source: result.source,
                  });
                }
              } catch (error) {
                setError(error instanceof Error ? error.message : "Error de transcripcion.");
              }
            },
          });
          recorderRef.current = recorder;
        }

        if (hasEndpoint) {
          setTranscriptionMode("api");
        } else {
          const transcriber = createLiveTranscriber({
            language: "es-ES",
            onFinalSegment: appendTranscriptSegment,
            onInterimText: setInterimTranscript,
            onError: (message) => {
              setTranscriptionMode("manual");
              setError(message);
            },
          });
          transcriberRef.current = transcriber;
          setTranscriptionMode(transcriber.mode === "browser-speech" ? "browser" : "manual");
          transcriber.start();
        }

        setStatus(session.mode === "recorded" ? "recording" : "listening");
      } catch (error) {
        setError(error instanceof Error ? error.message : "No se pudo iniciar la llamada.");
        setStatus("listening");
      }
    }

    void boot();
  }, [
    appendTranscriptSegment,
    hasEndpoint,
    session,
    setError,
    setInterimTranscript,
    setStatus,
  ]);

  useEffect(() => {
    if (!session || status === "ending") return;
    const interval = window.setInterval(() => {
      const seconds = Math.max(
        0,
        Math.round((Date.now() - new Date(session.startedAt).getTime()) / 1000)
      );
      setDuration(seconds);
    }, 1000);

    return () => window.clearInterval(interval);
  }, [session, setDuration, status]);

  useEffect(() => {
    if (!hasAnalysisEndpoint || !session?.transcript.length) return;

    const timer = window.setTimeout(() => {
      refreshAnalysisFromEndpoint().catch(() => {
        setError("Analisis remoto no disponible. Usando reglas locales.");
      });
    }, 650);

    return () => window.clearTimeout(timer);
  }, [
    hasAnalysisEndpoint,
    latestTranscriptId,
    refreshAnalysisFromEndpoint,
    session?.id,
    session?.transcript.length,
    setError,
  ]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable) return;
      if (!event.altKey) return;

      const key = event.key.toLowerCase();
      if (key === "r") markOutcome("Reunion conseguida");
      if (key === "i") markOutcome("Enviar informacion");
      if (key === "l") markOutcome("Seguimiento pendiente");
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [markOutcome]);

  const statusLabel = useMemo(() => {
    if (status === "paused") return "pausado";
    if (status === "ending") return "cerrando";
    if (session?.mode === "recorded" && status === "recording") return "grabando";
    return "escuchando";
  }, [session?.mode, status]);

  if (!session) return null;
  const activeSession = session;

  function addManualSegment(text: string, speaker: SpeakerType) {
    const clean = text.trim();
    if (!clean) return;
    appendTranscriptSegment({
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      speaker,
      text: clean,
      confidence: 1,
      source: "manual",
    });
  }

  function togglePause() {
    if (status === "paused") {
      resumeRecording(recorderRef.current);
      transcriberRef.current?.resume();
      setStatus(activeSession.mode === "recorded" ? "recording" : "listening");
      return;
    }

    pauseRecording(recorderRef.current);
    transcriberRef.current?.pause();
    setStatus("paused");
  }

  async function finishCall() {
    if (finishingRef.current) return;
    finishingRef.current = true;
    setStatus("ending");
    transcriberRef.current?.stop();

    let audioBlobUrl: string | undefined;
    if (activeSession.mode === "recorded") {
      const recorded = await stopRecording(recorderRef.current);
      audioBlobUrl = recorded?.url;
    }

    finishSession({ audioBlobUrl, endedAt: new Date().toISOString() });
  }

  const header = (
    <header className="sticky top-0 border-b border-zinc-200 bg-[#fbfbfa]/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="border-[#0f2d5c]/15 bg-white text-[#0f2d5c]">
                Aurea Coach
              </Badge>
              {session.outcome && (
                <Badge className="border-emerald-200 bg-emerald-50 text-emerald-800" variant="outline">
                  {session.outcome}
                </Badge>
              )}
              <Badge className="border-zinc-200 bg-white text-zinc-700" variant="outline">
                {transcriptionMode === "api"
                  ? "Transcripcion API"
                  : transcriptionMode === "browser"
                    ? "SpeechRecognition"
                    : "Manual / simulacion"}
              </Badge>
              <Badge className="border-zinc-200 bg-white text-zinc-700" variant="outline">
                {hasAnalysisEndpoint ? "Analisis API" : "Analisis local"}
              </Badge>
            </div>
            <h1 className="truncate text-2xl font-semibold tracking-tight text-zinc-950">
              {session.clinicName}
              {session.city ? <span className="text-zinc-400"> · {session.city}</span> : null}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex h-10 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-700">
              <Clock className="size-4 text-zinc-500" />
              <span className="font-mono">{formatDuration(session.duration)}</span>
            </div>
            <div className="flex h-10 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-700">
              <Radio className="size-4 text-[#0f2d5c]" />
              <span>{statusLabel}</span>
            </div>
            <Button className="h-10" onClick={togglePause} type="button" variant="outline">
              {status === "paused" ? <Play className="size-4" /> : <Pause className="size-4" />}
              {status === "paused" ? "Reanudar" : "Pausar"}
            </Button>
            <Button
              className="h-10"
              onClick={() => setFocusMode(!focusMode)}
              type="button"
              variant={focusMode ? "default" : "outline"}
            >
              <Focus className="size-4" />
              Modo foco
            </Button>
            <Button
              className="h-10 bg-zinc-950 text-white hover:bg-zinc-800"
              disabled={status === "ending"}
              onClick={finishCall}
              type="button"
            >
              <PhoneOff className="size-4" />
              Terminar llamada
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-2 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="px-2 text-xs font-medium uppercase tracking-[0.12em] text-zinc-500">
            Resultado rapido
          </div>
          <div className="flex flex-wrap gap-2">
            <OutcomeButton
              active={session.outcome === "Reunion conseguida"}
              label="Reunion"
              onClick={() => markOutcome("Reunion conseguida")}
              shortcut="Alt+R"
              type="success"
            />
            <OutcomeButton
              active={session.outcome === "Enviar informacion"}
              icon={<Send className="size-3.5" />}
              label="Enviar info"
              onClick={() => markOutcome("Enviar informacion")}
              shortcut="Alt+I"
            />
            <OutcomeButton
              active={session.outcome === "Seguimiento pendiente"}
              icon={<CalendarClock className="size-3.5" />}
              label="Llamar luego"
              onClick={() => markOutcome("Seguimiento pendiente")}
              shortcut="Alt+L"
            />
            <OutcomeButton
              active={session.outcome === "Contactar con responsable"}
              icon={<SearchCheck className="size-3.5" />}
              label="Responsable"
              onClick={() => markOutcome("Contactar con responsable")}
            />
            <OutcomeButton
              active={session.outcome === "No interesado"}
              icon={<XCircle className="size-3.5" />}
              label="No interesado"
              onClick={() => markOutcome("No interesado")}
            />
            <OutcomeButton
              active={session.outcome === "Sin oportunidad clara"}
              icon={<CircleSlash className="size-3.5" />}
              label="Sin oportunidad"
              onClick={() => markOutcome("Sin oportunidad clara")}
            />
          </div>
        </div>

        {(lastError || shortcutMessage) && (
          <div className="grid gap-2">
            {shortcutMessage && (
              <Alert className="border-emerald-200 bg-emerald-50 text-emerald-900">
                <CheckCircle2 className="size-4" />
                <AlertDescription>{shortcutMessage}</AlertDescription>
              </Alert>
            )}
            {lastError && (
              <Alert className="border-amber-200 bg-amber-50 text-amber-900">
                <Info className="size-4" />
                <AlertDescription>{lastError}</AlertDescription>
              </Alert>
            )}
          </div>
        )}
      </div>
    </header>
  );

  if (focusMode) {
    return (
      <div className="min-h-[100dvh] bg-[#fbfbfa]">
        {header}
        <section className="mx-auto grid max-w-5xl gap-5 px-4 py-6 sm:px-6 lg:px-8">
          <SuggestionPanel
            alerts={session.analysis.alerts}
            focusMode
            suggestion={latestSuggestion}
          />
          <div className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
            <AureaCoachCard analysis={session.analysis} status={status} />
            <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2 text-sm font-medium text-zinc-900">
                <FileText className="size-4 text-[#0f2d5c]" />
                Entrada manual rapida
              </div>
              <TranscriptPanel
                compact
                interimTranscript={interimTranscript}
                onAddManualSegment={addManualSegment}
                onUpdateSpeaker={updateTranscriptSpeaker}
                segments={session.transcript.slice(-4)}
              />
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#fbfbfa]">
      {header}
      <section className="mx-auto grid max-w-[1500px] gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[1.12fr_0.85fr_1fr] lg:px-8">
        <TranscriptPanel
          interimTranscript={interimTranscript}
          onAddManualSegment={addManualSegment}
          onUpdateSpeaker={updateTranscriptSpeaker}
          segments={session.transcript}
        />

        <div className="grid content-start gap-5">
          <AureaCoachCard analysis={session.analysis} status={status} />
          <LiveInsightsPanel analysis={session.analysis} />
          <div className="rounded-lg border border-zinc-200 bg-white p-4 text-xs leading-5 text-zinc-500 shadow-sm">
            <div className="mb-2 flex items-center gap-2 font-medium text-zinc-800">
              <Mic className="size-4 text-[#0f2d5c]" />
              Nota de uso real
            </div>
            Pon la llamada del movil en altavoz y deja el ordenador cerca. Si el navegador no transcribe, usa la entrada manual o conecta un endpoint.
            <Separator className="my-3" />
            <span className="font-medium text-zinc-800">Atajos:</span> Alt + R reunion, Alt + I informacion, Alt + L seguimiento.
          </div>
        </div>

        <SuggestionPanel alerts={session.analysis.alerts} suggestion={latestSuggestion} />
      </section>
    </div>
  );
}

function OutcomeButton({
  active,
  icon,
  label,
  onClick,
  shortcut,
  type,
}: {
  active: boolean;
  icon?: ReactNode;
  label: string;
  onClick: () => void;
  shortcut?: string;
  type?: "success";
}) {
  return (
    <Button
      className={
        active
          ? type === "success"
            ? "h-9 border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
            : "h-9 border-[#0f2d5c]/20 bg-[#f5f8fc] text-[#0f2d5c] hover:bg-[#ecf2fb]"
          : "h-9 bg-white"
      }
      onClick={onClick}
      type="button"
      variant="outline"
    >
      {icon || <CheckCircle2 className="size-3.5" />}
      {label}
      {shortcut && <span className="ml-1 font-mono text-[10px] text-zinc-500">{shortcut}</span>}
    </Button>
  );
}
