import { Preferences } from '@capacitor/preferences';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LEARNING_LEVELS } from './learning-curriculum';
import { LearningPlanStore } from './learning-plan.store';

vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: vi.fn(),
    set: vi.fn(),
  },
}));

describe('LearningPlanStore', () => {
  let storedValue: string | null;
  let store: LearningPlanStore;

  beforeEach(async () => {
    storedValue = null;
    vi.mocked(Preferences.get).mockImplementation(async () => ({ value: storedValue }));
    vi.mocked(Preferences.set).mockImplementation(async ({ value }) => {
      storedValue = value;
    });
    store = new LearningPlanStore();
    await store.initialize();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts in A2 and only offers a level change after required lessons are completed', async () => {
    expect(store.currentLevel()).toBe('A2');
    expect(store.canAdvance()).toBe(false);
    expect(await store.advanceLevel()).toBe(false);

    for (const lesson of store.requiredLessons()) {
      await store.markCompleted(lesson.id, true);
    }

    expect(store.canAdvance()).toBe(true);
    expect(store.currentLevel()).toBe('A2');
  });

  it('persists progress and changes level only after the learner chooses to advance', async () => {
    for (const lesson of store.requiredLessons()) {
      await store.markCompleted(lesson.id, true);
    }

    expect(await store.advanceLevel()).toBe(true);
    expect(store.currentLevel()).toBe('B1');

    const restoredStore = new LearningPlanStore();
    await restoredStore.initialize();

    expect(restoredStore.currentLevel()).toBe('B1');
    expect(restoredStore.isCompleted('a2-work-routine')).toBe(true);
    expect(LEARNING_LEVELS).toContain(restoredStore.currentLevel());
  });

  it('keeps lesson material available in chat context without restricting free questions', async () => {
    await store.markCompleted('a2-change-plans', true);
    await store.activateLesson('a2-service-problem');

    const context = store.chatContext();

    expect(context).toContain('Cambiar un plan');
    expect(context).toContain('Resolver un problema con un pedido');
    expect(context).toContain('Faça o papel de atendente');
    expect(context).toContain('Não limite os assuntos');
    expect(context).toContain('número ou tamanho das respostas');
  });

  it('reports device storage failures instead of pretending progress was saved', async () => {
    vi.mocked(Preferences.set).mockRejectedValueOnce(new Error('storage unavailable'));

    expect(await store.markCompleted('a2-work-routine', true)).toBe(false);
    expect(store.isCompleted('a2-work-routine')).toBe(false);
    expect(store.storageError()).toBe('storage unavailable');
  });
});
