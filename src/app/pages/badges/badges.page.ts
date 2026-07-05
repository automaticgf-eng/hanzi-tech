import {
  Component,
  OnDestroy,
  OnInit,
  inject,
} from '@angular/core';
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
  AuthService,
} from '../../core/services/auth.service';
import {
  UserService,
} from '../../core/services/user.service';
import {
  BadgeService,
} from '../../core/services/badge.service';
import {
  BadgeDefinition,
} from '../../core/models/badge.model';
import {
  UserProfile,
} from '../../core/models/user-profile.model';

@Component({
  selector: 'app-badges',
  standalone: true,
  templateUrl: './badges.page.html',
  styleUrls: ['./badges.page.scss'],
  imports: [
    IonContent,
    IonHeader,
    IonIcon,
    IonProgressBar,
    IonSpinner,
    IonTitle,
    IonToolbar,
  ],
})
export class BadgesPage
  implements OnInit, OnDestroy {
  private readonly authService =
    inject(AuthService);

  private readonly userService =
    inject(UserService);

  readonly badgeService =
    inject(BadgeService);

  readonly badges:
    BadgeDefinition[] =
    this.badgeService.getBadges();

  profile: UserProfile | null = null;

  isLoading = true;
  errorMessage = '';

  private stopProfileListener:
    (() => void) | null = null;

  get unlockedCount(): number {
    return this.badgeService
      .getUnlockedCount(
        this.profile
      );
  }

  get totalProgress(): number {
    if (this.badges.length === 0) {
      return 0;
    }

    return (
      this.unlockedCount /
      this.badges.length
    );
  }

  async ngOnInit(): Promise<void> {
    const user =
      await this.authService
        .waitForAuthState();

    if (!user) {
      this.isLoading = false;
      this.errorMessage =
        'No existe una sesión activa.';
      return;
    }

    try {
      await this.badgeService
        .evaluateAndUnlock(
          user.uid
        );
    } catch (error) {
      console.error(
        'Error evaluando insignias:',
        error
      );
    }

    this.stopProfileListener =
      this.userService
        .observeUserProfile(
          user.uid,
          (profile) => {
            this.profile = profile;
            this.isLoading = false;

            if (!profile) {
              this.errorMessage =
                'No se pudo cargar el progreso de insignias.';
            }
          }
        );
  }

  ngOnDestroy(): void {
    this.stopProfileListener?.();
  }

  isUnlocked(
    badgeId: string
  ): boolean {
    return this.badgeService
      .isUnlocked(
        this.profile,
        badgeId
      );
  }

  getProgress(
    badge: BadgeDefinition
  ): number {
    return this.badgeService
      .getProgress(
        badge,
        this.profile
      );
  }

  getStatusText(
    badge: BadgeDefinition
  ): string {
    return this.badgeService
      .getStatusText(
        badge,
        this.profile
      );
  }
}
