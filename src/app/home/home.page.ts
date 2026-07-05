import {
  Component,
  OnDestroy,
  OnInit,
  inject,
} from '@angular/core';

import {
  IonButton,
  IonCard,
  IonCardContent,
  IonChip,
  IonContent,
  IonIcon,
  IonLabel,
  IonProgressBar,
} from '@ionic/angular/standalone';

import {
  NavController,
} from '@ionic/angular';

import {
  ProgressHeaderComponent,
} from '../shared/components/progress-header/progress-header.component';

import {
  AuthService,
} from '../core/services/auth.service';

import {
  UserService,
} from '../core/services/user.service';

import {
  AvatarService,
} from '../core/services/avatar.service';

import {
  CourseService,
} from '../core/services/course.service';

import {
  ProgressService,
} from '../core/services/progress.service';

import {
  LearningCourse,
  Lesson,
} from '../core/models/course.model';

import {
  UserProfile,
} from '../core/models/user-profile.model';

@Component({
  selector: 'app-home',
  standalone: true,
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    ProgressHeaderComponent,
    IonButton,
    IonCard,
    IonCardContent,
    IonChip,
    IonContent,
    IonIcon,
    IonLabel,
    IonProgressBar,
  ],
})
export class HomePage
  implements OnInit, OnDestroy {
  private readonly navController =
    inject(NavController);

  private readonly authService =
    inject(AuthService);

  private readonly userService =
    inject(UserService);

  private readonly avatarService =
    inject(AvatarService);

  private readonly courseService =
    inject(CourseService);

  private readonly progressService =
    inject(ProgressService);

  userName = 'Estudiante';
  avatarUrl = '';

  lives = 5;
  nextLifeAt = 0;

  coins = 0;
  xp = 0;
  streak = 0;

  currentTime =
    Date.now();

  dailyXp = 0;
  dailyGoal = 50;

  completedLessons = 0;
  wordsLearned = 0;
  accuracy = 0;

  totalCourseLessons = 0;
  completedCourseLessons = 0;

  nextLessonNumber = 1;
  nextLessonTitle =
    'Comienza tu primera lección';
  nextLessonChineseTitle =
    '开始学习';

  courseCompleted = false;

  private nextLessonRoute =
    '/app/learn';

  private profile:
    UserProfile | null = null;

  private course:
    LearningCourse | null = null;

  private stopProfileListener:
    (() => void) | null = null;

  private stopCoursesListener:
    (() => void) | null = null;

  private countdownTimer:
    ReturnType<
      typeof setInterval
    > | null = null;

  async ngOnInit(): Promise<void> {
    this.countdownTimer =
      setInterval(
        () => {
          this.currentTime =
            Date.now();
        },
        1000
      );

    this.stopCoursesListener =
      this.courseService
        .observeCourses(
          (courses) => {
            this.course =
              courses.length > 0
                ? courses[0]
                : null;

            this.updateCourseSummary();
          }
        );

    const user =
      await this.authService
        .waitForAuthState();

    if (!user) {
      return;
    }

    this.stopProfileListener =
      this.userService
        .observeUserProfile(
          user.uid,
          (profile) => {
            if (!profile) {
              return;
            }

            this.profile =
              profile;

            this.applyProfile(
              profile
            );

            this.updateCourseSummary();
          }
        );
  }

  ngOnDestroy(): void {
    this.stopProfileListener?.();
    this.stopCoursesListener?.();

    if (
      this.countdownTimer
    ) {
      clearInterval(
        this.countdownTimer
      );
    }
  }

  get dailyProgress(): number {
    if (
      this.dailyGoal <= 0
    ) {
      return 0;
    }

    return Math.min(
      this.dailyXp /
      this.dailyGoal,
      1
    );
  }

  get dailyPercentage(): number {
    return Math.round(
      this.dailyProgress * 100
    );
  }

  get courseProgress(): number {
    if (
      this.totalCourseLessons <= 0
    ) {
      return 0;
    }

    return Math.min(
      this.completedCourseLessons /
      this.totalCourseLessons,
      1
    );
  }

  get nextLifeText(): string {
    return this.progressService
      .getLifeCountdownText(
        this.lives,
        this.nextLifeAt,
        this.currentTime
      );
  }

  openProfile(): void {
    this.navController
      .navigateForward(
        '/app/profile'
      );
  }

  continueLearning(): void {
    this.navController
      .navigateForward(
        this.nextLessonRoute
      );
  }

  private applyProfile(
    profile: UserProfile
  ): void {
    this.userName =
      profile.name
        ?.trim()
        .split(/\s+/)[0] ||
      'Estudiante';

    this.avatarUrl =
      this.avatarService
        .getAvatarUrl(
          profile.avatarId
        );

    this.lives =
      profile.progress
        ?.lives ?? 5;

    this.nextLifeAt =
      profile.progress
        ?.nextLifeAt ?? 0;

    this.coins =
      profile.progress
        ?.coins ?? 0;

    this.xp =
      profile.progress
        ?.xp ?? 0;

    this.streak =
      profile.progress
        ?.streak ?? 0;

    this.dailyXp =
      profile.progress
        ?.dailyXp ?? 0;

    this.dailyGoal =
      profile.progress
        ?.dailyGoal ?? 50;

    this.completedLessons =
      profile.progress
        ?.completedLessons ?? 0;

    this.wordsLearned =
      profile.progress
        ?.wordsLearned ?? 0;

    this.accuracy =
      profile.progress
        ?.accuracy ?? 0;
  }

  private updateCourseSummary():
    void {
    const course =
      this.course;

    if (!course) {
      this.totalCourseLessons = 0;
      this.completedCourseLessons = 0;
      this.courseCompleted = false;
      this.nextLessonRoute =
        '/app/learn';
      return;
    }

    const lessons =
      this.getOrderedLessons(
        course
      );

    this.totalCourseLessons =
      lessons.length;

    const completedLessons =
      lessons.filter(
        (lesson) =>
          this.isLessonCompleted(
            course.id,
            lesson.id
          )
      );

    this.completedCourseLessons =
      completedLessons.length;

    this.courseCompleted =
      lessons.length > 0 &&
      completedLessons.length ===
        lessons.length;

    if (
      this.courseCompleted
    ) {
      this.nextLessonNumber =
        lessons.length;

      this.nextLessonTitle =
        'Curso completado';

      this.nextLessonChineseTitle =
        '课程完成';

      this.nextLessonRoute =
        '/app/learn';

      return;
    }

    const nextLesson =
      lessons.find(
        (lesson) =>
          !this.isLessonCompleted(
            course.id,
            lesson.id
          )
      );

    if (!nextLesson) {
      this.nextLessonRoute =
        '/app/learn';
      return;
    }

    const lessonIndex =
      lessons.findIndex(
        (lesson) =>
          lesson.id ===
          nextLesson.id
      );

    this.nextLessonNumber =
      lessonIndex + 1;

    this.nextLessonTitle =
      nextLesson.title;

    this.nextLessonChineseTitle =
      nextLesson.chineseTitle;

    this.nextLessonRoute =
      `/app/learn/course/` +
      `${course.id}/lesson/` +
      `${nextLesson.id}`;
  }

  private isLessonCompleted(
    courseId: string,
    lessonId: string
  ): boolean {
    return (
      this.profile
        ?.learningProgress
        ?.[courseId]
        ?.[lessonId]
        ?.status ===
      'completed'
    );
  }

  private getOrderedLessons(
    course: LearningCourse
  ): Lesson[] {
    const lessons:
      Lesson[] = [];

    for (
      const unit of
      course.units
    ) {
      for (
        const lesson of
        unit.lessons
      ) {
        lessons.push(
          lesson
        );
      }
    }

    return lessons;
  }
}
