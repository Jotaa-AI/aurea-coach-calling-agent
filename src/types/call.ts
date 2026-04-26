export const CONTACT_TYPES = [
  "Recepcion",
  "Duena / responsable",
  "Directora del centro",
  "Medico estetico",
  "No se quien respondera",
] as const;

export const CALL_OUTCOMES = [
  "Reunion conseguida",
  "Enviar informacion",
  "Seguimiento pendiente",
  "No interesado",
  "Contactar con responsable",
  "Sin oportunidad clara",
] as const;

export type ContactType = (typeof CONTACT_TYPES)[number];
export type CallOutcome = (typeof CALL_OUTCOMES)[number];
export type CallMode = "recorded" | "practice";
export type CallPhase = "setup" | "live" | "report";
export type CallStatus = "idle" | "listening" | "recording" | "paused" | "ending";
export type CallStage = "apertura" | "diagnostico" | "dolor" | "cierre" | "seguimiento";

export type SpeakerType = "commercial" | "clinic" | "unknown";
export type CoachState =
  | "listening"
  | "pain_detected"
  | "objection_detected"
  | "dig_deeper"
  | "ask_meeting"
  | "closing_suggested"
  | "aggressive_risk"
  | "do_not_sell_yet"
  | "paused";

export type SignalLevel = "bajo" | "medio" | "alto";
export type SuggestionPriority = "bajo" | "medio" | "alto";
export type SuggestionType =
  | "dolor"
  | "objecion"
  | "cierre"
  | "filtro"
  | "permiso"
  | "seguimiento";

export interface CallSetupData {
  clinicName: string;
  city: string;
  contactType: ContactType;
  contactName: string;
  phone: string;
  source: string;
  openingQuestion: string;
  objective: string;
  notes: string;
  consentConfirmed: boolean;
  mode: CallMode;
}

export interface TranscriptSegment {
  id: string;
  timestamp: number;
  speaker: SpeakerType;
  text: string;
  confidence: number;
  source?: "speech" | "manual" | "mock" | "api";
}

export interface DetectedPain {
  id: string;
  label: string;
  evidence: string;
  intensity: SignalLevel;
}

export interface DetectedObjection {
  id: string;
  label: string;
  evidence: string;
  response: string;
  intensity: SignalLevel;
}

export interface LiveSuggestion {
  id: string;
  timestamp: number;
  title: string;
  exactQuestion: string;
  reasoning: string;
  priority: SuggestionPriority;
  type: SuggestionType;
}

export interface CoachAnalysis {
  state: CoachState;
  callStage: CallStage;
  interestLevel: SignalLevel;
  urgencyLevel: SignalLevel;
  primaryPain: string;
  primaryObjection: string;
  nextRecommendedAction: string;
  riskLevel: SignalLevel;
  closingSignal: boolean;
  qualityScore: number;
  talkRatio: number;
  questionCount: number;
  detectedPains: DetectedPain[];
  detectedObjections: DetectedObjection[];
  playbookChecks: PlaybookCheck[];
  dealRisks: string[];
  alerts: string[];
}

export interface PlaybookCheck {
  id: string;
  label: string;
  done: boolean;
  hint: string;
}

export interface CallSession {
  id: string;
  clinicName: string;
  city: string;
  contactType: ContactType;
  contactName: string;
  phone: string;
  source: string;
  openingQuestion: string;
  objective: string;
  notes: string;
  consentConfirmed: boolean;
  mode: CallMode;
  startedAt: string;
  endedAt?: string;
  duration: number;
  transcript: TranscriptSegment[];
  suggestions: LiveSuggestion[];
  analysis: CoachAnalysis;
  report?: CallReport;
  audioBlobUrl?: string;
  outcome?: CallOutcome;
}

export interface CallReport {
  clinicName: string;
  dateTime: string;
  duration: number;
  summary: string;
  outcome: CallOutcome;
  interestLevel: SignalLevel;
  detectedPains: DetectedPain[];
  detectedObjections: DetectedObjection[];
  questionsThatWorked: string[];
  bestMoments: string[];
  improvementMoments: string[];
  nextAction: string;
  whatsappFollowUp: string;
  emailFollowUp: string;
  fullTranscript: string;
  audioBlobUrl?: string;
}

export const SPEAKER_LABELS: Record<SpeakerType, string> = {
  commercial: "Joel / Comercial",
  clinic: "Clinica / Interlocutor",
  unknown: "Speaker desconocido",
};

export const COACH_STATE_LABELS: Record<CoachState, string> = {
  listening: "Escuchando",
  pain_detected: "Detectando dolor",
  objection_detected: "Objecion detectada",
  dig_deeper: "Buen momento para profundizar",
  ask_meeting: "Buen momento para pedir reunion",
  closing_suggested: "Cierre sugerido",
  aggressive_risk: "Riesgo de sonar agresivo",
  do_not_sell_yet: "No vendas todavia",
  paused: "Pausado",
};

export const DEFAULT_CALL_OBJECTIVE =
  "Conseguir reunion de descubrimiento de 15 minutos";

export const DEFAULT_OPENING_QUESTION =
  "Te llamaba porque trabajamos con clinicas esteticas revisando que ocurre desde que alguien pregunta por un tratamiento hasta que acaba viniendo a la clinica. Ahora mismo, como gestionais esas consultas?";
