import {
  Component,
  OnDestroy,
  OnInit,
  inject,
} from '@angular/core';

import {
  ActivatedRoute,
} from '@angular/router';

import {
  Subscription,
} from 'rxjs';

import {
  NavController,
} from '@ionic/angular';

import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonChip,
  IonContent,
  IonHeader,
  IonIcon,
  IonLabel,
  IonSpinner,
  IonTitle,
  IonToast,
  IonToolbar,
} from '@ionic/angular/standalone';

import {
  CourseService,
} from '../../core/services/course.service';

import {
  SpeechService,
} from '../../core/services/speech.service';

import {
  LessonContext,
} from '../../core/models/course.model';

@Component({
  selector: 'app-lesson-detail',
  standalone: true,
  templateUrl:
    './lesson-detail.page.html',
  styleUrls: [
    './lesson-detail.page.scss',
  ],
  imports: [
    IonButton,
    IonButtons,
    IonCard,
    IonCardContent,
    IonChip,
    IonContent,
    IonHeader,
    IonIcon,
    IonLabel,
    IonSpinner,
    IonTitle,
    IonToast,
    IonToolbar,
  ],
})
export class LessonDetailPage
  implements OnInit, OnDestroy {
  private readonly route =
    inject(ActivatedRoute);

  private readonly courseService =
    inject(CourseService);

  private readonly speechService =
    inject(SpeechService);

  private readonly navController =
    inject(NavController);

  lessonContext:
    LessonContext | null = null;

  isLoading = true;
  errorMessage = '';

  speakingKey = '';

  toastOpen = false;
  toastMessage = '';

  private routeSubscription:
    Subscription | null = null;

  ngOnInit(): void {
    this.routeSubscription =
      this.route.paramMap.subscribe(
        (params) => {
          const courseId =
            params.get('courseId');

          const lessonId =
            params.get('lessonId');

          if (
            !courseId ||
            !lessonId
          ) {
            this.isLoading = false;

            this.errorMessage =
              'La dirección de la lección no es válida.';

            return;
          }

          void this.loadLesson(
            courseId,
            lessonId
          );
        }
      );
  }

  ngOnDestroy(): void {
    this.routeSubscription
      ?.unsubscribe();

    this.speechService.stop();
  }

  async loadLesson(
    courseId: string,
    lessonId: string
  ): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';
    this.lessonContext = null;

    try {
      this.lessonContext =
        await this.courseService
          .getLessonContext(
            courseId,
            lessonId
          );

      if (!this.lessonContext) {
        this.errorMessage =
          'No encontramos esta lección en Firebase.';
      }
    } catch (error) {
      console.error(
        'Error cargando lección:',
        error
      );

      this.errorMessage =
        'No se pudo cargar la lección. Revisa tu conexión y la estructura de Firebase.';
    } finally {
      this.isLoading = false;
    }
  }

  goBack(): void {
    this.navController.navigateBack(
      '/app/learn'
    );
  }

  startExercises(): void {
    const context =
      this.lessonContext;

    if (!context) {
      return;
    }

    this.navController
      .navigateForward(
        `/app/learn/course/` +
        `${context.course.id}/` +
        `lesson/` +
        `${context.lesson.id}/` +
        `exercises`
      );
  }

  async playText(
    text: string,
    slow = false
  ): Promise<void> {
    const key =
      `${text}-${slow ? 'slow' : 'normal'}`;

    this.speakingKey = key;

    const audioUrl =
      this.resolveAudioUrl(text);

    try {
      await this.speechService.play(
        text,
        audioUrl,
        slow
      );
    } catch (error) {
      console.error(
        'Error de audio:',
        error
      );

      this.toastMessage =
        'No se encontró el archivo MP3 y el dispositivo tampoco tiene una voz china instalada.';

      this.toastOpen = true;
    } finally {
      if (
        this.speakingKey === key
      ) {
        this.speakingKey = '';
      }
    }
  }

  private resolveAudioUrl(
    text: string
  ): string | undefined {
    const context =
      this.lessonContext;

    if (!context) {
      return undefined;
    }

    const basePath =
      `assets/audio/` +
      `${context.course.id}/` +
      `${context.lesson.id}`;

    if (
      text ===
      context.lesson.chineseTitle
    ) {
      return (
        `${basePath}/title.mp3`
      );
    }

    const theorySection =
      context.lesson.theory.find(
        (section) =>
          section.exampleChinese ===
          text
      );

    if (theorySection) {
      return (
        `${basePath}/theory/` +
        `${theorySection.id}.mp3`
      );
    }

    const vocabularyItem =
      context.lesson
        .vocabulary
        .find(
          (word) =>
            word.hanzi === text
        );

    if (vocabularyItem) {
      return (
        `${basePath}/vocabulary/` +
        `${vocabularyItem.id}.mp3`
      );
    }

    return undefined;
  }
}
