# Notas técnicas

- **Binding del input de texto**: se usa `[ngModel]` + `(ngModelChange)` sobre el signal
  `draft`, no `[(ngModel)]` de dos vías (el two-way no opera directo sobre un signal sin `model()`).
- **Config de test**: separada de `development` para no exigir la clave local en los tests.
  El target de test apunta a `fala-comigo:build:test`, que no aplica `fileReplacements`.
- **Interactions API**: Google la recomienda, pero `generateContent` sigue siendo válido.
  Migrar sería un trabajo aparte; no es necesario ahora.
- **Entrada de voz**: usa `MediaRecorder` para grabar y Gemini para transcribir, en lugar
  de depender de `SpeechRecognition` del navegador. Requiere `https` o `localhost`,
  permiso de micrófono y conexión a internet; el audio se envía a Gemini.
