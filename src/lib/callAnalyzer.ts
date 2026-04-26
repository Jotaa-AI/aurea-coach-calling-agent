import type {
  CallStage,
  CallSetupData,
  CoachAnalysis,
  CoachState,
  DetectedObjection,
  DetectedPain,
  LiveSuggestion,
  SignalLevel,
  SuggestionType,
  TranscriptSegment,
} from "@/types/call";

const painRules: Array<{
  id: string;
  label: string;
  terms: string[];
  intensity: SignalLevel;
}> = [
  {
    id: "whatsapp-volume",
    label: "Muchas consultas por WhatsApp",
    terms: ["whatsapp", "muchos mensajes", "muchas consultas", "nos escriben"],
    intensity: "alto",
  },
  {
    id: "slow-response",
    label: "Respuesta lenta o dependiente de recepcion",
    terms: ["tarde", "no damos abasto", "recepcion", "saturada", "cuando podemos"],
    intensity: "alto",
  },
  {
    id: "no-follow-up",
    label: "Falta de seguimiento a consultas",
    terms: ["no hacemos seguimiento", "se queda ahi", "si no responde", "no insistimos", "se pierde"],
    intensity: "alto",
  },
  {
    id: "price-ghosting",
    label: "Preguntan precio y desaparecen",
    terms: ["precio", "desaparecen", "no contestan", "solo preguntan"],
    intensity: "medio",
  },
  {
    id: "agenda-gaps",
    label: "Huecos o agenda inestable",
    terms: ["huecos", "agenda floja", "semanas bajas", "no siempre esta llena"],
    intensity: "medio",
  },
  {
    id: "no-shows",
    label: "Ausencias a valoraciones",
    terms: ["no show", "no-shows", "no se presentan", "fallan a la cita", "ausencias"],
    intensity: "alto",
  },
  {
    id: "instagram-dependence",
    label: "Dependencia de Instagram o redes",
    terms: ["instagram", "redes", "dependemos", "publicamos"],
    intensity: "medio",
  },
  {
    id: "first-visit",
    label: "Proceso poco claro despues de primera visita",
    terms: ["primera visita", "valoracion", "no decide", "despues de venir", "presupuesto"],
    intensity: "medio",
  },
];

const objectionRules: Array<{
  id: string;
  label: string;
  terms: string[];
  response: string;
  intensity: SignalLevel;
}> = [
  {
    id: "not-interested",
    label: "No me interesa",
    terms: ["no me interesa", "no estamos interesados", "no nos interesa"],
    response:
      "Totalmente. Solo para no insistir donde no toca: ahora mismo ya teneis bien cubierto el seguimiento de las consultas que llegan por WhatsApp?",
    intensity: "alto",
  },
  {
    id: "send-info",
    label: "Enviame informacion",
    terms: ["enviame informacion", "mandame informacion", "pasame informacion", "enviar informacion"],
    response:
      "Te la puedo enviar, claro. Pero para no mandarte algo generico, que te interesa mas mejorar ahora: conseguir mas consultas, que asistan mas a la cita o hacer mejor seguimiento?",
    intensity: "medio",
  },
  {
    id: "already-agency",
    label: "Ya tenemos agencia",
    terms: ["tenemos agencia", "ya tenemos una agencia", "trabajamos con agencia"],
    response:
      "Perfecto. No vengo a sustituir a vuestra agencia. La pregunta seria mas bien si teneis bien cubierto lo que pasa despues de que alguien muestra interes y antes de que acabe viniendo a la clinica.",
    intensity: "medio",
  },
  {
    id: "no-time",
    label: "Ahora no tengo tiempo",
    terms: ["no tengo tiempo", "estoy ocupada", "ahora no puedo", "llamame luego"],
    response:
      "Normal. Te hago solo una pregunta y si no tiene sentido lo dejamos: quien lleva ahora el seguimiento de las consultas que entran por WhatsApp?",
    intensity: "medio",
  },
  {
    id: "enough-work",
    label: "Ya tenemos bastante trabajo",
    terms: ["tenemos bastante trabajo", "estamos llenos", "tenemos mucha demanda", "no necesitamos mas"],
    response:
      "Eso es buena senal. Entonces la pregunta no seria captar mas, sino filtrar mejor, reducir ausencias y no perder oportunidades buenas. Eso lo teneis controlado?",
    intensity: "medio",
  },
  {
    id: "no-ads",
    label: "No hacemos publicidad",
    terms: ["no hacemos publicidad", "no invertimos en publicidad", "no queremos publicidad"],
    response:
      "No pasa nada. Esto no va solo de publicidad. Va de que ocurre con las personas que ya os escriben, llaman o preguntan por tratamientos.",
    intensity: "medio",
  },
  {
    id: "reception-handles",
    label: "Eso lo lleva recepcion",
    terms: ["lo lleva recepcion", "recepcion se encarga", "lo gestionan en recepcion"],
    response:
      "Perfecto. Y recepcion tiene un proceso claro de seguimiento o depende del volumen de trabajo del dia?",
    intensity: "medio",
  },
];

const positiveSignalTerms = [
  "podria interesar",
  "suena bien",
  "que haceis",
  "como funciona",
  "cuanto cuesta",
  "lo lleva otra persona",
  "hablar con",
  "responsable",
  "tendria sentido",
  "si, puede ser",
  "nos pasa",
  "es verdad",
];

const avoidEarlyTerms = [
  "leads",
  "funnel",
  "automatizacion",
  "crm",
  "ia",
  "performance",
  "embudo",
  "conversion",
  "ticket medio",
  "roas",
  "omnicanal",
  "escalabilidad",
];

const baseQuestions = [
  "Ahora mismo como os llegan la mayoria de consultas: Instagram, WhatsApp, web o llamadas?",
  "Cuando alguien os escribe por WhatsApp preguntando por un tratamiento, quien lo gestiona?",
  "Soleis responder al momento o depende de como este recepcion?",
  "Teneis algun sistema para seguir a quien pregunta pero no reserva?",
  "Os pasa que hay personas que preguntan precio y luego desaparecen?",
  "Teneis controlado cuantas consultas se quedan por el camino?",
  "Cuando alguien agenda una valoracion, teneis muchos casos de gente que no se presenta?",
  "Despues de la primera visita, haceis seguimiento si la persona no decide en el momento?",
  "La agenda suele estar llena de forma estable o hay semanas con huecos?",
  "Si pudierais mejorar una parte del proceso comercial de la clinica, cual seria?",
];

const receptionQuestions = [
  "Quien suele encargarse de revisar las consultas que llegan por WhatsApp?",
  "La persona responsable de agenda o direccion suele estar disponible en algun momento del dia?",
  "Crees que tendria sentido comentarle algo relacionado con mejorar la asistencia a citas y el seguimiento de consultas?",
];

const ownerQuestions = [
  "Como estais gestionando ahora el paso desde que alguien pregunta hasta que acaba viniendo a la clinica?",
  "Donde notas que se pierden mas oportunidades: antes de agendar, antes de asistir o despues de la primera visita?",
  "Te encajaria verlo en una reunion corta de 15 minutos y revisar si hay margen de mejora en vuestro caso?",
];

const closingPhrases = [
  "Justo por eso creo que tiene sentido verlo con calma. Te encaja una reunion de 15 minutos esta semana y revisamos vuestro caso?",
  "No te quiero vender nada ahora por telefono. Lo logico seria verlo 15 minutos y decirte si realmente hay margen de mejora.",
  "Por lo que me dices, puede haber una oportunidad clara. Te parece si lo vemos en una reunion corta y te enseno como lo revisariamos?",
  "Si no encaja, lo dejamos ahi. Pero creo que merece la pena verlo 15 minutos.",
];

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function includesAny(text: string, terms: string[]) {
  const normalized = normalize(text);
  return terms.some((term) => normalized.includes(normalize(term)));
}

function latestClinicSegment(transcript: TranscriptSegment[]) {
  return [...transcript].reverse().find((segment) => segment.speaker === "clinic");
}

function latestSegment(transcript: TranscriptSegment[]) {
  return transcript.at(-1);
}

function words(text: string) {
  return normalize(text).split(/\s+/).filter(Boolean).length;
}

function uniqueById<T extends { id: string }>(items: T[]) {
  return Array.from(new Map(items.map((item) => [item.id, item])).values());
}

export function detectSpeakerFromText(text: string): "commercial" | "clinic" | "unknown" {
  const normalized = normalize(text);

  if (
    includesAny(normalized, [
      "te llamaba",
      "trabajamos con clinicas",
      "no te quiero vender",
      "reunion de 15",
      "aurea",
      "revisamos vuestro caso",
      "solo una pregunta",
    ])
  ) {
    return "commercial";
  }

  if (
    includesAny(normalized, [
      "tenemos agencia",
      "no me interesa",
      "enviame informacion",
      "lo lleva recepcion",
      "estamos llenos",
      "no hacemos publicidad",
      "nos escriben",
      "tenemos muchas consultas",
    ])
  ) {
    return "clinic";
  }

  return "unknown";
}

export function analyzeTranscript(
  transcript: TranscriptSegment[],
  setup?: Pick<CallSetupData, "contactType" | "openingQuestion">
): CoachAnalysis {
  if (transcript.length === 0) {
    return {
      state: "listening",
      callStage: "apertura",
      interestLevel: "bajo",
      urgencyLevel: "bajo",
      primaryPain: "Aun sin dolor claro",
      primaryObjection: "Sin objecion detectada",
      nextRecommendedAction:
        setup?.openingQuestion || "Empieza con una pregunta corta sobre como gestionan las consultas.",
      riskLevel: "bajo",
      closingSignal: false,
      qualityScore: 50,
      talkRatio: 0,
      questionCount: 0,
      detectedPains: [],
      detectedObjections: [],
      playbookChecks: buildPlaybookChecks("", [], false),
      dealRisks: ["Falta escuchar al lead y detectar un dolor operativo."],
      alerts: ["No vendas todavia.", "Evita hablar de precio o IA al inicio."],
    };
  }

  const fullText = transcript.map((segment) => segment.text).join(" ");
  const commercialWordTotal = transcript
    .filter((segment) => segment.speaker === "commercial")
    .reduce((total, segment) => total + words(segment.text), 0);
  const clinicWordTotal = transcript
    .filter((segment) => segment.speaker === "clinic")
    .reduce((total, segment) => total + words(segment.text), 0);
  const totalWords = commercialWordTotal + clinicWordTotal;
  const talkRatio = totalWords ? Math.round((commercialWordTotal / totalWords) * 100) : 0;
  const questionCount = transcript.filter(
    (segment) => segment.speaker === "commercial" && segment.text.includes("?")
  ).length;
  const detectedPains = uniqueById(
    painRules
      .filter((rule) => includesAny(fullText, rule.terms))
      .map<DetectedPain>((rule) => ({
        id: rule.id,
        label: rule.label,
        evidence:
          transcript.find((segment) => includesAny(segment.text, rule.terms))?.text ||
          "Mencionado durante la llamada.",
        intensity: rule.intensity,
      }))
  );

  const detectedObjections = uniqueById(
    objectionRules
      .filter((rule) => includesAny(fullText, rule.terms))
      .map<DetectedObjection>((rule) => ({
        id: rule.id,
        label: rule.label,
        evidence:
          transcript.find((segment) => includesAny(segment.text, rule.terms))?.text ||
          "Mencionado durante la llamada.",
        response: rule.response,
        intensity: rule.intensity,
      }))
  );

  const last = latestSegment(transcript);
  const lastClinic = latestClinicSegment(transcript);
  const lastClinicText = lastClinic?.text || "";
  const hasPositiveSignal = includesAny(fullText, positiveSignalTerms);
  const hasAvoidedTerm = transcript.some(
    (segment) => segment.speaker === "commercial" && includesAny(segment.text, avoidEarlyTerms)
  );

  const recent = transcript.slice(-4);
  const commercialWords = recent
    .filter((segment) => segment.speaker === "commercial")
    .reduce((total, segment) => total + words(segment.text), 0);
  const clinicWords = recent
    .filter((segment) => segment.speaker === "clinic")
    .reduce((total, segment) => total + words(segment.text), 0);

  const commercialTalkingTooMuch = commercialWords > Math.max(70, clinicWords * 2.2);
  const clinicTalkingLong = last?.speaker === "clinic" && words(last.text) > 35;
  const closingSignal = hasPositiveSignal || detectedPains.length >= 2 || includesAny(lastClinicText, positiveSignalTerms);
  const strongObjection = detectedObjections.some((objection) => objection.intensity === "alto");
  const meetingAsked = includesAny(fullText, ["reunion", "15 minutos", "revisamos vuestro caso", "revisar el caso"]);

  let state: CoachState = "listening";
  if (commercialTalkingTooMuch || hasAvoidedTerm) state = "aggressive_risk";
  else if (strongObjection || detectedObjections.length > 0) state = "objection_detected";
  else if (closingSignal) state = "ask_meeting";
  else if (detectedPains.length > 0) state = "pain_detected";
  else if (transcript.length > 2) state = "dig_deeper";
  else state = "do_not_sell_yet";

  const interestLevel: SignalLevel = closingSignal ? "alto" : detectedPains.length > 0 ? "medio" : "bajo";
  const urgencyLevel: SignalLevel =
    detectedPains.some((pain) => pain.intensity === "alto") || strongObjection ? "alto" : detectedPains.length ? "medio" : "bajo";
  const riskLevel: SignalLevel = commercialTalkingTooMuch || hasAvoidedTerm ? "alto" : detectedObjections.length ? "medio" : "bajo";
  const callStage = selectCallStage(transcript, detectedPains, closingSignal, meetingAsked);
  const playbookChecks = buildPlaybookChecks(fullText, detectedPains, meetingAsked);
  const dealRisks = buildDealRisks({
    closingSignal,
    commercialTalkingTooMuch,
    detectedPains,
    hasAvoidedTerm,
    meetingAsked,
    talkRatio,
  });
  const qualityScore = scoreCall({
    closingSignal,
    commercialTalkingTooMuch,
    detectedPains,
    hasAvoidedTerm,
    meetingAsked,
    questionCount,
    talkRatio,
  });

  const alerts = new Set<string>();
  if (commercialTalkingTooMuch) alerts.add("Estas explicando demasiado. Vuelve a preguntar.");
  if (hasAvoidedTerm) alerts.add("Evita terminos tecnicos. No menciones IA, CRM, funnel ni leads.");
  if (!detectedPains.length) alerts.add("No cierres todavia: falta dolor claro.");
  if (!closingSignal) alerts.add("Valida el problema antes de explicar Aurea Systems.");
  if (closingSignal) alerts.add("Buen momento para pedir reunion.");
  if (includesAny(fullText, ["precio", "cuanto cuesta"])) alerts.add("No hables todavia de precio.");
  if (!includesAny(fullText, ["ia", "inteligencia artificial"])) alerts.add("No menciones IA todavia.");
  if (includesAny(fullText, ["recepcion"])) alerts.add("Pregunta quien gestiona WhatsApp.");
  if (includesAny(fullText, ["no tengo tiempo", "ahora no puedo"])) {
    alerts.add("Esta dando una objecion de tiempo: pide permiso para una reunion corta.");
  }
  if (clinicTalkingLong) alerts.add("La clinica esta hablando. Escucha y no interrumpas.");

  const primaryPain = detectedPains.at(-1)?.label || "Aun sin dolor claro";
  const primaryObjection = detectedObjections.at(-1)?.label || "Sin objecion detectada";

  return {
    state,
    callStage,
    interestLevel,
    urgencyLevel,
    primaryPain,
    primaryObjection,
    nextRecommendedAction: selectNextAction(state, setup, detectedPains, detectedObjections),
    riskLevel,
    closingSignal,
    qualityScore,
    talkRatio,
    questionCount,
    detectedPains,
    detectedObjections,
    playbookChecks,
    dealRisks,
    alerts: Array.from(alerts).slice(0, 5),
  };
}

function selectCallStage(
  transcript: TranscriptSegment[],
  pains: DetectedPain[],
  closingSignal: boolean,
  meetingAsked: boolean
): CallStage {
  if (meetingAsked) return "seguimiento";
  if (closingSignal) return "cierre";
  if (pains.length) return "dolor";
  if (transcript.length > 1) return "diagnostico";
  return "apertura";
}

function buildPlaybookChecks(
  fullText: string,
  pains: DetectedPain[],
  meetingAsked: boolean
) {
  return [
    {
      id: "opening",
      label: "Apertura corta",
      done: fullText.trim().length > 0,
      hint: "Abre con una frase breve y una pregunta.",
    },
    {
      id: "owner",
      label: "Responsable identificado",
      done: includesAny(fullText, ["responsable", "direccion", "duena", "directora", "quien lo lleva", "quien gestiona"]),
      hint: "Aclara quien decide o gestiona WhatsApp y agenda.",
    },
    {
      id: "whatsapp",
      label: "Proceso WhatsApp explorado",
      done: includesAny(fullText, ["whatsapp", "mensajes", "consultas"]),
      hint: "Pregunta como pasan de consulta a cita.",
    },
    {
      id: "pain",
      label: "Dolor validado",
      done: pains.length > 0,
      hint: "No expliques Aurea hasta que reconozcan un problema.",
    },
    {
      id: "meeting",
      label: "Reunion pedida",
      done: meetingAsked,
      hint: "Cierra a una reunion corta cuando haya dolor o interes.",
    },
  ];
}

function buildDealRisks({
  closingSignal,
  commercialTalkingTooMuch,
  detectedPains,
  hasAvoidedTerm,
  meetingAsked,
  talkRatio,
}: {
  closingSignal: boolean;
  commercialTalkingTooMuch: boolean;
  detectedPains: DetectedPain[];
  hasAvoidedTerm: boolean;
  meetingAsked: boolean;
  talkRatio: number;
}) {
  const risks: string[] = [];
  if (!detectedPains.length) risks.push("No hay dolor reconocido por la clinica.");
  if (closingSignal && !meetingAsked) risks.push("Hay senal de cierre, pero falta pedir reunion.");
  if (commercialTalkingTooMuch || talkRatio > 62) risks.push("El comercial esta ocupando demasiado espacio.");
  if (hasAvoidedTerm) risks.push("Aparecieron terminos que pueden sonar tecnicos o de agencia.");
  if (!risks.length) risks.push("Riesgo bajo: mantener preguntas cortas y confirmar siguiente paso.");
  return risks.slice(0, 3);
}

function scoreCall({
  closingSignal,
  commercialTalkingTooMuch,
  detectedPains,
  hasAvoidedTerm,
  meetingAsked,
  questionCount,
  talkRatio,
}: {
  closingSignal: boolean;
  commercialTalkingTooMuch: boolean;
  detectedPains: DetectedPain[];
  hasAvoidedTerm: boolean;
  meetingAsked: boolean;
  questionCount: number;
  talkRatio: number;
}) {
  let score = 40;
  score += Math.min(detectedPains.length, 3) * 8;
  score += Math.min(questionCount, 4) * 6;
  if (closingSignal) score += 10;
  if (meetingAsked) score += 14;
  if (talkRatio > 25 && talkRatio < 58) score += 8;
  if (questionCount === 0) score -= 10;
  if (commercialTalkingTooMuch) score -= 16;
  if (hasAvoidedTerm) score -= 14;
  return Math.max(0, Math.min(100, score));
}

function selectNextAction(
  state: CoachState,
  setup: Pick<CallSetupData, "contactType" | "openingQuestion"> | undefined,
  pains: DetectedPain[],
  objections: DetectedObjection[]
) {
  if (state === "aggressive_risk") return "Para. Haz una pregunta corta y deja hablar.";
  if (objections.length) return "Responde a la objecion con permiso y vuelve al problema.";
  if (state === "ask_meeting" || state === "closing_suggested") return "Pide una reunion corta de 15 minutos.";
  if (pains.length) return "Profundiza en el impacto antes de explicar la solucion.";
  if (setup?.contactType === "Recepcion") return "Identifica quien gestiona WhatsApp y agenda.";
  return "Haz la pregunta base y busca un problema concreto.";
}

function chooseDiscoveryQuestion(
  transcript: TranscriptSegment[],
  setup?: Pick<CallSetupData, "contactType" | "openingQuestion">
) {
  const fullText = transcript.map((segment) => segment.text).join(" ");

  if (setup?.contactType === "Recepcion") {
    return receptionQuestions.find((question) => !includesAny(fullText, question.split(" ").slice(0, 4))) || receptionQuestions[0];
  }

  if (
    setup?.contactType === "Duena / responsable" ||
    setup?.contactType === "Directora del centro" ||
    setup?.contactType === "Medico estetico"
  ) {
    return ownerQuestions.find((question) => !includesAny(fullText, question.split(" ").slice(0, 4))) || ownerQuestions[0];
  }

  return baseQuestions.find((question) => !includesAny(fullText, question.split(" ").slice(0, 4))) || baseQuestions[0];
}

export function generateLiveSuggestion(
  transcript: TranscriptSegment[],
  analysis: CoachAnalysis,
  setup?: Pick<CallSetupData, "contactType" | "openingQuestion">
): LiveSuggestion {
  const latestObjection = analysis.detectedObjections.at(-1);
  const latestPain = analysis.detectedPains.at(-1);
  const last = latestSegment(transcript);
  const now = Date.now();

  if (analysis.state === "aggressive_risk") {
    return buildSuggestion(
      "Pregunta ahora",
      "De lo que te he dicho, que parte te encaja menos con vuestra situacion?",
      "Has hablado demasiado o han aparecido palabras tecnicas. Vuelve a una pregunta concreta.",
      "alto",
      "filtro",
      now
    );
  }

  if (latestObjection) {
    const type: SuggestionType = latestObjection.id === "send-info" ? "seguimiento" : "objecion";
    return buildSuggestion(
      "Pregunta ahora",
      latestObjection.response,
      "La objecion no se combate explicando mas. Hay que pedir permiso y volver al punto operativo.",
      latestObjection.intensity === "alto" ? "alto" : "medio",
      type,
      now
    );
  }

  if (analysis.closingSignal) {
    return buildSuggestion(
      "Pregunta ahora",
      closingPhrases[transcript.length % closingPhrases.length],
      "Ya hay dolor o interes. El objetivo no es vender: es conseguir una reunion corta.",
      "alto",
      "cierre",
      now
    );
  }

  if (latestPain) {
    const question =
      latestPain.id === "whatsapp-volume"
        ? "Y cuando entran esas consultas por WhatsApp, quien se asegura de que no se queden paradas?"
        : latestPain.id === "slow-response"
          ? "Cuando recepcion va con mucho volumen, que pasa con quien pregunta pero no reserva en el momento?"
          : latestPain.id === "price-ghosting"
            ? "Cuando preguntan precio y desaparecen, haceis algun seguimiento o normalmente se pierde?"
            : latestPain.id === "no-shows"
              ? "Cuando alguien no se presenta a la valoracion, teneis algun proceso para recuperar esa oportunidad?"
              : "Donde dirias que se pierden mas oportunidades ahora mismo?";

    return buildSuggestion(
      "Pregunta ahora",
      question,
      "Ya hay una pista de dolor. Profundiza en el proceso antes de presentar Aurea Systems.",
      "alto",
      "dolor",
      now
    );
  }

  if (last?.speaker === "clinic" && words(last.text) > 35) {
    return buildSuggestion(
      "Pregunta ahora",
      "Entiendo. Y de todo eso, que parte os esta afectando mas ahora?",
      "Esta hablando bastante. No interrumpas: resume y pide prioridad.",
      "medio",
      "filtro",
      now
    );
  }

  const question = transcript.length === 0 && setup?.openingQuestion ? setup.openingQuestion : chooseDiscoveryQuestion(transcript, setup);

  return buildSuggestion(
    "Pregunta ahora",
    question,
    "Todavia falta detectar un problema concreto. Abre con una pregunta simple y operacional.",
    "medio",
    "filtro",
    now
  );
}

export async function analyzeTranscriptWithEndpoint(
  transcript: TranscriptSegment[],
  setup?: Pick<CallSetupData, "contactType" | "openingQuestion">
): Promise<{ analysis: CoachAnalysis; suggestion: LiveSuggestion }> {
  const localAnalysis = analyzeTranscript(transcript, setup);
  const localSuggestion = generateLiveSuggestion(transcript, localAnalysis, setup);
  const endpoint = process.env.NEXT_PUBLIC_ANALYSIS_ENDPOINT;

  if (!endpoint) {
    return { analysis: localAnalysis, suggestion: localSuggestion };
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transcript, setup, localAnalysis, localSuggestion }),
  });

  if (!response.ok) {
    return { analysis: localAnalysis, suggestion: localSuggestion };
  }

  const payload = (await response.json()) as Partial<{
    analysis: CoachAnalysis;
    suggestion: LiveSuggestion;
  }>;

  return {
    analysis: payload.analysis || localAnalysis,
    suggestion: payload.suggestion || localSuggestion,
  };
}

function buildSuggestion(
  title: string,
  exactQuestion: string,
  reasoning: string,
  priority: "alto" | "medio" | "bajo",
  type: SuggestionType,
  timestamp: number
): LiveSuggestion {
  return {
    id: crypto.randomUUID(),
    timestamp,
    title,
    exactQuestion,
    reasoning,
    priority,
    type,
  };
}

export function createInitialAnalysis(setup?: Pick<CallSetupData, "contactType" | "openingQuestion">) {
  const analysis = analyzeTranscript([], setup);
  return {
    analysis,
    suggestion: generateLiveSuggestion([], analysis, setup),
  };
}
