import { computed, Injectable, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

import {
  getLessonById,
  getLessonsForLevel,
  LEARNING_LEVELS,
  type LearningLevel,
} from './learning-curriculum';

const STORAGE_KEY = 'fala-comigo.learning-plan.v1';
const SCHEMA_VERSION = 1;

interface LearningProgress {
  readonly schemaVersion: number;
  readonly currentLevel: LearningLevel;
  readonly activeLessonId: string | null;
  readonly completedLessonIds: readonly string[];
}

const INITIAL_PROGRESS: LearningProgress = {
  schemaVersion: SCHEMA_VERSION,
  currentLevel: 'A2',
  activeLessonId: null,
  completedLessonIds: [],
};

function isLearningLevel(value: unknown): value is LearningLevel {
  return typeof value === 'string' && LEARNING_LEVELS.includes(value as LearningLevel);
}

function parseProgress(value: string): LearningProgress {
  const parsed: unknown = JSON.parse(value);
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('schemaVersion' in parsed) ||
    !('currentLevel' in parsed) ||
    !('activeLessonId' in parsed) ||
    !('completedLessonIds' in parsed)
  ) {
    throw new Error('Los datos guardados del plan de estudio no tienen un formato válido.');
  }

  const record = parsed as Record<string, unknown>;
  if (
    record['schemaVersion'] !== SCHEMA_VERSION ||
    !isLearningLevel(record['currentLevel']) ||
    (record['activeLessonId'] !== null && typeof record['activeLessonId'] !== 'string') ||
    !Array.isArray(record['completedLessonIds']) ||
    !record['completedLessonIds'].every((lessonId) => typeof lessonId === 'string')
  ) {
    throw new Error('El plan guardado no es compatible con esta versión de la app.');
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    currentLevel: record['currentLevel'],
    activeLessonId: record['activeLessonId'],
    completedLessonIds: record['completedLessonIds'],
  };
}

@Injectable({ providedIn: 'root' })
export class LearningPlanStore {
  private readonly _progress = signal<LearningProgress>(INITIAL_PROGRESS);
  private readonly _ready = signal(false);
  private readonly _storageError = signal<string | null>(null);
  private readonly readyPromise = this.load();

  readonly progress = this._progress.asReadonly();
  readonly ready = this._ready.asReadonly();
  readonly storageError = this._storageError.asReadonly();
  readonly currentLevel = computed(() => this._progress().currentLevel);
  readonly activeLesson = computed(() => getLessonById(this._progress().activeLessonId));
  readonly currentLessons = computed(() => getLessonsForLevel(this.currentLevel()));
  readonly requiredLessons = computed(() =>
    this.currentLessons().filter((lesson) => lesson.required),
  );
  readonly completedRequiredCount = computed(
    () =>
      this.requiredLessons().filter((lesson) =>
        this._progress().completedLessonIds.includes(lesson.id),
      ).length,
  );
  readonly canAdvance = computed(() => {
    const nextLevel = this.nextLevel();
    return (
      nextLevel !== null &&
      this.requiredLessons().length > 0 &&
      this.completedRequiredCount() === this.requiredLessons().length
    );
  });

  async initialize(): Promise<void> {
    await this.readyPromise;
  }

  private async load(): Promise<void> {
    try {
      const { value } = await Preferences.get({ key: STORAGE_KEY });
      if (value) {
        this._progress.set(parseProgress(value));
      }
    } catch (cause) {
      this._storageError.set(
        cause instanceof Error
          ? cause.message
          : 'No se pudo leer el progreso guardado en este dispositivo.',
      );
    } finally {
      this._ready.set(true);
    }
  }

  nextLevel(level: LearningLevel = this.currentLevel()): LearningLevel | null {
    const index = LEARNING_LEVELS.indexOf(level);
    return LEARNING_LEVELS[index + 1] ?? null;
  }

  lessonsFor(level: LearningLevel) {
    return getLessonsForLevel(level);
  }

  isCompleted(lessonId: string): boolean {
    return this._progress().completedLessonIds.includes(lessonId);
  }

  async activateLesson(lessonId: string): Promise<boolean> {
    const lesson = getLessonById(lessonId);
    if (
      !lesson ||
      LEARNING_LEVELS.indexOf(lesson.level) > LEARNING_LEVELS.indexOf(this.currentLevel())
    ) {
      return false;
    }

    return this.save({
      ...this._progress(),
      activeLessonId: lessonId,
    });
  }

  async markCompleted(lessonId: string, completed: boolean): Promise<boolean> {
    const lesson = getLessonById(lessonId);
    if (
      !lesson ||
      LEARNING_LEVELS.indexOf(lesson.level) > LEARNING_LEVELS.indexOf(this.currentLevel())
    ) {
      return false;
    }

    const completedLessonIds = new Set(this._progress().completedLessonIds);
    if (completed) {
      completedLessonIds.add(lessonId);
    } else {
      completedLessonIds.delete(lessonId);
    }

    return this.save({
      ...this._progress(),
      completedLessonIds: [...completedLessonIds],
    });
  }

  async advanceLevel(): Promise<boolean> {
    if (!this.canAdvance()) {
      return false;
    }

    const nextLevel = this.nextLevel();
    if (!nextLevel) {
      return false;
    }

    return this.save({
      ...this._progress(),
      currentLevel: nextLevel,
      activeLessonId: null,
    });
  }

  chatContext(): string {
    const progress = this._progress();
    const completedLessons = progress.completedLessonIds
      .map((lessonId) => getLessonById(lessonId))
      .filter((lesson) => lesson !== undefined)
      .slice(-8);
    const activeLesson = getLessonById(progress.activeLessonId);

    return [
      `Nível atual de estudo: ${progress.currentLevel}.`,
      completedLessons.length
        ? `Aulas concluídas: ${completedLessons
            .map(
              (lesson) =>
                `${lesson.title} — ${lesson.objective} Expressões: ${lesson.usefulPhrases.join('; ')}`,
            )
            .join(' | ')}.`
        : 'Ainda não há aulas marcadas como concluídas.',
      activeLesson
        ? `Aula selecionada para prática: ${activeLesson.title}. Situação: ${activeLesson.situation} Objetivo: ${activeLesson.objective} Frases úteis: ${activeLesson.usefulPhrases.join('; ')} Instrução da simulação: ${activeLesson.practicePrompt}`
        : 'Não há uma aula selecionada; mantenha a conversa livre.',
      'Use este contexto para conectar explicações ao que a pessoa já estudou quando for útil. Não limite os assuntos nem o número ou tamanho das respostas. Responda a perguntas livres também.',
    ].join('\n');
  }

  private async save(nextProgress: LearningProgress): Promise<boolean> {
    await this.readyPromise;
    if (this._storageError()) {
      return false;
    }

    try {
      await Preferences.set({ key: STORAGE_KEY, value: JSON.stringify(nextProgress) });
      this._progress.set(nextProgress);
      return true;
    } catch (cause) {
      this._storageError.set(
        cause instanceof Error
          ? cause.message
          : 'No se pudo guardar el progreso en este dispositivo.',
      );
      return false;
    }
  }
}
