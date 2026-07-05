import {
  Injectable,
  inject,
} from '@angular/core';

import {
  get,
  ref,
  runTransaction,
  update,
} from 'firebase/database';

import {
  firebaseDatabase,
} from '../firebase/firebase.config';

import {
  BadgeService,
} from './badge.service';

import {
  Lesson,
} from '../models/course.model';

import {
  LessonProgress,
  UserProfile,
  UserProgress,
} from '../models/user-profile.model';

export interface LessonAttemptResult {
  completed: boolean;
  rewardGranted: boolean;

  score: number;
  correctAnswers: number;
  answeredExercises: number;
  totalExercises: number;

  xpAwarded: number;
  coinsAwarded: number;

  lives: number;
  coins: number;
  xp: number;

  unlockedBadgeIds: string[];
}

export interface RestoreLivesResult {
  restored: boolean;
  lives: number;
  coins: number;
  nextLifeAt: number;

  reason:
    | 'restored'
    | 'already-full'
    | 'insufficient-coins'
    | 'profile-not-found';
}

export interface LifeRecoveryResult {
  lives: number;
  recoveredLives: number;
  nextLifeAt: number;
}

interface CalculatedLifeRecovery {
  lives: number;
  recoveredLives: number;
  nextLifeAt: number;
  changed: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class ProgressService {
  readonly maximumLives = 5;
  readonly lifeRestoreCost = 20;

  /**
   * Una vida gratuita cada 30 minutos.
   */
  readonly lifeRecoveryMinutes = 30;

  readonly lifeRecoveryIntervalMs =
    this.lifeRecoveryMinutes *
    60 *
    1000;

  private readonly database =
    firebaseDatabase;

  private readonly badgeService =
    inject(BadgeService);

  /**
   * Actualiza las vidas según nextLifeAt.
   *
   * Este método permite recuperar vidas aunque la aplicación
   * haya estado cerrada. Al volver, calcula cuántos intervalos
   * de 30 minutos ya transcurrieron.
   */
  async synchronizeLifeRecovery(
    uid: string
  ): Promise<LifeRecoveryResult> {
    const progressReference = ref(
      this.database,
      `users/${uid}/progress`
    );

    const snapshot =
      await get(
        progressReference
      );

    if (!snapshot.exists()) {
      return {
        lives: 0,
        recoveredLives: 0,
        nextLifeAt: 0,
      };
    }

    const progress =
      snapshot.val() as
        UserProgress;

    const calculated =
      this.calculateLifeRecovery(
        progress,
        Date.now()
      );

    if (calculated.changed) {
      await update(
        progressReference,
        {
          lives:
            calculated.lives,
          nextLifeAt:
            calculated.nextLifeAt,
        }
      );
    }

    return {
      lives:
        calculated.lives,

      recoveredLives:
        calculated.recoveredLives,

      nextLifeAt:
        calculated.nextLifeAt,
    };
  }

  /**
   * Resta una vida y activa el contador gratuito.
   */
  async consumeLife(
    uid: string
  ): Promise<number> {
    const progressReference = ref(
      this.database,
      `users/${uid}/progress`
    );

    const snapshot =
      await get(
        progressReference
      );

    if (!snapshot.exists()) {
      throw new Error(
        'No existe el progreso del usuario.'
      );
    }

    const currentProgress =
      snapshot.val() as
        UserProgress;

    const now = Date.now();

    const calculated =
      this.calculateLifeRecovery(
        currentProgress,
        now
      );

    const livesAfterLoss =
      Math.max(
        0,
        calculated.lives - 1
      );

    let nextLifeAt =
      calculated.nextLifeAt;

    if (
      livesAfterLoss <
        this.maximumLives &&
      nextLifeAt <= 0
    ) {
      nextLifeAt =
        now +
        this.lifeRecoveryIntervalMs;
    }

    await update(
      progressReference,
      {
        lives:
          livesAfterLoss,
        nextLifeAt,
      }
    );

    return livesAfterLoss;
  }

  /**
   * Recupera las cinco vidas pagando monedas.
   *
   * Antes de comprar, sincroniza cualquier vida gratuita
   * que ya se haya ganado.
   */
  async restoreLivesWithCoins(
    uid: string
  ): Promise<RestoreLivesResult> {
    await this
      .synchronizeLifeRecovery(
        uid
      );

    const progressReference = ref(
      this.database,
      `users/${uid}/progress`
    );

    const initialSnapshot =
      await get(
        progressReference
      );

    if (!initialSnapshot.exists()) {
      return {
        restored: false,
        lives: 0,
        coins: 0,
        nextLifeAt: 0,
        reason:
          'profile-not-found',
      };
    }

    const initialProgress =
      initialSnapshot.val() as
        UserProgress;

    const result =
      await runTransaction(
        progressReference,
        (
          currentProgress:
            | UserProgress
            | null
        ) => {
          const progress =
            currentProgress ??
            initialProgress;

          const lives =
            this.clampLives(
              progress.lives
            );

          const coins =
            this.toNumber(
              progress.coins,
              0
            );

          if (
            lives >=
              this.maximumLives ||
            coins <
              this.lifeRestoreCost
          ) {
            return;
          }

          return {
            ...progress,

            lives:
              this.maximumLives,

            coins:
              coins -
              this.lifeRestoreCost,

            nextLifeAt: 0,
          };
        }
      );

    if (result.committed) {
      const progress =
        result.snapshot.val() as
          UserProgress;

      return {
        restored: true,

        lives:
          this.clampLives(
            progress.lives
          ),

        coins:
          this.toNumber(
            progress.coins,
            0
          ),

        nextLifeAt:
          this.toNumber(
            progress.nextLifeAt,
            0
          ),

        reason: 'restored',
      };
    }

    const snapshot =
      await get(
        progressReference
      );

    if (!snapshot.exists()) {
      return {
        restored: false,
        lives: 0,
        coins: 0,
        nextLifeAt: 0,
        reason:
          'profile-not-found',
      };
    }

    const progress =
      snapshot.val() as
        UserProgress;

    const lives =
      this.clampLives(
        progress.lives
      );

    const coins =
      this.toNumber(
        progress.coins,
        0
      );

    return {
      restored: false,
      lives,
      coins,

      nextLifeAt:
        this.toNumber(
          progress.nextLifeAt,
          0
        ),

      reason:
        lives >=
        this.maximumLives
          ? 'already-full'
          : 'insufficient-coins',
    };
  }

  async finalizeLessonAttempt(
    uid: string,
    courseId: string,
    lesson: Lesson,
    correctAnswers: number,
    answeredExercises: number,
    completed: boolean
  ): Promise<LessonAttemptResult> {
    const userReference = ref(
      this.database,
      `users/${uid}`
    );

    const now = Date.now();

    const today =
      this.getDateKey(
        new Date(now)
      );

    const yesterday =
      this.getDateKey(
        new Date(
          now -
          24 * 60 * 60 * 1000
        )
      );

    const attemptId =
      `${now}-` +
      Math.random()
        .toString(36)
        .slice(2, 10);

    const totalExercises =
      lesson.exercises.length;

    const safeAnswered =
      Math.min(
        Math.max(
          answeredExercises,
          0
        ),
        totalExercises
      );

    const safeCorrect =
      Math.min(
        Math.max(
          correctAnswers,
          0
        ),
        safeAnswered
      );

    const score =
      totalExercises > 0
        ? Math.round(
            (
              safeCorrect /
              totalExercises
            ) * 100
          )
        : 0;

    const transactionResult =
      await runTransaction(
        userReference,
        (
          currentUser:
            | UserProfile
            | null
        ) => {
          if (!currentUser) {
            return;
          }

          const recoveredLives =
            this.calculateLifeRecovery(
              currentUser.progress,
              now
            );

          const currentProgress:
            UserProgress = {
            ...currentUser.progress,

            lives:
              recoveredLives.lives,

            nextLifeAt:
              recoveredLives
                .nextLifeAt,
          };

          const currentLearning =
            currentUser
              .learningProgress ?? {};

          const currentCourse =
            currentLearning[
              courseId
            ] ?? {};

          const previousLesson =
            currentCourse[
              lesson.id
            ];

          const wasAlreadyCompleted =
            previousLesson
              ?.status ===
            'completed';

          const firstCompletion =
            completed &&
            !wasAlreadyCompleted;

          const previousCorrectTotal =
            this.toNumber(
              currentProgress
                .totalCorrectAnswers,
              0
            );

          const previousAnsweredTotal =
            this.toNumber(
              currentProgress
                .totalAnsweredExercises,
              0
            );

          const newCorrectTotal =
            previousCorrectTotal +
            safeCorrect;

          const newAnsweredTotal =
            previousAnsweredTotal +
            safeAnswered;

          const newAccuracy =
            newAnsweredTotal > 0
              ? Math.round(
                  (
                    newCorrectTotal /
                    newAnsweredTotal
                  ) * 100
                )
              : 0;

          let dailyXp =
            currentProgress
              .dailyDate === today
              ? this.toNumber(
                  currentProgress
                    .dailyXp,
                  0
                )
              : 0;

          let streak =
            this.toNumber(
              currentProgress.streak,
              0
            );

          let lastStudyDate =
            currentProgress
              .lastStudyDate ?? '';

          if (firstCompletion) {
            dailyXp +=
              lesson.xpReward;

            if (
              lastStudyDate === today
            ) {
              // La racha ya fue contada hoy.
            } else if (
              lastStudyDate ===
              yesterday
            ) {
              streak += 1;
            } else {
              streak = 1;
            }

            lastStudyDate = today;
          }

          const updatedProgress:
            UserProgress = {
            ...currentProgress,

            xp:
              this.toNumber(
                currentProgress.xp,
                0
              ) +
              (
                firstCompletion
                  ? lesson.xpReward
                  : 0
              ),

            coins:
              this.toNumber(
                currentProgress.coins,
                0
              ) +
              (
                firstCompletion
                  ? lesson.coinReward
                  : 0
              ),

            streak,

            dailyXp,
            dailyDate: today,
            lastStudyDate,

            completedLessons:
              this.toNumber(
                currentProgress
                  .completedLessons,
                0
              ) +
              (
                firstCompletion
                  ? 1
                  : 0
              ),

            wordsLearned:
              this.toNumber(
                currentProgress
                  .wordsLearned,
                0
              ) +
              (
                firstCompletion
                  ? lesson
                      .vocabulary
                      .length
                  : 0
              ),

            accuracy:
              newAccuracy,

            totalCorrectAnswers:
              newCorrectTotal,

            totalAnsweredExercises:
              newAnsweredTotal,

            lastCourseId:
              courseId,

            lastLessonId:
              lesson.id,
          };

          const updatedLesson:
            LessonProgress = {
            status:
              wasAlreadyCompleted ||
              completed
                ? 'completed'
                : 'failed',

            attempts:
              this.toNumber(
                previousLesson
                  ?.attempts,
                0
              ) + 1,

            bestScore:
              Math.max(
                this.toNumber(
                  previousLesson
                    ?.bestScore,
                  0
                ),
                score
              ),

            lastScore: score,

            correctAnswers:
              safeCorrect,

            answeredExercises:
              safeAnswered,

            totalExercises,

            completedAt:
              firstCompletion
                ? now
                : this.toNumber(
                    previousLesson
                      ?.completedAt,
                    0
                  ),

            lastPlayedAt: now,

            xpEarned:
              this.toNumber(
                previousLesson
                  ?.xpEarned,
                0
              ) +
              (
                firstCompletion
                  ? lesson.xpReward
                  : 0
              ),

            coinsEarned:
              this.toNumber(
                previousLesson
                  ?.coinsEarned,
                0
              ) +
              (
                firstCompletion
                  ? lesson.coinReward
                  : 0
              ),

            lastAttemptId:
              attemptId,

            lastAttemptRewarded:
              firstCompletion,
          };

          return {
            ...currentUser,

            progress:
              updatedProgress,

            learningProgress: {
              ...currentLearning,

              [courseId]: {
                ...currentCourse,

                [lesson.id]:
                  updatedLesson,
              },
            },
          };
        }
      );

    if (!transactionResult.committed) {
      throw new Error(
        'No se pudo guardar el progreso de la lección.'
      );
    }

    const updatedUser =
      transactionResult
        .snapshot
        .val() as UserProfile;

    const updatedLesson =
      updatedUser
        .learningProgress
        ?.[courseId]
        ?.[lesson.id];

    const rewardGranted =
      updatedLesson
        ?.lastAttemptId ===
        attemptId &&
      updatedLesson
        ?.lastAttemptRewarded ===
        true;

    let unlockedBadgeIds:
      string[] = [];

    try {
      unlockedBadgeIds =
        await this.badgeService
          .evaluateAndUnlock(uid);
    } catch (error) {
      console.error(
        'No se pudieron evaluar las insignias:',
        error
      );
    }

    return {
      completed,
      rewardGranted,
      unlockedBadgeIds,

      score,

      correctAnswers:
        safeCorrect,

      answeredExercises:
        safeAnswered,

      totalExercises,

      xpAwarded:
        rewardGranted
          ? lesson.xpReward
          : 0,

      coinsAwarded:
        rewardGranted
          ? lesson.coinReward
          : 0,

      lives:
        this.clampLives(
          updatedUser
            .progress
            .lives
        ),

      coins:
        this.toNumber(
          updatedUser
            .progress
            .coins,
          0
        ),

      xp:
        this.toNumber(
          updatedUser
            .progress
            .xp,
          0
        ),
    };
  }

  /**
   * Devuelve un texto como 29:59.
   */
  getLifeCountdownText(
    lives: number,
    nextLifeAt: number,
    now = Date.now()
  ): string {
    if (
      lives >= this.maximumLives
    ) {
      return '';
    }

    if (nextLifeAt <= 0) {
      return '';
    }

    const remaining =
      Math.max(
        0,
        nextLifeAt - now
      );

    if (remaining <= 0) {
      return '00:00';
    }

    const totalSeconds =
      Math.ceil(
        remaining / 1000
      );

    const minutes =
      Math.floor(
        totalSeconds / 60
      );

    const seconds =
      totalSeconds % 60;

    return (
      `${String(minutes).padStart(2, '0')}:` +
      `${String(seconds).padStart(2, '0')}`
    );
  }

  private calculateLifeRecovery(
    progress: UserProgress,
    now: number
  ): CalculatedLifeRecovery {
    const originalLives =
      this.clampLives(
        progress.lives
      );

    const originalNextLifeAt =
      Math.max(
        0,
        this.toNumber(
          progress.nextLifeAt,
          0
        )
      );

    if (
      originalLives >=
      this.maximumLives
    ) {
      return {
        lives:
          this.maximumLives,

        recoveredLives: 0,

        nextLifeAt: 0,

        changed:
          originalLives !==
            this.maximumLives ||
          originalNextLifeAt !== 0,
      };
    }

    if (
      originalNextLifeAt <= 0
    ) {
      return {
        lives:
          originalLives,

        recoveredLives: 0,

        nextLifeAt:
          now +
          this
            .lifeRecoveryIntervalMs,

        changed: true,
      };
    }

    if (
      now <
      originalNextLifeAt
    ) {
      return {
        lives:
          originalLives,

        recoveredLives: 0,

        nextLifeAt:
          originalNextLifeAt,

        changed: false,
      };
    }

    const elapsedIntervals =
      Math.floor(
        (
          now -
          originalNextLifeAt
        ) /
        this
          .lifeRecoveryIntervalMs
      ) + 1;

    const recoveredLives =
      Math.min(
        elapsedIntervals,
        this.maximumLives -
          originalLives
      );

    const lives =
      Math.min(
        this.maximumLives,
        originalLives +
          recoveredLives
      );

    const nextLifeAt =
      lives >=
      this.maximumLives
        ? 0
        : (
            originalNextLifeAt +
            recoveredLives *
              this
                .lifeRecoveryIntervalMs
          );

    return {
      lives,
      recoveredLives,
      nextLifeAt,

      changed:
        lives !== originalLives ||
        nextLifeAt !==
          originalNextLifeAt,
    };
  }

  private clampLives(
    value: unknown
  ): number {
    return Math.min(
      this.maximumLives,
      Math.max(
        0,
        this.toNumber(
          value,
          this.maximumLives
        )
      )
    );
  }

  private toNumber(
    value: unknown,
    fallback: number
  ): number {
    return (
      typeof value === 'number' &&
      Number.isFinite(value)
    )
      ? value
      : fallback;
  }

  private getDateKey(
    date: Date
  ): string {
    const year =
      date.getFullYear();

    const month =
      String(
        date.getMonth() + 1
      ).padStart(2, '0');

    const day =
      String(
        date.getDate()
      ).padStart(2, '0');

    return (
      `${year}-${month}-${day}`
    );
  }
}
