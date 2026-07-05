import {
  Component,
  OnDestroy,
  OnInit,
  inject,
} from '@angular/core';

import {
  NavController,
} from '@ionic/angular';

import {
  IonContent,
  IonHeader,
  IonIcon,
  IonProgressBar,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import {
  CourseService,
} from '../../core/services/course.service';

import {
  AuthService,
} from '../../core/services/auth.service';

import {
  UserService,
} from '../../core/services/user.service';

import {
  LearningCourse,
  Lesson,
} from '../../core/models/course.model';

import {
  LessonProgress,
  UserProfile,
} from '../../core/models/user-profile.model';

import {
  LessonCardComponent,
} from '../../shared/components/lesson-card/lesson-card.component';

@Component({
  selector: 'app-learn',
  standalone: true,
  templateUrl: './learn.page.html',
  styleUrls: ['./learn.page.scss'],
  imports: [
    LessonCardComponent,
    IonContent,
    IonHeader,
    IonIcon,
    IonProgressBar,
    IonSpinner,
    IonTitle,
    IonToolbar,
  ],
})
export class LearnPage
  implements OnInit, OnDestroy {
  private readonly courseService =
    inject(CourseService);

  private readonly authService =
    inject(AuthService);

  private readonly userService =
    inject(UserService);

  private readonly navController =
    inject(NavController);

  courses: LearningCourse[] = [];

  profile:
    UserProfile | null = null;

  coursesLoading = true;
  profileLoading = true;

  errorMessage = '';

  private stopCoursesListener:
    (() => void) | null = null;

  private stopProfileListener:
    (() => void) | null = null;

  get isLoading(): boolean {
    return (
      this.coursesLoading ||
      this.profileLoading
    );
  }

  async ngOnInit(): Promise<void> {
    this.stopCoursesListener =
      this.courseService
        .observeCourses(
          (courses) => {
            this.courses =
              courses;

            this.coursesLoading =
              false;

            if (
              courses.length === 0
            ) {
              this.errorMessage =
                'Todavía no existen cursos publicados.';
            }
          },
          () => {
            this.coursesLoading =
              false;

            this.errorMessage =
              'No se pudieron cargar los cursos. Revisa Firebase y tu conexión.';
          }
        );

    const user =
      await this.authService
        .waitForAuthState();

    if (!user) {
      this.profileLoading =
        false;

      return;
    }

    this.stopProfileListener =
      this.userService
        .observeUserProfile(
          user.uid,
          (profile) => {
            this.profile =
              profile;

            this.profileLoading =
              false;
          }
        );
  }

  ngOnDestroy(): void {
    this.stopCoursesListener?.();
    this.stopProfileListener?.();
  }

  openLesson(
    courseId: string,
    lesson: Lesson
  ): void {
    this.navController
      .navigateForward(
        `/app/learn/course/${courseId}/lesson/${lesson.id}`
      );
  }

  getLessonProgress(
    courseId: string,
    lessonId: string
  ): LessonProgress | null {
    return (
      this.profile
        ?.learningProgress
        ?.[courseId]
        ?.[lessonId] ?? null
    );
  }

  isCompleted(
    courseId: string,
    lessonId: string
  ): boolean {
    return (
      this.getLessonProgress(
        courseId,
        lessonId
      )?.status ===
      'completed'
    );
  }

  getBestScore(
    courseId: string,
    lessonId: string
  ): number {
    return (
      this.getLessonProgress(
        courseId,
        lessonId
      )?.bestScore ?? 0
    );
  }

  getCompletedCount(
    course: LearningCourse
  ): number {
    const lessons =
      this.getOrderedLessons(
        course
      );

    return lessons.filter(
      (lesson) =>
        this.isCompleted(
          course.id,
          lesson.id
        )
    ).length;
  }

  getCourseProgress(
    course: LearningCourse
  ): number {
    const lessons =
      this.getOrderedLessons(
        course
      );

    if (
      lessons.length === 0
    ) {
      return 0;
    }

    return (
      this.getCompletedCount(
        course
      ) /
      lessons.length
    );
  }

  getCoursePercentage(
    course: LearningCourse
  ): number {
    return Math.round(
      this.getCourseProgress(
        course
      ) * 100
    );
  }

  isLessonLocked(
    course: LearningCourse,
    lesson: Lesson
  ): boolean {
    if (
      lesson.unlockedByDefault
    ) {
      return false;
    }

    const lessons =
      this.getOrderedLessons(
        course
      );

    const index =
      lessons.findIndex(
        (item) =>
          item.id ===
          lesson.id
      );

    if (
      index <= 0
    ) {
      return false;
    }

    const previousLesson =
      lessons[index - 1];

    return !this.isCompleted(
      course.id,
      previousLesson.id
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
