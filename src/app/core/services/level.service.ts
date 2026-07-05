import { Injectable } from '@angular/core';

export interface LevelInfo {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  earnedInLevel: number;
  requiredForNextLevel: number;
  progress: number;
  percentage: number;
}

@Injectable({
  providedIn: 'root',
})
export class LevelService {
  private readonly xpPerLevel = 100;

  calculate(totalXp: number): LevelInfo {
    const safeXp = Math.max(0, totalXp);
    const level = Math.floor(safeXp / this.xpPerLevel) + 1;
    const currentLevelXp = (level - 1) * this.xpPerLevel;
    const nextLevelXp = level * this.xpPerLevel;
    const earnedInLevel = safeXp - currentLevelXp;
    const progress = Math.min(earnedInLevel / this.xpPerLevel, 1);

    return {
      level,
      currentLevelXp,
      nextLevelXp,
      earnedInLevel,
      requiredForNextLevel: this.xpPerLevel,
      progress,
      percentage: Math.round(progress * 100),
    };
  }
}
