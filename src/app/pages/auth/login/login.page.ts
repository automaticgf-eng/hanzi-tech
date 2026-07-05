import {
  Component,
  inject,
} from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import {
  ActivatedRoute,
} from '@angular/router';

import {
  NavController,
} from '@ionic/angular';

import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonItem,
  IonNote,
  IonSpinner,
} from '@ionic/angular/standalone';

import {
  AuthService,
} from '../../../core/services/auth.service';

type LoginAction =
  | 'email'
  | 'google'
  | null;

@Component({
  selector: 'app-login',
  standalone: true,
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  imports: [
    ReactiveFormsModule,
    IonButton,
    IonContent,
    IonIcon,
    IonInput,
    IonItem,
    IonNote,
    IonSpinner,
  ],
})
export class LoginPage {
  private readonly formBuilder =
    inject(FormBuilder);

  private readonly navController =
    inject(NavController);

  private readonly route =
    inject(ActivatedRoute);

  private readonly authService =
    inject(AuthService);

  loadingAction: LoginAction = null;
  errorMessage = '';

  loginForm =
    this.formBuilder.nonNullable.group({
      email: [
        '',
        [
          Validators.required,
          Validators.email,
        ],
      ],

      password: [
        '',
        [
          Validators.required,
          Validators.minLength(6),
        ],
      ],
    });

  get isLoading(): boolean {
    return this.loadingAction !== null;
  }

  async submit(): Promise<void> {
    this.errorMessage = '';

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const {
      email,
      password,
    } = this.loginForm.getRawValue();

    this.loadingAction = 'email';

    try {
      await this.authService.loginWithEmail(
        email,
        password
      );

      await this.navigateAfterLogin();
    } catch (error: unknown) {
      this.errorMessage =
        this.authService.getErrorMessage(
          error
        );
    } finally {
      this.loadingAction = null;
    }
  }

  async loginWithGoogle(): Promise<void> {
    this.errorMessage = '';
    this.loadingAction = 'google';

    try {
      await this.authService.loginWithGoogle();

      await this.navigateAfterLogin();
    } catch (error: unknown) {
      this.errorMessage =
        this.authService.getErrorMessage(
          error
        );
    } finally {
      this.loadingAction = null;
    }
  }

  openRegister(): void {
    if (this.isLoading) {
      return;
    }

    this.navController.navigateForward(
      '/register'
    );
  }

  private async navigateAfterLogin():
    Promise<void> {
    const returnUrl =
      this.route.snapshot.queryParamMap.get(
        'returnUrl'
      );

    await this.navController.navigateRoot(
      returnUrl || '/app/home'
    );
  }
}