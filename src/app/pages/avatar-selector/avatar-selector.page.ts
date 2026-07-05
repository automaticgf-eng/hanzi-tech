import {
  Component,
  OnDestroy,
  OnInit,
  inject,
} from '@angular/core';
import { NavController } from '@ionic/angular';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonTitle,
  IonToast,
  IonToolbar,
} from '@ionic/angular/standalone';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { AvatarService } from '../../core/services/avatar.service';
import { AvatarOption } from '../../core/models/avatar.model';

@Component({
  selector: 'app-avatar-selector',
  standalone: true,
  templateUrl: './avatar-selector.page.html',
  styleUrls: ['./avatar-selector.page.scss'],
  imports: [
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonSpinner,
    IonTitle,
    IonToast,
    IonToolbar,
  ],
})
export class AvatarSelectorPage implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly avatarService = inject(AvatarService);
  private readonly navController = inject(NavController);

  readonly avatars: AvatarOption[] = this.avatarService.getAvatars();

  selectedAvatarId = 'avatar-panda-01';
  savedAvatarId = 'avatar-panda-01';

  isLoading = true;
  isSaving = false;

  toastOpen = false;
  toastMessage = '';

  private userId = '';
  private stopProfileListener: (() => void) | null = null;

  get hasChanges(): boolean {
    return this.selectedAvatarId !== this.savedAvatarId;
  }

  async ngOnInit(): Promise<void> {
    const user = await this.authService.waitForAuthState();

    if (!user) {
      this.isLoading = false;
      return;
    }

    this.userId = user.uid;

    this.stopProfileListener = this.userService.observeUserProfile(
      user.uid,
      (profile) => {
        if (profile) {
          const avatarId =
            profile.avatarId ||
            'avatar-panda-01';

          if (this.isLoading) {
            this.selectedAvatarId =
              avatarId;
          }

          this.savedAvatarId =
            avatarId;
        }

        this.isLoading = false;
      }
    );
  }

  ngOnDestroy(): void {
    this.stopProfileListener?.();
  }

  selectAvatar(avatarId: string): void {
    this.selectedAvatarId = avatarId;
  }

  async saveAvatar(): Promise<void> {
    if (!this.userId || !this.hasChanges || this.isSaving) {
      return;
    }

    this.isSaving = true;

    try {
      await this.avatarService.selectAvatar(
        this.userId,
        this.selectedAvatarId
      );

      this.savedAvatarId = this.selectedAvatarId;
      this.toastMessage = 'Avatar actualizado correctamente.';
      this.toastOpen = true;

      window.setTimeout(() => {
        this.goBack();
      }, 650);
    } catch (error) {
      console.error('Error guardando avatar:', error);
      this.toastMessage = 'No se pudo guardar el avatar.';
      this.toastOpen = true;
    } finally {
      this.isSaving = false;
    }
  }

  goBack(): void {
    this.navController.navigateBack('/app/profile');
  }
}
