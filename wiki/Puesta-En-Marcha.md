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

## Prueba como app Android (Capacitor)

> **Solo para pruebas privadas.** La compilación de desarrollo incluye la API key
> local dentro del JavaScript del APK. No compartas ni publiques ese APK: la clave
> se puede extraer y usar fuera de la app. Para distribuirla a otras personas, mueve
> las llamadas a Gemini a un backend que guarde la clave como secreto.

### Requisitos

- Node.js y dependencias del proyecto (`npm install`).
- Android Studio con Android SDK instalado.
- `src/environments/environment.development.ts` configurado con una clave válida.

### Primera configuración

1. Instala Capacitor y genera el proyecto nativo Android (se hace una sola vez):
   ```bash
   npm install
   npx cap add android
   ```
2. Construye el frontend usando el entorno local, que es donde está tu clave:
   ```bash
   npm run build -- --configuration development
   ```
3. Copia el frontend al proyecto Android:
   ```bash
   npx cap sync android
   ```
4. Abre Android Studio:
   ```bash
   npx cap open android
   ```
5. Ejecuta en un emulador o teléfono Android desde Android Studio. Acepta el permiso
   de micrófono y comprueba tanto la grabación como la llamada a Gemini.

### Actualizar y generar un APK de prueba

Cada vez que cambies código web, repite:

```bash
npm run build -- --configuration development
npx cap sync android
```

El plan de aprendizaje se guarda localmente en el almacenamiento de la app mediante
Capacitor Preferences. No se sincroniza entre dispositivos; al desinstalar la app o
borrar sus datos se puede perder el progreso.

Para ejecutar con un dispositivo conectado también puedes usar `npx cap run android`.
El APK de depuración suele quedar en `android/app/build/outputs/apk/debug/app-debug.apk`.
Verifica en Android que `RECORD_AUDIO` esté declarado y que el permiso se solicite
al usuario antes de grabar.

## Iconos Android

El diseño fuente está en `assets/icon.svg`; el favicon web equivalente está en
`public/favicon.svg`. Para regenerar los iconos y pantallas de inicio Android:

```bash
npx capacitor-assets generate --android --iconBackgroundColor '#047857' --splashBackgroundColor '#047857' --logoSplashScale 0.42
```

Después abre Android Studio y vuelve a instalar/ejecutar la app para que el launcher
actualice el icono. Edita el SVG fuente y vuelve a ejecutar el generador; no edites
manualmente los recursos derivados en `android/app/src/main/res`.
