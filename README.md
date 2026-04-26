# Aurea Coach

Web app local para usar Aurea Coach como coach comercial en directo durante llamadas de cold calling a clinicas de medicina estetica.

## Ejecutar en local

```bash
npm install
npm run dev
```

La app arranca en `http://localhost:3000` si el puerto esta libre. En esta sesion esta corriendo en `http://localhost:3002`.

## Scripts

```bash
npm run dev
npm run build
npm run lint
npm run start
```

## Variables de entorno

Copia `.env.example` a `.env.local` si quieres conectar una transcripcion real.

```bash
NEXT_PUBLIC_TRANSCRIPTION_ENDPOINT=
NEXT_PUBLIC_ANALYSIS_ENDPOINT=
```

Sin variables, la app funciona en modo local:

- Modo practica: sin microfono y sin audio guardado; permite pegar transcripcion manual.
- Modo grabado: pide microfono, graba audio con `MediaRecorder` y usa `SpeechRecognition` del navegador si esta disponible.
- Si `NEXT_PUBLIC_TRANSCRIPTION_ENDPOINT` existe, los chunks de audio se envian por `POST multipart/form-data` al endpoint.

## Donde conectar transcripcion real

Archivo: `src/lib/transcriptionClient.ts`

Funcion principal:

```ts
transcribeAudioChunk(audioChunk, { sessionId, language })
```

Contrato esperado de respuesta:

```json
{
  "text": "transcripcion del chunk",
  "speaker": "commercial | clinic | unknown",
  "confidence": 0.84,
  "source": "api"
}
```

Para OpenAI Realtime API, sustituye o complementa `createLiveTranscriber()` por un cliente WebRTC/WebSocket y emite `TranscriptSegment` hacia `appendTranscriptSegment`.

## Donde conectar analisis real

Archivo: `src/lib/callAnalyzer.ts`

Funciones actuales:

```ts
analyzeTranscript(transcript, setup)
generateLiveSuggestion(transcript, analysis, setup)
analyzeTranscriptWithEndpoint(transcript, setup)
```

La version actual usa reglas comerciales locales. `analyzeTranscriptWithEndpoint` ya lee `NEXT_PUBLIC_ANALYSIS_ENDPOINT`, envia `transcript`, `setup` y el analisis local como contexto, y espera `CoachAnalysis` + `LiveSuggestion`.

Contrato esperado de respuesta:

```json
{
  "analysis": {
    "state": "ask_meeting",
    "callStage": "cierre",
    "interestLevel": "alto",
    "urgencyLevel": "medio",
    "primaryPain": "Falta de seguimiento a consultas",
    "primaryObjection": "Sin objecion detectada",
    "nextRecommendedAction": "Pide una reunion corta de 15 minutos.",
    "riskLevel": "bajo",
    "closingSignal": true,
    "qualityScore": 78,
    "talkRatio": 42,
    "questionCount": 3,
    "detectedPains": [],
    "detectedObjections": [],
    "playbookChecks": [],
    "dealRisks": [],
    "alerts": ["Buen momento para pedir reunion."]
  },
  "suggestion": {
    "id": "server-generated-id",
    "timestamp": 1777050000000,
    "title": "Pregunta ahora",
    "exactQuestion": "Te encaja verlo en una reunion corta de 15 minutos?",
    "reasoning": "Ya hay dolor reconocido y no conviene vender por telefono.",
    "priority": "alto",
    "type": "cierre"
  }
}
```

## Estructura principal

```txt
src/app/page.tsx
src/components/CallSetupForm.tsx
src/components/LiveCallDashboard.tsx
src/components/TranscriptPanel.tsx
src/components/AureaCoachCard.tsx
src/components/SuggestionPanel.tsx
src/components/FinalReport.tsx
src/lib/audioRecorder.ts
src/lib/transcriptionClient.ts
src/lib/callAnalyzer.ts
src/lib/reportGenerator.ts
src/lib/callStore.ts
src/types/call.ts
```

## Privacidad operativa

La app no permite iniciar grabacion si no esta marcado el consentimiento:

> He informado a la persona de que la llamada puede grabarse y analizarse para uso interno.

Si no hay consentimiento, se puede usar modo practica / sin grabar. Ese modo no activa microfono ni guarda audio.

## Exportacion

El reporte final permite descargar Markdown y JSON, e incluye audio grabado cuando existe.
