import {
  Injectable,
} from '@angular/core';
import {
  get,
  ref,
  update,
} from 'firebase/database';
import {
  firebaseDatabase,
} from '../firebase/firebase.config';
import {
  BADGE_CATALOG,
} from '../config/badge.catalog';
import {
  BadgeDefinition,
} from '../models/badge.model';
import {
  UserProfile,
} from '../models/user-profile.model';

@Injectable({
  providedIn: 'root',
})
export class BadgeService {
  private readonly database =
    firebaseDatabase;

  getBadges(): BadgeDefinition[] {
    return BADGE_CATALOG
      .map((badge) => ({ ...badge }))
      .sort((a, b) => a.order - b.order);
  }

  getBadge(
    badgeId: string
  ): BadgeDefinition | null {
    return (
      BADGE_CATALOG.find(
        (badge) => badge.id === badgeId
      ) ?? null
    );
  }

  isUnlocked(
    profile: UserProfile | null,
    badgeId: string
  ): boolean {
    return (
      profile?.badges?.[badgeId]
        ?.unlocked === true
    );
  }

  getUnlockedCount(
    profile: UserProfile | null
  ): number {
    if (!profile?.badges) {
      return 0;
    }

    let count = 0;

    for (const badgeId of Object.keys(
      profile.badges
    )) {
      if (
        profile.badges[badgeId]
          ?.unlocked === true
      ) {
        count += 1;
      }
    }

    return count;
  }

  getCurrentValue(
    badge: BadgeDefinition,
    profile: UserProfile | null
  ): number {
    if (!profile) {
      return 0;
    }

    switch (badge.metric) {
      case 'completedLessons':
        return (
          profile.progress
            .completedLessons ?? 0
        );

      case 'xp':
        return profile.progress.xp ?? 0;

      case 'streak':
        return (
          profile.progress.streak ?? 0
        );

      case 'wordsLearned':
        return (
          profile.progress
            .wordsLearned ?? 0
        );

      case 'accuracy':
        return (
          profile.progress.accuracy ?? 0
        );

      case 'perfectLesson':
        return this.getBestLessonScore(
          profile
        );

      default:
        return 0;
    }
  }

  getProgress(
    badge: BadgeDefinition,
    profile: UserProfile | null
  ): number {
    return Math.min(
      this.getCurrentValue(
        badge,
        profile
      ) / badge.target,
      1
    );
  }

  getStatusText(
    badge: BadgeDefinition,
    profile: UserProfile | null
  ): string {
    if (
      this.isUnlocked(
        profile,
        badge.id
      )
    ) {
      return 'Desbloqueada';
    }

    if (
      badge.minimumAnswers &&
      (
        profile?.progress
          .totalAnsweredExercises ?? 0
      ) < badge.minimumAnswers
    ) {
      return (
        `${profile?.progress.totalAnsweredExercises ?? 0}` +
        `/${badge.minimumAnswers} ejercicios respondidos`
      );
    }

    const value = Math.min(
      this.getCurrentValue(
        badge,
        profile
      ),
      badge.target
    );

    return `${value}/${badge.target} ${badge.unit}`;
  }

  async evaluateAndUnlock(
    uid: string
  ): Promise<string[]> {
    const userReference = ref(
      this.database,
      `users/${uid}`
    );

    const snapshot = await get(
      userReference
    );

    if (!snapshot.exists()) {
      return [];
    }

    const profile =
      snapshot.val() as UserProfile;

    const updates:
      Record<string, unknown> = {};

    const unlockedBadgeIds:
      string[] = [];

    const now = Date.now();

    for (const badge of BADGE_CATALOG) {
      if (
        this.isUnlocked(
          profile,
          badge.id
        )
      ) {
        continue;
      }

      if (
        !this.meetsRequirement(
          badge,
          profile
        )
      ) {
        continue;
      }

      updates[badge.id] = {
        unlocked: true,
        unlockedAt: now,
      };

      unlockedBadgeIds.push(
        badge.id
      );
    }

    if (
      unlockedBadgeIds.length > 0
    ) {
      await update(
        ref(
          this.database,
          `users/${uid}/badges`
        ),
        updates
      );
    }

    return unlockedBadgeIds;
  }

  private meetsRequirement(
    badge: BadgeDefinition,
    profile: UserProfile
  ): boolean {
    if (
      badge.minimumAnswers &&
      (
        profile.progress
          .totalAnsweredExercises ?? 0
      ) < badge.minimumAnswers
    ) {
      return false;
    }

    return (
      this.getCurrentValue(
        badge,
        profile
      ) >= badge.target
    );
  }

  private getBestLessonScore(
    profile: UserProfile
  ): number {
    const learningProgress =
      profile.learningProgress;

    if (!learningProgress) {
      return 0;
    }

    let bestScore = 0;

    for (const courseId of Object.keys(
      learningProgress
    )) {
      const course =
        learningProgress[courseId];

      for (const lessonId of Object.keys(
        course
      )) {
        bestScore = Math.max(
          bestScore,
          course[lessonId]
            ?.bestScore ?? 0
        );
      }
    }

    return bestScore;
  }
}
