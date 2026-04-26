export interface RecordedAudio {
  blob: Blob;
  url: string;
  mimeType: string;
}

export interface AudioRecorderController {
  recorder: MediaRecorder;
  stream: MediaStream;
  pause: () => void;
  resume: () => void;
  stop: () => Promise<RecordedAudio>;
  getChunks: () => Blob[];
}

let activeController: AudioRecorderController | null = null;

export async function startRecording(options?: {
  onChunk?: (chunk: Blob) => void | Promise<void>;
  timesliceMs?: number;
}): Promise<AudioRecorderController> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    throw new Error("El navegador no permite acceder al microfono.");
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });

  const mimeType = pickMimeType();
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
  const chunks: Blob[] = [];

  recorder.ondataavailable = async (event) => {
    if (!event.data || event.data.size === 0) return;
    chunks.push(event.data);
    await options?.onChunk?.(event.data);
  };

  const stopPromise = () =>
    new Promise<RecordedAudio>((resolve) => {
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        resolve({
          blob,
          url: URL.createObjectURL(blob),
          mimeType: recorder.mimeType || "audio/webm",
        });
      };
      if (recorder.state !== "inactive") recorder.stop();
    });

  const controller: AudioRecorderController = {
    recorder,
    stream,
    pause: () => {
      if (recorder.state === "recording") recorder.pause();
    },
    resume: () => {
      if (recorder.state === "paused") recorder.resume();
    },
    stop: stopPromise,
    getChunks: () => chunks,
  };

  recorder.start(options?.timesliceMs ?? 12_000);
  activeController = controller;
  return controller;
}

export async function stopRecording(controller = activeController) {
  if (!controller) return undefined;
  const recorded = await controller.stop();
  activeController = null;
  return recorded;
}

export function pauseRecording(controller = activeController) {
  controller?.pause();
}

export function resumeRecording(controller = activeController) {
  controller?.resume();
}

function pickMimeType() {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
  return candidates.find((candidate) => MediaRecorder.isTypeSupported(candidate)) || "";
}
