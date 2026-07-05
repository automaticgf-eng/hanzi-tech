import {
  Component,
  OnDestroy,
  OnInit,
  inject,
} from '@angular/core';

import {
  FormsModule,
} from '@angular/forms';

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
  IonAlert,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonProgressBar,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToast,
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
  SpeechService,
} from '../../core/services/speech.service';

import {
  LessonAttemptResult,
  ProgressService,
} from '../../core/services/progress.service';

import {
  LearningExercise,
  LessonContext,
} from '../../core/models/course.model';

type AnswerState =
  | 'unanswered'
  | 'correct'
  | 'incorrect';

@Component({
  selector: 'app-exercise',
  standalone: true,
  templateUrl:
    './exercise.page.html',
  styleUrls: [
    './exercise.page.scss',
  ],
  imports: [
    FormsModule,
    IonAlert,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonInput,
    IonProgressBar,
    IonSpinner,
    IonTextarea,
    IonTitle,
    IonToast,
    IonToolbar,
  ],
})
export class ExercisePage
  implements OnInit, OnDestroy {
  private readonly route =
    inject(ActivatedRoute);

  private readonly navController =
    inject(NavController);

  private readonly courseService =
    inject(CourseService);

  private readonly authService =
    inject(AuthService);

  private readonly userService =
    inject(UserService);

  private readonly speechService =
    inject(SpeechService);

  readonly progressService =
    inject(ProgressService);

  lessonContext:
    LessonContext | null = null;

  userId = '';

  currentExerciseIndex = 0;
  correctAnswers = 0;
  answeredExercises = 0;

  selectedAnswer = '';
  translationAnswer = '';

  availableTokens: string[] = [];
  orderedTokens: string[] = [];

  answerState:
    AnswerState = 'unanswered';

  sessionLives = 0;
  nextLifeAt = 0;

  userCoins = 0;

  currentTime =
    Date.now();

  lessonLoading = true;
  profileLoading = true;

  errorMessage = '';
  isProcessing = false;

  sessionFinished = false;
  completedSuccessfully = false;

  attemptResult:
    LessonAttemptResult | null = null;

  exitAlertOpen = false;
  toastOpen = false;
  toastMessage = '';

  audioPlaying = false;

  readonly exitAlertButtons = [
    {
      text: 'Continuar',
      role: 'cancel',
    },
    {
      text: 'Salir',
      role: 'confirm',
      handler: () => {
        this.exitExercise();
      },
    },
  ];

  private routeSubscription:
    Subscription | null = null;

  private stopProfileListener:
    (() => void) | null = null;

  private countdownTimer:
    ReturnType<
      typeof setInterval
    > | null = null;

  get isLoading(): boolean {
    return (
      this.lessonLoading ||
      this.profileLoading
    );
  }

  get nextLifeText(): string {
    return this.progressService
      .getLifeCountdownText(
        this.sessionLives,
        this.nextLifeAt,
        this.currentTime
      );
  }

  get currentExercise():
    LearningExercise | null {
    return (
      this.lessonContext
        ?.lesson
        .exercises[
          this.currentExerciseIndex
        ] ?? null
    );
  }

  get currentOptions(): string[] {
    return (
      this.currentExercise
        ?.options ?? []
    );
  }

  get totalExercises(): number {
    return (
      this.lessonContext
        ?.lesson
        .exercises
        .length ?? 0
    );
  }

  get exerciseProgress(): number {
    if (
      this.totalExercises === 0
    ) {
      return 0;
    }

    return Math.min(
      (
        this.currentExerciseIndex +
        (
          this.answerState ===
          'unanswered'
            ? 0
            : 1
        )
      ) /
        this.totalExercises,
      1
    );
  }

  get canCheckAnswer(): boolean {
    const exercise =
      this.currentExercise;

    if (
      !exercise ||
      this.answerState !==
        'unanswered' ||
      this.isProcessing
    ) {
      return false;
    }

    switch (exercise.type) {
      case 'multiple-choice':
      case 'select-hanzi':
      case 'listen-choice':
        return (
          this.selectedAnswer
            .trim()
            .length > 0
        );

      case 'order-words':
        return (
          this.orderedTokens
            .length > 0
        );

      case 'translate':
        return (
          this.translationAnswer
            .trim()
            .length > 0
        );

      default:
        return false;
    }
  }

  get resultPercentage(): number {
    if (
      this.totalExercises === 0
    ) {
      return 0;
    }

    return Math.round(
      (
        this.correctAnswers /
        this.totalExercises
      ) * 100
    );
  }

  async ngOnInit(): Promise<void> {
    this.countdownTimer =
      setInterval(
        () => {
          this.currentTime =
            Date.now();
        },
        1000
      );

    const user =
      await this.authService
        .waitForAuthState();

    if (!user) {
      this.profileLoading = false;
      this.errorMessage =
        'No existe una sesión activa.';
      return;
    }

    this.userId = user.uid;

    try {
      await this.progressService
        .synchronizeLifeRecovery(
          user.uid
        );
    } catch (error) {
      console.error(
        'No se pudieron sincronizar las vidas:',
        error
      );
    }

    this.stopProfileListener =
      this.userService
        .observeUserProfile(
          user.uid,
          (profile) => {
            this.profileLoading = false;

            if (!profile) {
              this.errorMessage =
                'No se pudo cargar el perfil del estudiante.';
              return;
            }

            this.sessionLives =
              profile.progress.lives;

            this.nextLifeAt =
              profile.progress
                .nextLifeAt ?? 0;

            this.userCoins =
              profile.progress.coins;
          }
        );

    this.routeSubscription =
      this.route
        .paramMap
        .subscribe(
          (params) => {
            const courseId =
              params.get(
                'courseId'
              );

            const lessonId =
              params.get(
                'lessonId'
              );

            if (
              !courseId ||
              !lessonId
            ) {
              this.lessonLoading =
                false;

              this.errorMessage =
                'La dirección de los ejercicios no es válida.';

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

    this.stopProfileListener?.();

    if (
      this.countdownTimer
    ) {
      clearInterval(
        this.countdownTimer
      );
    }

    this.speechService.stop();
  }

  async loadLesson(
    courseId: string,
    lessonId: string
  ): Promise<void> {
    this.lessonLoading = true;
    this.errorMessage = '';

    try {
      this.lessonContext =
        await this.courseService
          .getLessonContext(
            courseId,
            lessonId
          );

      if (
        !this.lessonContext ||
        this.lessonContext
          .lesson
          .exercises
          .length === 0
      ) {
        this.errorMessage =
          'Esta lección todavía no tiene ejercicios disponibles.';
        return;
      }

      this.resetSession();
    } catch (error) {
      console.error(
        'Error cargando ejercicios:',
        error
      );

      this.errorMessage =
        'No se pudieron cargar los ejercicios desde Firebase.';
    } finally {
      this.lessonLoading = false;
    }
  }

  selectOption(
    option: string
  ): void {
    if (
      this.answerState !==
      'unanswered'
    ) {
      return;
    }

    this.selectedAnswer = option;
  }

  selectToken(
    index: number
  ): void {
    if (
      this.answerState !==
      'unanswered'
    ) {
      return;
    }

    const token =
      this.availableTokens[
        index
      ];

    if (!token) {
      return;
    }

    this.availableTokens.splice(
      index,
      1
    );

    this.orderedTokens.push(
      token
    );
  }

  removeOrderedToken(
    index: number
  ): void {
    if (
      this.answerState !==
      'unanswered'
    ) {
      return;
    }

    const token =
      this.orderedTokens[index];

    if (!token) {
      return;
    }

    this.orderedTokens.splice(
      index,
      1
    );

    this.availableTokens.push(
      token
    );
  }

  async checkAnswer():
    Promise<void> {
    const exercise =
      this.currentExercise;

    if (
      !exercise ||
      !this.canCheckAnswer
    ) {
      return;
    }

    this.isProcessing = true;

    try {
      const userAnswer =
        this.getUserAnswer(
          exercise
        );

      const isCorrect =
        this.isAnswerCorrect(
          userAnswer,
          exercise
        );

      this.answeredExercises += 1;

      if (isCorrect) {
        this.correctAnswers += 1;
        this.answerState =
          'correct';
        return;
      }

      this.answerState =
        'incorrect';

      this.sessionLives =
        await this.progressService
          .consumeLife(
            this.userId
          );
    } catch (error) {
      console.error(
        'Error validando respuesta:',
        error
      );

      this.toastMessage =
        'No se pudo guardar la respuesta. Revisa la conexión e inténtalo nuevamente.';

      this.toastOpen = true;

      this.answerState =
        'unanswered';

      this.answeredExercises =
        Math.max(
          0,
          this.answeredExercises -
          1
        );
    } finally {
      this.isProcessing = false;
    }
  }

  async continueAfterFeedback():
    Promise<void> {
    if (
      this.answerState ===
      'unanswered'
    ) {
      return;
    }

    const noLives =
      this.sessionLives <= 0;

    const isLastExercise =
      this.currentExerciseIndex >=
      this.totalExercises - 1;

    if (noLives) {
      await this.finishSession(
        false
      );
      return;
    }

    if (isLastExercise) {
      await this.finishSession(
        true
      );
      return;
    }

    this.currentExerciseIndex += 1;
    this.prepareCurrentExercise();
  }

  async playExerciseAudio():
    Promise<void> {
    const context =
      this.lessonContext;

    const exercise =
      this.currentExercise;

    if (
      !context ||
      !exercise
    ) {
      return;
    }

    const text =
      exercise.audioText ||
      exercise.correctAnswer;

    const vocabularyItem =
      context.lesson
        .vocabulary
        .find(
          (word) =>
            word.hanzi === text
        );

    const audioUrl =
      vocabularyItem
        ? (
            `assets/audio/` +
            `${context.course.id}/` +
            `${context.lesson.id}/` +
            `vocabulary/` +
            `${vocabularyItem.id}.mp3`
          )
        : undefined;

    this.audioPlaying = true;

    try {
      await this.speechService
        .play(
          text,
          audioUrl
        );
    } catch (error) {
      console.error(
        'Error de audio:',
        error
      );

      this.toastMessage =
        'No se encontró el MP3 de este ejercicio y tampoco existe una voz china disponible.';

      this.toastOpen = true;
    } finally {
      this.audioPlaying = false;
    }
  }

  async restoreLives():
    Promise<void> {
    if (
      this.isProcessing ||
      !this.userId
    ) {
      return;
    }

    this.isProcessing = true;

    try {
      const result =
        await this.progressService
          .restoreLivesWithCoins(
            this.userId
          );

      this.sessionLives =
        result.lives;

      this.userCoins =
        result.coins;

      this.nextLifeAt =
        result.nextLifeAt;

      switch (result.reason) {
        case 'restored':
          this.toastMessage =
            'Recuperaste cinco vidas.';
          this.toastOpen = true;
          this.resetSession();
          break;

        case 'already-full':
          this.toastMessage =
            'Ya tienes todas las vidas.';
          this.toastOpen = true;
          break;

        case 'insufficient-coins':
          this.toastMessage =
            `Necesitas ${this.progressService.lifeRestoreCost} monedas para recuperar vidas.`;
          this.toastOpen = true;
          break;

        default:
          this.toastMessage =
            'No se encontró el perfil.';
          this.toastOpen = true;
      }
    } catch (error) {
      console.error(
        'Error recuperando vidas:',
        error
      );

      this.toastMessage =
        'No se pudieron recuperar las vidas.';

      this.toastOpen = true;
    } finally {
      this.isProcessing = false;
    }
  }

  retryLesson(): void {
    if (
      this.sessionLives <= 0
    ) {
      return;
    }

    this.resetSession();
  }

  backToLesson(): void {
    const context =
      this.lessonContext;

    if (!context) {
      this.navController
        .navigateBack(
          '/app/learn'
        );
      return;
    }

    this.navController
      .navigateBack(
        `/app/learn/course/` +
        `${context.course.id}/` +
        `lesson/` +
        `${context.lesson.id}`
      );
  }

  exitExercise(): void {
    this.backToLesson();
  }

  private async finishSession(
    completed: boolean
  ): Promise<void> {
    const context =
      this.lessonContext;

    if (
      !context ||
      this.isProcessing
    ) {
      return;
    }

    this.isProcessing = true;

    try {
      this.attemptResult =
        await this.progressService
          .finalizeLessonAttempt(
            this.userId,
            context.course.id,
            context.lesson,
            this.correctAnswers,
            this.answeredExercises,
            completed
          );

      this.completedSuccessfully =
        completed;

      this.sessionFinished = true;

      this.sessionLives =
        this.attemptResult.lives;

      this.userCoins =
        this.attemptResult.coins;
    } catch (error) {
      console.error(
        'Error finalizando lección:',
        error
      );

      this.toastMessage =
        'No se pudo guardar el resultado. No cierres la página e inténtalo nuevamente.';

      this.toastOpen = true;
    } finally {
      this.isProcessing = false;
    }
  }

  private resetSession(): void {
    this.currentExerciseIndex = 0;
    this.correctAnswers = 0;
    this.answeredExercises = 0;

    this.sessionFinished = false;
    this.completedSuccessfully =
      false;

    this.attemptResult = null;

    this.prepareCurrentExercise();
  }

  private prepareCurrentExercise():
    void {
    const exercise =
      this.currentExercise;

    this.selectedAnswer = '';
    this.translationAnswer = '';

    this.answerState =
      'unanswered';

    this.orderedTokens = [];

    this.availableTokens = [
      ...(
        exercise
          ?.tokens ?? []
      ),
    ];
  }

  private getUserAnswer(
    exercise: LearningExercise
  ): string {
    switch (exercise.type) {
      case 'multiple-choice':
      case 'select-hanzi':
      case 'listen-choice':
        return this.selectedAnswer;

      case 'order-words':
        return this.orderedTokens
          .join('');

      case 'translate':
        return this.translationAnswer;

      default:
        return '';
    }
  }

  private isAnswerCorrect(
    userAnswer: string,
    exercise: LearningExercise
  ): boolean {
    const normalizedUser =
      this.normalizeAnswer(
        userAnswer
      );

    const acceptedAnswers = [
      exercise.correctAnswer,
      ...(
        exercise
          .acceptedAnswers ?? []
      ),
    ];

    return acceptedAnswers
      .some(
        (answer) =>
          this.normalizeAnswer(
            answer
          ) === normalizedUser
      );
  }

  private normalizeAnswer(
    value: string
  ): string {
    return value
      .normalize('NFKC')
      .toLocaleLowerCase()
      .trim()
      .replace(
        /[\s.,，。！？!?;；:'"“”‘’¿¡]/g,
        ''
      );
  }
}
