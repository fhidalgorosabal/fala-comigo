import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { environment } from '../../../environments/environment';
import type { ChatMessage } from '../models/chat-message';
import { GeminiService } from './gemini.service';

/** Construye una respuesta fetch simulada. */
function mockFetchResponse(body: unknown, init: { ok?: boolean; status?: number } = {}): Response {
  const ok = init.ok ?? true;
  const status = init.status ?? 200;
  return {
    ok,
    status,
    statusText: ok ? 'OK' : 'Error',
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

const HISTORY: readonly ChatMessage[] = [{ role: 'user', text: 'Oi!', timestamp: 1 }];

describe('GeminiService', () => {
  let service: GeminiService;
  let originalApiKey: string;

  beforeEach(() => {
    // La API key es readonly en el tipo; forzamos un valor de test.
    originalApiKey = environment.gemini.apiKey;
    (environment.gemini as { apiKey: string }).apiKey = 'test-key';

    TestBed.configureTestingModule({});
    service = TestBed.inject(GeminiService);
  });

  afterEach(() => {
    (environment.gemini as { apiKey: string }).apiKey = originalApiKey;
    vi.restoreAllMocks();
  });

  it('devuelve el texto de la respuesta del modelo', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      mockFetchResponse({
        candidates: [{ content: { parts: [{ text: 'Olá, tudo bem?' }] } }],
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const reply = await service.generateReply(HISTORY);

    expect(reply).toBe('Olá, tudo bem?');
    expect(fetchMock).toHaveBeenCalledOnce();
    const [, requestInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((requestInit.headers as Record<string, string>)['x-goog-api-key']).toBe('test-key');
  });

  it('incluye el contexto de aprendizaje sin reemplazar el comportamiento libre del chat', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      mockFetchResponse({
        candidates: [{ content: { parts: [{ text: 'Posso explicar isso com mais detalhes.' }] } }],
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await service.generateReply(HISTORY, 'Nível atual: A2. Aula concluída: organizar planos.');

    const [, requestInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(requestInit.body as string) as {
      systemInstruction: { parts: Array<{ text: string }> };
      generationConfig: { maxOutputTokens: number };
    };
    const systemInstruction = body.systemInstruction.parts.map((part) => part.text).join('\n');

    expect(systemInstruction).toContain('Aula concluída: organizar planos.');
    expect(systemInstruction).toContain('Responda a perguntas livres');
    expect(systemInstruction).toContain('não limite a resposta a poucas frases');
    expect(body.generationConfig.maxOutputTokens).toBe(2048);
  });

  it('envía audio inline y devuelve su transcripción', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      mockFetchResponse({
        candidates: [{ content: { parts: [{ text: 'Hola, ¿qué tal?' }] } }],
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const audio = new Blob([new Uint8Array([72, 105])], {
      type: 'audio/webm;codecs=opus',
    });

    const transcript = await service.transcribeAudio(audio, 'pt-BR');

    expect(transcript).toBe('Hola, ¿qué tal?');
    expect(fetchMock).toHaveBeenCalledOnce();
    const [, requestInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(requestInit.body as string) as {
      contents: Array<{
        parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>;
      }>;
    };
    expect(body.contents[0].parts[0].text).toContain('español');
    expect(body.contents[0].parts[0].text).toContain('No traduzcas al portugués');
    expect(body.contents[0].parts[0].text).toContain('ni asumas que el audio está en pt-BR');
    expect(body.contents[0].parts[1].inlineData).toEqual({
      mimeType: 'audio/webm',
      data: btoa('Hi'),
    });
  });

  it('rechaza grabaciones vacías sin llamar a Gemini', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      service.transcribeAudio(new Blob([], { type: 'audio/webm' }), 'pt-BR'),
    ).rejects.toThrow(/vacía/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('lanza error cuando la API key no está configurada', async () => {
    (environment.gemini as { apiKey: string }).apiKey = '';
    // Se necesita una instancia nueva que lea la key vacía.
    const freshService = new GeminiService();

    await expect(freshService.generateReply(HISTORY)).rejects.toThrow(/no configurada/i);
  });

  it('lanza error cuando la respuesta HTTP no es ok', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(mockFetchResponse({ error: 'boom' }, { ok: false, status: 400 })),
    );

    await expect(service.generateReply(HISTORY)).rejects.toThrow(/400/);
  });

  it('lanza error cuando Gemini bloquea la respuesta', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(mockFetchResponse({ promptFeedback: { blockReason: 'SAFETY' } })),
    );

    await expect(service.generateReply(HISTORY)).rejects.toThrow(/SAFETY/);
  });
});
