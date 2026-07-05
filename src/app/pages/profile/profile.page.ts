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
  IonButton,
  IonCard,
  IonCardContent,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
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
  AvatarService,
} from '../../core/services/avatar.service';
import {
  BadgeService,
} from '../../core/services/badge.service';
import {
  LevelInfo,
  LevelService,
} from '../../core/services/level.service';
import {
  UserProfile,
} from '../../core/models/user-profile.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  imports: [
    IonButton,
    IonCard,
    IonCardContent,
    IonContent,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonProgressBar,
    IonSpinner,
    IonTitle,
    IonToolbar,
  ],
})
export class ProfilePage
  implements OnInit, OnDestroy {
  private readonly authService =
    inject(AuthService);

  private readonly userService =
    inject(UserService);

  private readonly avatarService =
    inject(AvatarService);

  readonly badgeService =
    inject(BadgeService);

  private readonly levelService =
    inject(LevelService);

  private readonly navController =
    inject(NavController);

  profile: UserProfile | null = null;
  avatarUrl = '';

  levelInfo: LevelInfo =
    this.levelService.calculate(0);

  isLoading = true;
  isLoggingOut = false;
  errorMessage = '';

  private stopProfileListener:
    (() => void) | null = null;

  get dailyProgress(): number {
    if (!this.profile) {
      return 0;
    }

    const goal =
      this.profile.progress.dailyGoal;

    if (goal <= 0) {
      return 0;
    }

    return Math.min(
      this.profile.progress.dailyXp /
        goal,
      1
    );
  }

  get dailyPercentage(): number {
    return Math.round(
      this.dailyProgress * 100
    );
  }

  get unlockedBadges(): number {
    return this.badgeService
      .getUnlockedCount(
        this.profile
      );
  }

  get totalBadges(): number {
    return this.badgeService
      .getBadges()
      .length;
  }

  async ngOnInit(): Promise<void> {
    const user =
      await this.authService
        .waitForAuthState();

    if (!user) {
      this.isLoading = false;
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

            if (profile) {
              this.avatarUrl =
                this.avatarService
                  .getAvatarUrl(
                    profile.avatarId
                  );

              this.levelInfo =
                this.levelService
                  .calculate(
                    profile.progress.xp
                  );
            }

            this.isLoading = false;

            if (!profile) {
              this.errorMessage =
                'No se pudo cargar el perfil.';
            }
          }
        );
  }

  ngOnDestroy(): void {
    this.stopProfileListener?.();
  }

  changeAvatar(): void {
    this.navController
      .navigateForward(
        '/app/profile/avatars'
      );
  }

  openBadges(): void {
    this.navController
      .navigateForward(
        '/app/badges'
      );
  }

  async logout(): Promise<void> {
    this.isLoggingOut = true;
    this.errorMessage = '';

    try {
      await this.authService.logout();

      await this.navController
        .navigateRoot('/login');
    } catch (error: unknown) {
      this.errorMessage =
        this.authService
          .getErrorMessage(error);
    } finally {
      this.isLoggingOut = false;
    }
  }
}
