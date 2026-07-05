import {
  UserBadges,
} from './badge.model';

export type UserProvider =
  | 'password'
  | 'google';

export type LessonStatus =
  | 'in-progress'
  | 'completed'
  | 'failed';

export interface UserProgress {
  lives: number;
  coins: number;
  xp: number;
  streak: number;

  dailyXp: number;
  dailyGoal: number;

  completedLessons: number;
  wordsLearned: number;
  accuracy: number;

  totalCorrectAnswers?: number;
  totalAnsweredExercises?: number;

  /**
   * Marca de tiempo en milisegundos para recuperar
   * la siguiente vida gratuita.
   *
   * 0 o ausencia significa que no hay contador activo.
   */
  nextLifeAt?: number;

  dailyDate?: string;
  lastStudyDate?: string;

  lastCourseId?: string;
  lastLessonId?: string;
}

export interface LessonProgress {
  status: LessonStatus;

  attempts: number;
  bestScore: number;
  lastScore: number;

  correctAnswers: number;
  answeredExercises: number;
  totalExercises: number;

  completedAt: number;
  lastPlayedAt: number;

  xpEarned: number;
  coinsEarned: number;

  lastAttemptId: string;
  lastAttemptRewarded: boolean;
}

export interface LearningProgress {
  [courseId: string]: {
    [lessonId: string]: LessonProgress;
  };
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photoURL: string;

  provider: UserProvider;
  avatarId: string;
  role: 'student';

  createdAt: number;
  lastLoginAt: number;

  progress: UserProgress;
  learningProgress?: LearningProgress;
  badges?: UserBadges;
}
