import type { CallOutcome, CallReport, CallSession, TranscriptSegment } from "@/types/call";
import { analyzeTranscript } from "@/lib/callAnalyzer";
import { SPEAKER_LABELS } from "@/types/call";

export function generateFinalReport(
  session: CallSession,
  options?: { outcome?: CallOutcome; endedAt?: string; audioBlobUrl?: string }
): CallReport {
  const analysis = analyzeTranscript(session.transcript, session);
  const fullTranscript = formatTranscript(session.transcript);
  const outcome = options?.outcome || session.outcome || inferOutcome(session);
  const pains = analysis.detectedPains;
  const objections = analysis.detectedObjections;

  const summary = buildSummary(session, outcome, pains.length, objections.length);

  return {
    clinicName: session.clinicName,
    dateTime: options?.endedAt || session.endedAt || new Date().toISOString(),
    duration: session.duration,
    summary,
    outcome,
    interestLevel: analysis.interestLevel,
    detectedPains: pains,
    detectedObjections: objections,
    questionsThatWorked: extractQuestionsThatWorked(session.transcript),
    bestMoments: buildBestMoments(session.transcript, pains),
    improvementMoments: buildImprovementMoments(session),
    nextAction: buildNextAction(outcome, session),
    whatsappFollowUp: buildWhatsAppFollowUp(outcome, session),
    emailFollowUp: buildEmailFollowUp(outcome, session),
    fullTranscript,
    audioBlobUrl: options?.audioBlobUrl || session.audioBlobUrl,
  };
}

export function downloadMarkdownReport(report: CallReport) {
  downloadTextFile(
    `aurea-coach-${slugify(report.clinicName)}.md`,
    renderMarkdownReport(report),
    "text/markdown;charset=utf-8"
  );
}

export function downloadJsonReport(report: CallReport) {
  downloadTextFile(
    `aurea-coach-${slugify(report.clinicName)}.json`,
    JSON.stringify(report, null, 2),
    "application/json;charset=utf-8"
  );
}

export function renderMarkdownReport(report: CallReport) {
  return `# Aurea Coach - Reporte de llamada

## Datos
- Clinica: ${report.clinicName}
- Fecha y hora: ${new Date(report.dateTime).toLocaleString("es-ES")}
- Duracion: ${formatDuration(report.duration)}
- Resultado: ${report.outcome}
- Nivel de interes: ${report.interestLevel}

## Resumen
${report.summary}

## Dolores detectados
${report.detectedPains.map((pain) => `- ${pain.label}: ${pain.evidence}`).join("\n") || "- Sin dolor claro detectado."}

## Objeciones detectadas
${report.detectedObjections.map((objection) => `- ${objection.label}: ${objection.evidence}`).join("\n") || "- Sin objeciones detectadas."}

## Preguntas que funcionaron
${report.questionsThatWorked.map((question) => `- ${question}`).join("\n") || "- No hay suficientes preguntas registradas."}

## Momentos positivos
${report.bestMoments.map((moment) => `- ${moment}`).join("\n") || "- Sin momentos claros."}

## Momentos de mejora
${report.improvementMoments.map((moment) => `- ${moment}`).join("\n") || "- Sin mejoras claras."}

## Proxima accion
${report.nextAction}

## WhatsApp posterior sugerido
${report.whatsappFollowUp}

## Email posterior sugerido
${report.emailFollowUp}

## Transcripcion completa
${report.fullTranscript || "Sin transcripcion."}
`;
}

export function formatDuration(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function formatTranscript(transcript: TranscriptSegment[]) {
  return transcript
    .map((segment) => {
      const time = new Date(segment.timestamp).toLocaleTimeString("es-ES", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      return `- ${time} - ${SPEAKER_LABELS[segment.speaker]}: ${segment.text}`;
    })
    .join("\n");
}

function inferOutcome(session: CallSession): CallOutcome {
  const text = session.transcript.map((segment) => segment.text).join(" ").toLowerCase();
  if (session.outcome) return session.outcome;
  if (text.includes("reunion") || text.includes("15 minutos")) return "Reunion conseguida";
  if (text.includes("informacion") || text.includes("correo")) return "Enviar informacion";
  if (text.includes("responsable") || text.includes("direccion")) return "Contactar con responsable";
  if (text.includes("no me interesa")) return "No interesado";
  return "Seguimiento pendiente";
}

function buildSummary(session: CallSession, outcome: CallOutcome, painCount: number, objectionCount: number) {
  const clinic = session.clinicName || "la clinica";
  if (painCount > 0) {
    return `${clinic} mostro senales relacionadas con gestion de consultas, seguimiento o asistencia. El resultado provisional fue: ${outcome}. Se detectaron ${painCount} dolor(es) y ${objectionCount} objecion(es).`;
  }
  return `${clinic} no dejo un dolor suficientemente claro durante la llamada. El foco del seguimiento debe ser validar si existe perdida de oportunidades antes de explicar la solucion. Resultado: ${outcome}.`;
}

function extractQuestionsThatWorked(transcript: TranscriptSegment[]) {
  return transcript
    .filter((segment) => segment.speaker === "commercial" && segment.text.includes("?"))
    .map((segment) => segment.text)
    .slice(-4);
}

function buildBestMoments(transcript: TranscriptSegment[], pains: CallReport["detectedPains"]) {
  const moments = pains.slice(0, 3).map((pain) => `Se detecto "${pain.label}" cuando la clinica dijo: "${pain.evidence}"`);
  const interest = transcript.find((segment) =>
    /podria|interesa|suena bien|cuanto|como funciona|responsable/i.test(segment.text)
  );
  if (interest) moments.push(`Hubo una senal de interes: "${interest.text}"`);
  return moments;
}

function buildImprovementMoments(session: CallSession) {
  const moments: string[] = [];
  const commercialSegments = session.transcript.filter((segment) => segment.speaker === "commercial");
  const longExplanation = commercialSegments.find((segment) => segment.text.split(/\s+/).length > 42);
  const technical = commercialSegments.find((segment) => /leads|funnel|crm|automatizacion|ia|roas/i.test(segment.text));

  if (longExplanation) {
    moments.push("El comercial pudo acortar la explicacion y volver antes a una pregunta.");
  }
  if (technical) {
    moments.push("Aparecieron terminos tecnicos. Conviene hablar de consultas, pacientes, citas, WhatsApp y seguimiento.");
  }
  if (!session.transcript.some((segment) => /reunion|15 minutos|revisamos/i.test(segment.text))) {
    moments.push("No se detecta una peticion clara de reunion de 15 minutos.");
  }

  return moments;
}

function buildNextAction(outcome: CallOutcome, session: CallSession) {
  if (outcome === "Reunion conseguida") return "Confirmar dia y hora, enviar invitacion y preparar diagnostico de WhatsApp, agenda y seguimiento.";
  if (outcome === "Enviar informacion") return "Enviar un mensaje breve y pedir permiso para una reunion de 15 minutos despues de contextualizar el problema.";
  if (outcome === "Contactar con responsable") return "Identificar a la persona responsable y llamar con una apertura enfocada en consultas, asistencia y seguimiento.";
  if (outcome === "No interesado") return "No insistir sin nuevo motivo. Guardar aprendizaje y revisar si hubo dolor real.";
  return `Hacer seguimiento a ${session.clinicName} con una pregunta concreta sobre WhatsApp, agenda o primera visita.`;
}

function buildWhatsAppFollowUp(outcome: CallOutcome, session: CallSession) {
  if (outcome === "Reunion conseguida") {
    return `Gracias por el tiempo. Te confirmo la reunion corta para revisar como estais gestionando consultas, citas y seguimiento en ${session.clinicName}. Si vemos que no hay margen claro, lo dejamos ahi.`;
  }
  return `Gracias por atenderme. Para no mandarte algo generico: lo que revisamos en Aurea Systems es si se pierden oportunidades entre WhatsApp, agenda y primera visita. Te encajaria verlo 15 minutos esta semana?`;
}

function buildEmailFollowUp(outcome: CallOutcome, session: CallSession) {
  const subject = outcome === "Reunion conseguida" ? "Confirmacion reunion Aurea Systems" : "Revision corta de consultas y seguimiento";
  return `Asunto: ${subject}\n\nHola${session.contactName ? ` ${session.contactName}` : ""},\n\nGracias por atenderme. La idea no es venderos nada por telefono, sino revisar en 15 minutos si hay margen para mejorar el paso desde consulta hasta cita, asistencia y seguimiento posterior.\n\nSi no encaja, lo dejamos ahi.\n\nJoel`;
}

function downloadTextFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function slugify(value: string) {
  return (value || "llamada")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
