# Arquitectura

Preparada para **Capacitor/Android**: la voz está detrás de interfaces
(`SpeechInput` / `SpeechOutput`) inyectadas por token. En Android solo se cambia
el provider por un plugin nativo, sin tocar componentes ni lógica.

## Estructura

```
src/
├─ environments/
│  ├─ environment.type.ts              # Contrato AppEnvironment
│  ├─ environment.ts                   # Producción (SIN clave, se commitea)
│  ├─ environment.development.ts       # Local con clave (GITIGNORED)
│  └─ environment.development.ts.example  # Plantilla (se commitea)
└─ app/
   ├─ app.ts                           # Shell: renderiza <app-conversation/>
   ├─ core/
   │  ├─ config/prompt.config.ts       # SYSTEM_PROMPT (profesor pt-BR) + GENERATION_CONFIG
   │  ├─ models/chat-message.ts        # ChatRole, ChatMessage
   │  ├─ gemini/
   │  │  ├─ gemini.service.ts          # Cliente REST fetch a generateContent
   │  │  └─ gemini.service.spec.ts
   │  ├─ conversation/
   │  │  ├─ conversation.store.ts      # Estado con signals + orquesta Gemini
   │  │  └─ conversation.store.spec.ts
   │  └─ speech/
   │     ├─ speech-input.ts            # Interfaz STT + SpeechRecognitionResult
   │     ├─ speech-output.ts           # Interfaz TTS + SpeechSpeakOptions
   │     ├─ speech.tokens.ts           # SPEECH_INPUT / SPEECH_OUTPUT (InjectionToken)
   │     └─ web/
   │        ├─ web-speech-input.ts     # STT con Web Speech Recognition API
   │        ├─ web-speech-output.ts    # TTS con speechSynthesis
   │        └─ web-speech-recognition.types.ts  # Tipos mínimos (no están en TS estándar)
   └─ features/
      └─ conversation/
         ├─ conversation.ts            # Componente de chat (voz + texto)
         └─ conversation.html          # Template Tailwind
```

## Flujo de conversación

```
Voz:   micrófono → WebSpeechInput.listen() → transcript → ConversationStore.send()
                                                              → GeminiService.generateReply()
                                                              → respuesta → WebSpeechOutput.speak()
Texto: input → submitDraft() → ConversationStore.send() → GeminiService → (y también TTS)
```

- `ConversationStore` mantiene el estado con signals: `messages`, `isThinking`,
  `error`, `hasMessages`. La UI solo lee; no muta el estado directamente.
- `GeminiService` envía `systemInstruction` (prompt centralizado) + historial
  mapeado a `contents` + `generationConfig` al endpoint
  `POST .../models/{model}:generateContent` con header `x-goog-api-key`.

## Plan de aprendizaje y chat

- `LearningPlanStore` guarda localmente el nivel elegido, la clase activa y las
  clases completadas mediante Capacitor Preferences. No se crea una cuenta ni se
  envía el progreso a un servidor.
- El currículo se distribuye con la app. A2, B1 y B2 tienen situaciones cotidianas;
  las clases principales habilitan la opción de avanzar, pero el cambio de nivel
  siempre requiere una acción explícita del usuario. Las clases anteriores se
  pueden volver a practicar.
- El chat libre sigue disponible en todo momento. Recibe un resumen de las clases
  marcadas como completadas y de la clase activa como contexto opcional, sin
  restringir temas ni cantidad de preguntas. La API y su cuota siguen siendo el
  límite externo de uso.
- Las respuestas pueden ser más largas cuando se pide una explicación; el máximo
  de salida configurado para Gemini es 2048 tokens.
