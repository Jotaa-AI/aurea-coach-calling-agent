import { detectSpeakerFromText } from "@/lib/callAnalyzer";
import type { SpeakerType, TranscriptSegment } from "@/types/call";

type BrowserSpeechRecognitionResult = {
  isFinal: boolean;
  0: {
    transcript: string;
    confidence?: number;
  };
};

type BrowserSpeechRecognitionEvent = Event & {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
};

type BrowserSpeechRecognitionErrorEvent = Event & {
  error?: string;
  message?: string;
};

type BrowserSpeechRecognition = EventTarget & {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

declare global {
  interface Window {
    SpeechRecognition?: BrowserSpeechRecognitionConstructor;
    webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
  }
}

export interface TranscriptionResult {
  text: string;
  speaker: SpeakerType;
  confidence: number;
  source: "api" | "mock" | "speech";
}

export interface LiveTranscriberController {
  mode: "browser-speech" | "unavailable";
  start: () => void;
  stop: () => void;
  pause: () => void;
  resume: () => void;
}

export async function transcribeAudioChunk(
  audioChunk: Blob,
  context?: { sessionId?: string; language?: string }
): Promise<TranscriptionResult> {
  const endpoint = process.env.NEXT_PUBLIC_TRANSCRIPTION_ENDPOINT;

  if (!endpoint) {
    return {
      text: "",
      speaker: "unknown",
      confidence: 0,
      source: "mock",
    };
  }

  const formData = new FormData();
  formData.append("audio", audioChunk, `chunk-${Date.now()}.webm`);
  if (context?.sessionId) formData.append("sessionId", context.sessionId);
  formData.append("language", context?.language || "es");

  const response = await fetch(endpoint, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Transcription endpoint failed: ${response.status}`);
  }

  const payload = (await response.json()) as Partial<TranscriptionResult>;

  return {
    text: payload.text || "",
    speaker: payload.speaker || "unknown",
    confidence: payload.confidence ?? 0.7,
    source: "api",
  };
}

export function createLiveTranscriber(options: {
  onFinalSegment: (segment: TranscriptSegment) => void;
  onInterimText?: (text: string) => void;
  onError?: (message: string) => void;
  language?: string;
}): LiveTranscriberController {
  if (typeof window === "undefined") {
    return createUnavailableTranscriber(options.onError);
  }

  const SpeechRecognitionConstructor =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognitionConstructor) {
    return createUnavailableTranscriber(options.onError);
  }

  const recognition = new SpeechRecognitionConstructor();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = options.language || "es-ES";

  let active = false;
  let paused = false;

  recognition.onresult = (event) => {
    let interim = "";

    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const result = event.results[index];
      const text = result[0]?.transcript?.trim();
      if (!text) continue;

      if (result.isFinal) {
        const speaker = detectSpeakerFromText(text);
        options.onFinalSegment({
          id: crypto.randomUUID(),
          timestamp: Date.now(),
          speaker,
          text,
          confidence: result[0]?.confidence ?? 0.62,
          source: "speech",
        });
      } else {
        interim += `${text} `;
      }
    }

    options.onInterimText?.(interim.trim());
  };

  recognition.onerror = (event) => {
    options.onError?.(event.message || event.error || "No se pudo transcribir desde el navegador.");
  };

  recognition.onend = () => {
    if (active && !paused) {
      try {
        recognition.start();
      } catch {
        options.onError?.("La transcripcion del navegador se ha detenido.");
      }
    }
  };

  return {
    mode: "browser-speech",
    start: () => {
      active = true;
      paused = false;
      try {
        recognition.start();
      } catch {
        options.onError?.("La transcripcion ya estaba activa.");
      }
    },
    stop: () => {
      active = false;
      paused = false;
      recognition.stop();
    },
    pause: () => {
      paused = true;
      recognition.stop();
    },
    resume: () => {
      active = true;
      paused = false;
      try {
        recognition.start();
      } catch {
        options.onError?.("No se pudo reanudar la transcripcion.");
      }
    },
  };
}

function createUnavailableTranscriber(
  onError?: (message: string) => void
): LiveTranscriberController {
  return {
    mode: "unavailable",
    start: () => {
      onError?.(
        "Este navegador no expone SpeechRecognition. Usa el modo simulacion/manual o conecta NEXT_PUBLIC_TRANSCRIPTION_ENDPOINT."
      );
    },
    stop: () => undefined,
    pause: () => undefined,
    resume: () => undefined,
  };
}
