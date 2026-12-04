import { ChangeDetectionStrategy, Component, computed, output, signal } from '@angular/core';

import {
  getLessonById,
  LEARNING_LEVELS,
  type LearningLevel,
  type LearningLesson,
} from '../../core/learning-plan/learning-curriculum';
import { LearningPlanStore } from '../../core/learning-plan/learning-plan.store';

@Component({
  selector: 'app-learning-plan',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './learning-plan.html',
})
export class LearningPlan {
  readonly practiceLesson = output<LearningLesson>();
  protected readonly levels = LEARNING_LEVELS;
  private readonly selectedLevelOverride = signal<LearningLevel | null>(null);
  protected readonly selectedLevel = computed(
    () => this.selectedLevelOverride() ?? this.store.currentLevel(),
  );

  constructor(protected readonly store: LearningPlanStore) {}

  protected lessonsFor(level: LearningLevel) {
    return this.store.lessonsFor(level);
  }

  protected isCompleted(lessonId: string): boolean {
    return this.store.isCompleted(lessonId);
  }

  protected async chooseLesson(lessonId: string): Promise<void> {
    const lesson = getLessonById(lessonId);
    if (lesson && (await this.store.activateLesson(lessonId))) {
      this.practiceLesson.emit(lesson);
    }
  }

  protected async toggleCompleted(lessonId: string): Promise<void> {
    await this.store.markCompleted(lessonId, !this.store.isCompleted(lessonId));
  }

  protected async advance(): Promise<void> {
    if (await this.store.advanceLevel()) {
      this.selectedLevelOverride.set(null);
    }
  }

  protected selectLevel(level: LearningLevel): void {
    this.selectedLevelOverride.set(level);
  }
}
