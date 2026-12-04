import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { ConversationStore } from '../../core/conversation/conversation.store';
import type { LearningLesson } from '../../core/learning-plan/learning-curriculum';
import { LearningPlanStore } from '../../core/learning-plan/learning-plan.store';
import { SPEECH_INPUT, SPEECH_OUTPUT } from '../../core/speech/speech.tokens';
import { LearningPlan } from '../learning-plan/learning-plan';

/** Idioma de trabajo de la app: portugués brasileño. */
const LANG = 'pt-BR';

/**
 * Componente principal de conversación por voz (y texto como fallback).
 *
 * Orquesta el ciclo: escuchar (STT) → enviar a Gemini → hablar la respuesta (TTS).
 * Depende de las abstracciones de voz vía tokens, no de las implementaciones Web.
 */
@Component({
  selector: 'app-conversation',
  imports: [FormsModule, LearningPlan],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './conversation.html',
})
export class Conversation {
  private readonly speechInput = inject(SPEECH_INPUT);
  private readonly speechOutput = inject(SPEECH_OUTPUT);

  protected readonly store = inject(ConversationStore);
  protected readonly learningPlan = inject(LearningPlanStore);
  protected readonly activeView = signal<'chat' | 'plan'>('chat');

  /** true mientras el micrófono está escuchando. */
  protected readonly isListening = signal(false);
  /** Transcripción parcial mientras se habla. */
  protected readonly interimTranscript = signal('');
  /** true mientras el audio grabado se transcribe con Gemini. */
  protected readonly isTranscribing = signal(false);
  /** Error de acceso al micrófono o de transcripción. */
  protected readonly speechError = signal<string | null>(null);
  /** Texto del input de fallback. */
  protected readonly draft = signal('');

  /** true si la plataforma permite grabar audio desde el micrófono. */
  protected readonly speechSupported = this.speechInput.isSupported();

  private listenSub: Subscription | null = null;

  /** Alterna entre empezar y detener la grabación. */
  protected toggleListening(): void {
    if (this.isListening()) {
      this.stopListening();
    } else {
      this.startListening();
    }
  }

  /** Envía el texto del input de fallback. */
  protected async submitDraft(): Promise<void> {
    if (this.isTranscribing()) {
      return;
    }
    const text = this.draft().trim();
    if (!text) {
      return;
    }
    this.draft.set('');
    await this.sendAndSpeak(text);
  }

  protected async openChat(lesson: LearningLesson): Promise<void> {
    this.activeView.set('chat');
    this.draft.set('');
    this.speechOutput.cancel();
    await this.sendAndSpeak(
      `Empecemos la práctica de "${lesson.title}". Haz el papel de la otra persona en esa situación y comienza con una pregunta breve en portugués brasileño.`,
    );
  }

  /** Reinicia la conversación y detiene voz en curso. */
  protected reset(): void {
    this.cancelListening();
    this.speechOutput.cancel();
    this.speechError.set(null);
    this.store.reset();
  }

  private startListening(): void {
    if (!this.speechSupported) {
      this.speechError.set('La grabación de audio no está soportada en este navegador.');
      return;
    }
    console.info(`[FalaComigo][STT] Iniciando grabación (${LANG}).`);
    // Silencia cualquier respuesta hablándose antes de escuchar.
    this.speechOutput.cancel();
    this.speechError.set(null);
    this.interimTranscript.set('');
    this.isTranscribing.set(false);
    this.isListening.set(true);

    let finalTranscript = '';

    this.listenSub = this.speechInput.listen(LANG).subscribe({
      next: (result) => {
        console.info('[FalaComigo][STT] Resultado recibido.', {
          isFinal: result.isFinal,
          characters: result.transcript.length,
        });
        if (result.isFinal) {
          finalTranscript += result.transcript;
          this.interimTranscript.set('');
        } else {
          this.interimTranscript.set(result.transcript);
        }
      },
      error: (error: unknown) => {
        console.error('[FalaComigo][STT] Falló la transcripción del audio.', error);
        this.isListening.set(false);
        this.isTranscribing.set(false);
        this.interimTranscript.set('');
        this.speechError.set(
          error instanceof Error ? error.message : 'No se pudo procesar el audio.',
        );
        this.listenSub = null;
      },
      complete: () => {
        this.isListening.set(false);
        this.isTranscribing.set(false);
        this.interimTranscript.set('');
        const text = finalTranscript.trim();
        if (text) {
          console.info('[FalaComigo][STT] Transcripción final lista; enviando a Gemini.', {
            characters: text.length,
          });
          void this.sendAndSpeak(text);
        }
        this.listenSub = null;
      },
    });
  }

  private stopListening(): void {
    console.info('[FalaComigo][STT] Solicitando detener la grabación.');
    this.isListening.set(false);
    this.isTranscribing.set(true);
    this.speechInput.stop();
  }

  private cancelListening(): void {
    this.listenSub?.unsubscribe();
    this.listenSub = null;
    this.speechInput.stop();
    this.isListening.set(false);
    this.isTranscribing.set(false);
    this.interimTranscript.set('');
  }

  /** Envía el texto a Gemini y reproduce la respuesta por voz. */
  private async sendAndSpeak(text: string): Promise<void> {
    await this.learningPlan.initialize();
    const reply = await this.store.send(text, this.learningPlan.chatContext());
    if (reply && this.speechOutput.isSupported()) {
      try {
        await this.speechOutput.speak(reply, { lang: LANG });
      } catch {
        // La síntesis puede fallar (permiso/soporte); el texto ya está visible.
      }
    }
  }
}
