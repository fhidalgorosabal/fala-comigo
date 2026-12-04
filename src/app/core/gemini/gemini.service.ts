import { Injectable } from '@angular/core';

import { environment } from '../../../environments/environment';
import { GENERATION_CONFIG, SYSTEM_PROMPT } from '../config/prompt.config';
import type { ChatMessage } from '../models/chat-message';

/** Base de la API REST de Gemini (Generative Language API). */
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const MAX_INLINE_AUDIO_BYTES = 13 * 1024 * 1024;
const TRANSCRIPTION_CONFIG = {
  temperature: 0,
  maxOutputTokens: 512,
} as const;

/** Rol tal y como lo espera la API de Gemini. */
type GeminiRole = 'user' | 'model';

/** Una parte de contenido en el formato de Gemini. */
type GeminiPart =
  | { readonly text: string }
  | { readonly inlineData: { readonly mimeType: string; readonly data: string } };

/** Un turno de contenido en el formato de Gemini. */
interface GeminiContent {
  readonly role: GeminiRole;
  readonly parts: readonly GeminiPart[];
}

/** Cuerpo de la petición a generateContent. */
interface GeminiRequest {
  readonly systemInstruction?: { readonly parts: readonly GeminiPart[] };
  readonly contents: readonly GeminiContent[];
  readonly generationConfig: {
    readonly temperature: number;
    readonly topP?: number;
    readonly maxOutputTokens: number;
  };
}

/** Forma (parcial) de la respuesta de generateContent que nos interesa. */
interface GeminiResponse {
  readonly candidates?: ReadonlyArray<{
    readonly content?: { readonly parts?: ReadonlyArray<{ readonly text?: string }> };
    readonly finishReason?: string;
  }>;
  readonly promptFeedback?: { readonly blockReason?: string };
}

/**
 * Cliente de la API REST de Gemini usando `fetch` puro (sin SDK).
 *
 * Envía el system prompt centralizado + el historial de conversación
 * y devuelve el texto de la respuesta del modelo.
 */
@Injectable({ providedIn: 'root' })
export class GeminiService {
  private readonly apiKey = environment.gemini.apiKey;
  private readonly model = environment.gemini.model;

  /** Indica si hay una API key configurada. */
  isConfigured(): boolean {
    return this.apiKey.trim().length > 0;
  }

  /**
   * Genera la respuesta del modelo dado el historial de conversación.
   *
   * @param history Mensajes previos (incluido el último del usuario), en orden cronológico.
   * @returns El texto de la respuesta del modelo.
   * @throws Error si la API key no está configurada o la petición falla.
   */
  async generateReply(history: readonly ChatMessage[], learningContext?: string): Promise<string> {
    if (!this.isConfigured()) {
      throw new Error(
        'API key de Gemini no configurada. Crea src/environments/environment.development.ts a partir del .example.',
      );
    }

    const url = `${GEMINI_API_BASE}/models/${encodeURIComponent(this.model)}:generateContent`;
    const systemParts: GeminiPart[] = [{ text: SYSTEM_PROMPT }];
    if (learningContext?.trim()) {
      systemParts.push({ text: `Contexto de aprendizagem do usuário:\n${learningContext.trim()}` });
    }

    const body: GeminiRequest = {
      systemInstruction: { parts: systemParts },
      contents: this.toGeminiContents(history),
      generationConfig: GENERATION_CONFIG,
    };

    return this.generateContent(body, 'respuesta');
  }

  /**
   * Transcribe un audio corto con el modelo configurado.
   *
   * @param audio Audio grabado en el navegador.
   * @param lang Idioma esperado, en formato BCP-47.
   * @param signal Señal opcional para cancelar la petición.
   */
  async transcribeAudio(audio: Blob, lang: string, signal?: AbortSignal): Promise<string> {
    if (!this.isConfigured()) {
      throw new Error(
        'API key de Gemini no configurada. Crea src/environments/environment.development.ts a partir del .example.',
      );
    }
    if (audio.size === 0) {
      throw new Error('La grabación está vacía. Inténtalo de nuevo.');
    }
    if (audio.size > MAX_INLINE_AUDIO_BYTES) {
      throw new Error('La grabación supera el límite permitido. Graba un mensaje más corto.');
    }

    const mimeType = audio.type.split(';', 1)[0].trim() || 'audio/webm';
    if (!mimeType.startsWith('audio/')) {
      throw new Error(`Formato de audio no compatible: ${mimeType}`);
    }

    const audioData = await this.blobToBase64(audio);
    const body: GeminiRequest = {
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `El idioma objetivo de práctica es ${lang}, pero el hablante puede usar español u otro idioma. Detecta el idioma que realmente se habla y transcribe fielmente en ese mismo idioma. No traduzcas al portugués ni asumas que el audio está en ${lang}. Devuelve solo la transcripción, sin comentarios.`,
            },
            { inlineData: { mimeType, data: audioData } },
          ],
        },
      ],
      generationConfig: TRANSCRIPTION_CONFIG,
    };

    return this.generateContent(body, 'transcripción de audio', signal, {
      mimeType,
      audioBytes: audio.size,
    });
  }

  private async generateContent(
    body: GeminiRequest,
    purpose: string,
    signal?: AbortSignal,
    metadata: Readonly<Record<string, string | number>> = {},
  ): Promise<string> {
    const url = `${GEMINI_API_BASE}/models/${encodeURIComponent(this.model)}:generateContent`;

    let response: Response;
    try {
      console.info(`[FalaComigo][Gemini] Enviando ${purpose}.`, {
        model: this.model,
        ...metadata,
        messageCount: body.contents.length,
      });
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': this.apiKey,
        },
        body: JSON.stringify(body),
        signal,
      });
    } catch (cause) {
      throw new Error('No se pudo conectar con Gemini. Revisa tu conexión.', { cause });
    }

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`Gemini respondió ${response.status}: ${detail || response.statusText}`);
    }

    const data = (await response.json()) as GeminiResponse;

    const blockReason = data.promptFeedback?.blockReason;
    if (blockReason) {
      throw new Error(`Gemini bloqueó la respuesta (${blockReason}).`);
    }

    const text = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? '')
      .join('')
      .trim();

    if (!text) {
      throw new Error('Gemini no devolvió texto en la respuesta.');
    }

    return text;
  }

  private async blobToBase64(blob: Blob): Promise<string> {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = '';
    const chunkSize = 0x8000;

    for (let offset = 0; offset < bytes.length; offset += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
    }

    return btoa(binary);
  }

  /** Convierte el historial del dominio al formato `contents` de Gemini. */
  private toGeminiContents(history: readonly ChatMessage[]): readonly GeminiContent[] {
    return history.map((message) => ({
      role: message.role,
      parts: [{ text: message.text }],
    }));
  }
}
