"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  analyzeTranscript,
  analyzeTranscriptWithEndpoint,
  createInitialAnalysis,
  generateLiveSuggestion,
} from "@/lib/callAnalyzer";
import { generateFinalReport } from "@/lib/reportGenerator";
import type {
  CallOutcome,
  CallPhase,
  CallReport,
  CallSession,
  CallSetupData,
  CallStatus,
  CoachAnalysis,
  SpeakerType,
  TranscriptSegment,
  LiveSuggestion,
} from "@/types/call";

interface CallStore {
  phase: CallPhase;
  status: CallStatus;
  session: CallSession | null;
  focusMode: boolean;
  interimTranscript: string;
  lastError: string;
  startSession: (setup: CallSetupData) => void;
  appendTranscriptSegment: (segment: TranscriptSegment) => void;
  refreshAnalysisFromEndpoint: () => Promise<void>;
  applyCoachResult: (analysis: CoachAnalysis, suggestion: LiveSuggestion) => void;
  updateTranscriptSpeaker: (segmentId: string, speaker: SpeakerType) => void;
  setStatus: (status: CallStatus) => void;
  setFocusMode: (focusMode: boolean) => void;
  setInterimTranscript: (text: string) => void;
  setDuration: (duration: number) => void;
  setQuickOutcome: (outcome: CallOutcome) => void;
  setError: (message: string) => void;
  finishSession: (payload?: { audioBlobUrl?: string; endedAt?: string }) => CallReport | undefined;
  reset: () => void;
}

const emptySetupAnalysis = createInitialAnalysis();

export const useCallStore = create<CallStore>()(
  persist(
    (set, get) => ({
      phase: "setup",
      status: "idle",
      session: null,
      focusMode: false,
      interimTranscript: "",
      lastError: "",
      startSession: (setup) => {
        const { analysis, suggestion } = createInitialAnalysis(setup);
        const now = new Date().toISOString();

        set({
          phase: "live",
          status: setup.mode === "recorded" ? "recording" : "listening",
          interimTranscript: "",
          lastError: "",
          session: {
            id: crypto.randomUUID(),
            clinicName: setup.clinicName,
            city: setup.city,
            contactType: setup.contactType,
            contactName: setup.contactName,
            phone: setup.phone,
            source: setup.source,
            openingQuestion: setup.openingQuestion,
            objective: setup.objective,
            notes: setup.notes,
            consentConfirmed: setup.consentConfirmed,
            mode: setup.mode,
            startedAt: now,
            duration: 0,
            transcript: [],
            suggestions: [suggestion],
            analysis,
          },
        });
      },
      appendTranscriptSegment: (segment) => {
        const session = get().session;
        if (!session) return;

        const transcript = [...session.transcript, segment];
        const analysis = analyzeTranscript(transcript, session);
        const suggestion = generateLiveSuggestion(transcript, analysis, session);

        set({
          interimTranscript: "",
          session: {
            ...session,
            transcript,
            analysis,
            suggestions: [...session.suggestions.slice(-8), suggestion],
          },
        });
      },
      refreshAnalysisFromEndpoint: async () => {
        const session = get().session;
        if (!session || !process.env.NEXT_PUBLIC_ANALYSIS_ENDPOINT) return;

        const transcriptVersion = session.transcript.at(-1)?.id || "empty";
        const result = await analyzeTranscriptWithEndpoint(session.transcript, session);
        const currentSession = get().session;
        const currentVersion = currentSession?.transcript.at(-1)?.id || "empty";

        if (!currentSession || currentSession.id !== session.id || currentVersion !== transcriptVersion) {
          return;
        }

        set({
          session: {
            ...currentSession,
            analysis: result.analysis,
            suggestions: [...currentSession.suggestions.slice(-8), result.suggestion],
          },
        });
      },
      applyCoachResult: (analysis, suggestion) => {
        const session = get().session;
        if (!session) return;

        set({
          session: {
            ...session,
            analysis,
            suggestions: [...session.suggestions.slice(-8), suggestion],
          },
        });
      },
      updateTranscriptSpeaker: (segmentId, speaker) => {
        const session = get().session;
        if (!session) return;

        const transcript = session.transcript.map((segment) =>
          segment.id === segmentId ? { ...segment, speaker } : segment
        );
        const analysis: CoachAnalysis = analyzeTranscript(transcript, session);
        const suggestion = generateLiveSuggestion(transcript, analysis, session);

        set({
          session: {
            ...session,
            transcript,
            analysis,
            suggestions: [...session.suggestions.slice(-8), suggestion],
          },
        });
      },
      setStatus: (status) => {
        set((state) => ({
          status,
          session: state.session
            ? {
                ...state.session,
                analysis:
                  status === "paused"
                    ? { ...state.session.analysis, state: "paused" }
                    : analyzeTranscript(state.session.transcript, state.session),
              }
            : state.session,
        }));
      },
      setFocusMode: (focusMode) => set({ focusMode }),
      setInterimTranscript: (text) => set({ interimTranscript: text }),
      setDuration: (duration) => {
        const session = get().session;
        if (!session) return;
        set({ session: { ...session, duration } });
      },
      setQuickOutcome: (outcome) => {
        const session = get().session;
        if (!session) return;
        set({ session: { ...session, outcome } });
      },
      setError: (message) => set({ lastError: message }),
      finishSession: (payload) => {
        const session = get().session;
        if (!session) return undefined;

        const endedAt = payload?.endedAt || new Date().toISOString();
        const duration =
          session.duration ||
          Math.max(0, Math.round((new Date(endedAt).getTime() - new Date(session.startedAt).getTime()) / 1000));
        const finalizedSession: CallSession = {
          ...session,
          endedAt,
          duration,
          audioBlobUrl: payload?.audioBlobUrl || session.audioBlobUrl,
        };
        const report = generateFinalReport(finalizedSession, {
          audioBlobUrl: payload?.audioBlobUrl,
          endedAt,
        });

        set({
          phase: "report",
          status: "idle",
          focusMode: false,
          interimTranscript: "",
          session: {
            ...finalizedSession,
            report,
          },
        });

        return report;
      },
      reset: () =>
        set({
          phase: "setup",
          status: "idle",
          session: null,
          focusMode: false,
          interimTranscript: "",
          lastError: "",
        }),
    }),
    {
      name: "aurea-coach-session",
      partialize: (state) => ({
        phase: state.phase,
        session: state.session,
        focusMode: state.focusMode,
      }),
      version: 1,
    }
  )
);

export function getFallbackAnalysis() {
  return emptySetupAnalysis.analysis;
}
