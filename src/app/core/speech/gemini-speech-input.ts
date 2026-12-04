import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { GeminiService } from '../gemini/gemini.service';
import type { SpeechInput, SpeechRecognitionResult } from './speech-input';

const MAX_AUDIO_BYTES = 13 * 1024 * 1024;
const RECORDING_CHUNK_MS = 1000;

/** Graba desde el micrófono y delega la transcripción al modelo Gemini. */
@Injectable({ providedIn: 'root' })
export class GeminiSpeechInput implements SpeechInput {
  private readonly gemini = inject(GeminiService);
  private stopActiveRecording: (() => void) | null = null;

  isSupported(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      typeof navigator.mediaDevices?.getUserMedia === 'function' &&
      typeof MediaRecorder !== 'undefined'
    );
  }

  listen(lang: string): Observable<SpeechRecognitionResult> {
    return new Observable<SpeechRecognitionResult>((subscriber) => {
      let stream: MediaStream | null = null;
      let recorder: MediaRecorder | null = null;
      let transcriptionController: AbortController | null = null;
      let bytesRecorded = 0;
      let sessionFinished = false;
      let stopTimeout: ReturnType<typeof setTimeout> | null = null;
      const chunks: Blob[] = [];

      const cleanup = (): void => {
        if (stopTimeout !== null) {
          clearTimeout(stopTimeout);
          stopTimeout = null;
        }
        stream?.getTracks().forEach((track) => track.stop());
        stream = null;
        if (this.stopActiveRecording === requestStop) {
          this.stopActiveRecording = null;
        }
      };

      const fail = (error: Error): void => {
        sessionFinished = true;
        cleanup();
        if (!subscriber.closed) {
          subscriber.error(error);
        }
      };

      const requestStop = (): void => {
        if (sessionFinished || subscriber.closed) {
          return;
        }
        if (!recorder) {
          sessionFinished = true;
          subscriber.complete();
          return;
        }
        if (recorder.state === 'recording') {
          console.info('[FalaComigo][STT] Deteniendo grabación.');
          recorder.stop();
        }
      };

      if (this.stopActiveRecording) {
        subscriber.error(new Error('Ya hay una grabación de voz en curso.'));
        return;
      }

      this.stopActiveRecording = requestStop;
      console.info(`[FalaComigo][STT] Solicitando micrófono para grabar (${lang}).`);

      void navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((mediaStream) => {
          if (subscriber.closed || sessionFinished) {
            mediaStream.getTracks().forEach((track) => track.stop());
            return;
          }

          stream = mediaStream;
          try {
            recorder = new MediaRecorder(mediaStream);
          } catch (cause) {
            fail(
              new Error('No se pudo iniciar la grabación de audio en este navegador.', {
                cause,
              }),
            );
            return;
          }

          recorder.ondataavailable = (event) => {
            if (event.data.size === 0) {
              return;
            }
            chunks.push(event.data);
            bytesRecorded += event.data.size;
            if (bytesRecorded > MAX_AUDIO_BYTES) {
              fail(new Error('La grabación es demasiado larga. Graba un mensaje más corto.'));
            }
          };

          recorder.onerror = () => {
            fail(new Error('Ocurrió un error al grabar desde el micrófono.'));
          };

          recorder.onstop = () => {
            if (sessionFinished) {
              return;
            }
            sessionFinished = true;

            const mimeType = recorder?.mimeType || chunks[0]?.type || 'audio/webm';
            const audio = new Blob(chunks, { type: mimeType });
            cleanup();

            if (subscriber.closed) {
              return;
            }
            if (audio.size === 0) {
              subscriber.error(new Error('No se capturó audio. Inténtalo de nuevo.'));
              return;
            }

            console.info('[FalaComigo][STT] Audio listo para transcribir.', {
              mimeType,
              audioBytes: audio.size,
            });
            transcriptionController = new AbortController();
            void this.gemini
              .transcribeAudio(audio, lang, transcriptionController.signal)
              .then((transcript) => {
                if (subscriber.closed) {
                  return;
                }
                subscriber.next({ transcript, isFinal: true });
                subscriber.complete();
              })
              .catch((cause: unknown) => {
                if (!subscriber.closed) {
                  subscriber.error(
                    cause instanceof Error ? cause : new Error('No se pudo transcribir el audio.'),
                  );
                }
              });
          };

          try {
            recorder.start(RECORDING_CHUNK_MS);
            console.info('[FalaComigo][STT] Grabación iniciada.');
          } catch (cause) {
            fail(
              new Error('No se pudo iniciar la grabación de audio en este navegador.', {
                cause,
              }),
            );
          }
        })
        .catch((cause: unknown) => {
          const errorName = cause instanceof Error ? cause.name : '';
          const message =
            errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError'
              ? 'Permiso de micrófono denegado. Habilítalo en la configuración del navegador.'
              : errorName === 'NotFoundError'
                ? 'No se encontró un micrófono disponible.'
                : errorName === 'NotReadableError'
                  ? 'No se pudo acceder al micrófono. Puede estar en uso por otra aplicación.'
                  : 'No se pudo acceder al micrófono.';
          fail(new Error(message, { cause }));
        });

      return () => {
        transcriptionController?.abort();
        const activeRecorder = recorder;
        if (activeRecorder && activeRecorder.state !== 'inactive') {
          activeRecorder.ondataavailable = null;
          activeRecorder.onerror = null;
          activeRecorder.onstop = null;
          activeRecorder.stop();
        }
        cleanup();
      };
    });
  }

  stop(): void {
    this.stopActiveRecording?.();
  }
}
