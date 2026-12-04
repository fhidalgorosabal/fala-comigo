# Puesta en marcha

La API key de Gemini vive en `src/environments/environment.development.ts`
(ignorado por git, **nunca se commitea**). `ng serve` requiere que el archivo exista;
si falta, Angular no completa la compilación. La plantilla contiene un marcador, no
una clave válida: hay que reemplazarlo antes de usar Gemini.

## Pasos

1. Crear una cuenta y una API key en Google AI Studio: https://aistudio.google.com/apikey
2. Copiar la plantilla:
   ```powershell
   Copy-Item src\environments\environment.development.ts.example src\environments\environment.development.ts
   ```
3. Editar `environment.development.ts` y pegar la clave real en `apiKey` (mantener las comillas).
4. Reiniciar `ng serve` (el reemplazo de entorno solo se aplica al arrancar).

## Modelo

Usar `gemini-3.6-flash`. `gemini-2.5-flash` ya **no** está disponible para usuarios
nuevos (devuelve **404**). El nombre del modelo está en el campo `model:` de
`environment.development.ts`; cambiarlo ahí si hiciera falta.

## Conversación por voz

- El navegador necesita `https` o `localhost`, permiso de micrófono, `MediaRecorder`
  y `getUserMedia`.
- La app graba mientras el botón está activo. Al detenerlo, envía el audio a Gemini
  para transcribirlo y luego envía el texto transcrito como mensaje de conversación.
- El audio se procesa con la misma API key de Gemini; requiere conexión a internet y
  puede generar consumo adicional de la API. El límite de grabación inline es 13 MiB.
