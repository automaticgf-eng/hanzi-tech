import {
  Injectable,
  OnDestroy,
  inject,
} from '@angular/core';

import {
  Subscription,
} from 'rxjs';

import {
  DataSnapshot,
  onValue,
  ref,
} from 'firebase/database';

import {
  firebaseDatabase,
} from '../firebase/firebase.config';

import {
  AuthService,
} from './auth.service';

import {
  ProgressService,
} from './progress.service';

import {
  UserProgress,
} from '../models/user-profile.model';

@Injectable({
  providedIn: 'root',
})
export class LifeRecoveryService
  implements OnDestroy {
  private readonly database =
    firebaseDatabase;

  private readonly authService =
    inject(AuthService);

  private readonly progressService =
    inject(ProgressService);

  private authSubscription:
    Subscription | null = null;

  private stopProgressListener:
    (() => void) | null = null;

  private recoveryTimer:
    ReturnType<
      typeof setTimeout
    > | null = null;

  private activeUid = '';
  private synchronizationRunning =
    false;

  private readonly handleFocus =
    (): void => {
      void this
        .synchronizeActiveUser();
    };

  private readonly handleVisibility =
    (): void => {
      if (
        document.visibilityState ===
        'visible'
      ) {
        void this
          .synchronizeActiveUser();
      }
    };

  start(): void {
    if (
      this.authSubscription
    ) {
      return;
    }

    this.authSubscription =
      this.authService
        .user$
        .subscribe(
          (user) => {
            this.changeActiveUser(
              user?.uid ?? ''
            );
          }
        );

    window.addEventListener(
      'focus',
      this.handleFocus
    );

    document.addEventListener(
      'visibilitychange',
      this.handleVisibility
    );
  }

  ngOnDestroy(): void {
    this.authSubscription
      ?.unsubscribe();

    this.stopProgressListener?.();

    this.clearTimer();

    window.removeEventListener(
      'focus',
      this.handleFocus
    );

    document.removeEventListener(
      'visibilitychange',
      this.handleVisibility
    );
  }

  private changeActiveUser(
    uid: string
  ): void {
    this.stopProgressListener?.();
    this.stopProgressListener = null;

    this.clearTimer();

    this.activeUid = uid;

    if (!uid) {
      return;
    }

    const progressReference = ref(
      this.database,
      `users/${uid}/progress`
    );

    this.stopProgressListener =
      onValue(
        progressReference,
        (
          snapshot:
            DataSnapshot
        ) => {
          const progress =
            snapshot.val() as
              UserProgress | null;

          if (!progress) {
            return;
          }

          this.scheduleFromProgress(
            progress
          );
        },
        (error) => {
          console.error(
            'No se pudo observar la recuperación de vidas:',
            error
          );
        }
      );

    void this
      .synchronizeActiveUser();
  }

  private scheduleFromProgress(
    progress: UserProgress
  ): void {
    this.clearTimer();

    const lives =
      this.toNumber(
        progress.lives,
        this.progressService
          .maximumLives
      );

    const nextLifeAt =
      this.toNumber(
        progress.nextLifeAt,
        0
      );

    if (
      lives >=
      this.progressService
        .maximumLives
    ) {
      if (
        nextLifeAt > 0
      ) {
        void this
          .synchronizeActiveUser();
      }

      return;
    }

    if (
      nextLifeAt <= 0 ||
      nextLifeAt <=
        Date.now()
    ) {
      void this
        .synchronizeActiveUser();

      return;
    }

    const delay =
      Math.max(
        250,
        nextLifeAt -
          Date.now() +
          250
      );

    this.recoveryTimer =
      setTimeout(
        () => {
          void this
            .synchronizeActiveUser();
        },
        delay
      );
  }

  private async synchronizeActiveUser():
    Promise<void> {
    const uid =
      this.activeUid;

    if (
      !uid ||
      this.synchronizationRunning
    ) {
      return;
    }

    this.synchronizationRunning =
      true;

    try {
      await this.progressService
        .synchronizeLifeRecovery(
          uid
        );
    } catch (error) {
      console.error(
        'No se pudieron sincronizar las vidas:',
        error
      );

      this.clearTimer();

      this.recoveryTimer =
        setTimeout(
          () => {
            void this
              .synchronizeActiveUser();
          },
          30 * 1000
        );
    } finally {
      this.synchronizationRunning =
        false;
    }
  }

  private clearTimer(): void {
    if (
      !this.recoveryTimer
    ) {
      return;
    }

    clearTimeout(
      this.recoveryTimer
    );

    this.recoveryTimer = null;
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
}
