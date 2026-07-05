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

@Component({
  selector: 'app-register',
  standalone: true,
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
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
export class RegisterPage {
  private readonly formBuilder =
    inject(FormBuilder);

  private readonly navController =
    inject(NavController);

  private readonly authService =
    inject(AuthService);

  isLoading = false;
  passwordMismatch = false;
  errorMessage = '';

  registerForm =
    this.formBuilder.nonNullable.group({
      name: [
        '',
        [
          Validators.required,
          Validators.minLength(3),
          Validators.maxLength(60),
        ],
      ],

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

      confirmPassword: [
        '',
        [
          Validators.required,
        ],
      ],
    });

  async submit(): Promise<void> {
    this.errorMessage = '';
    this.passwordMismatch = false;

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    const {
      name,
      email,
      password,
      confirmPassword,
    } = this.registerForm.getRawValue();

    this.passwordMismatch =
      password !== confirmPassword;

    if (this.passwordMismatch) {
      return;
    }

    this.isLoading = true;

    try {
      await this.authService.register(
        name,
        email,
        password
      );

      await this.navController.navigateRoot(
        '/app/home'
      );
    } catch (error: unknown) {
      this.errorMessage =
        this.authService.getErrorMessage(
          error
        );
    } finally {
      this.isLoading = false;
    }
  }

  goBack(): void {
    this.navController.navigateBack(
      '/login'
    );
  }
}