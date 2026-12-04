# Pendientes

## ⚠️ Chat por VOZ: verificar transcripción con Gemini

- La entrada de voz graba con `MediaRecorder` y envía el audio a Gemini para transcribirlo.
- **Pendiente: probar en el navegador** el flujo completo: permiso → grabación → transcripción
  → respuesta de Gemini.
- Brave estable 1.100.x solo tiene reconocimiento Web Speech integrado en inglés; esta app
  evita esa limitación enviando el audio a Gemini.
- Si falla, revisar la consola (F12) y el estado de la petición de transcripción a Gemini.

## Backlog

- Confirmar `model: 'gemini-3.6-flash'` en `environment.development.ts` (local).
- Auto-scroll al último mensaje en el historial.
- Tests del componente `Conversation` (mockear tokens de voz).
- Verificar manejo de permisos de micrófono denegados en distintos navegadores.
- Preparar integración Capacitor (providers nativos para `SPEECH_INPUT`/`SPEECH_OUTPUT`).
