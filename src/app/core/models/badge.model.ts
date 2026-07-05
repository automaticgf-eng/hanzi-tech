export type BadgeMetric =
  | 'completedLessons'
  | 'xp'
  | 'streak'
  | 'wordsLearned'
  | 'accuracy'
  | 'perfectLesson';

export type BadgeTheme =
  | 'green'
  | 'blue'
  | 'orange'
  | 'purple'
  | 'gold'
  | 'red';

export interface BadgeDefinition {
  id: string;
  name: string;
  chineseName: string;
  description: string;
  icon: string;
  metric: BadgeMetric;
  target: number;
  unit: string;
  theme: BadgeTheme;
  minimumAnswers?: number;
  order: number;
}

export interface UserBadge {
  unlocked: true;
  unlockedAt: number;
}

export interface UserBadges {
  [badgeId: string]: UserBadge;
}
