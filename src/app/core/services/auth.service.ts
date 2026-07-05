import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { FirebaseError } from 'firebase/app';
import {
  User,
  UserCredential,
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  GoogleAuthProvider,
} from 'firebase/auth';
import {
  get,
  ref,
  serverTimestamp,
  set,
  update,
} from 'firebase/database';
import { firebaseAuth, firebaseDatabase } from '../firebase/firebase.config';
import { UserProvider } from '../models/user-profile.model';

@Injectable({ providedIn: 'root'})
export class AuthService {
  private readonly auth = firebaseAuth;
  private readonly database = firebaseDatabase;
  private readonly userSubject = new BehaviorSubject<User | null>(
    this.auth.currentUser
  );
  readonly user$: Observable<User | null> = this.userSubject.asObservable();

  private authReadyResolver: ((user: User | null) => void) | null = null;

  private authStateResolved = false;

  private readonly authReadyPromise = new Promise<User | null>((resolve) => {
    this.authReadyResolver = resolve;
  });

  private readonly persistencePromise = setPersistence(
    this.auth,
    browserLocalPersistence
  );

  constructor() { onAuthStateChanged( this.auth, (user: User | null) => {
    this.userSubject.next(user);
    if (!this.authStateResolved) {
      this.authStateResolved = true;
      this.authReadyResolver?.(user);
      this.authReadyResolver = null;
      }
    });
  }

  get currentUser(): User | null {
    return this.auth.currentUser;
  }

  async waitForAuthState(): Promise<User | null> {
    if (this.authStateResolved) {
      return this.auth.currentUser;
    }

    return this.authReadyPromise;
  }

  async register(
    name: string,
    email: string,
    password: string
  ): Promise<User> {
    await this.persistencePromise;

    const credential: UserCredential =
      await createUserWithEmailAndPassword(
        this.auth,
        email.trim(),
        password
      );

    await updateProfile(
      credential.user,
      {
        displayName: name.trim(),
      }
    );

    await this.ensureUserRecord(
      credential.user,
      name.trim(),
      'password'
    );

    return credential.user;
  }

  async loginWithEmail(
    email: string,
    password: string
  ): Promise<User> {
    await this.persistencePromise;

    const credential: UserCredential =
      await signInWithEmailAndPassword(
        this.auth,
        email.trim(),
        password
      );

    await this.ensureUserRecord(
      credential.user,
      credential.user.displayName ?? undefined,
      'password'
    );

    return credential.user;
  }

  async loginWithGoogle(): Promise<User> {
    await this.persistencePromise;

    const provider =
      new GoogleAuthProvider();

    provider.setCustomParameters({
      prompt: 'select_account',
    });

    const credential: UserCredential =
      await signInWithPopup(
        this.auth,
        provider
      );

    await this.ensureUserRecord(
      credential.user,
      credential.user.displayName ?? undefined,
      'google'
    );

    return credential.user;
  }

  async logout(): Promise<void> {
    await signOut(this.auth);
  }

  private async ensureUserRecord(
    user: User,
    preferredName?: string,
    forcedProvider?: UserProvider
  ): Promise<void> {
    const userReference = ref(
      this.database,
      `users/${user.uid}`
    );

    const snapshot =
      await get(userReference);

    const detectedProvider: UserProvider =
      forcedProvider ??
      this.detectProvider(user);

    const safeName =
      preferredName?.trim() ||
      user.displayName?.trim() ||
      this.getNameFromEmail(user.email) ||
      'Estudiante';

    if (!snapshot.exists()) {
      await set(
        userReference,
        {
          uid: user.uid,
          name: safeName,
          email: user.email ?? '',
          photoURL: user.photoURL ?? '',

          provider: detectedProvider,
          avatarId: 'avatar-panda-01',
          role: 'student',

          createdAt: serverTimestamp(),
          lastLoginAt: serverTimestamp(),

          progress: {
            lives: 5,
            coins: 100,
            xp: 0,
            streak: 0,

            dailyXp: 0,
            dailyGoal: 50,

            completedLessons: 0,
            wordsLearned: 0,
            accuracy: 0,
          },
        }
      );

      return;
    }

    const existingData = snapshot.val();

    await update(
      userReference,
      {
        name:
          preferredName?.trim() ||
          existingData?.name ||
          user.displayName ||
          'Estudiante',

        email:
          user.email ||
          existingData?.email ||
          '',

        photoURL:
          user.photoURL ||
          existingData?.photoURL ||
          '',

        provider:
          existingData?.provider ||
          detectedProvider,

        lastLoginAt:
          serverTimestamp(),
      }
    );
  }

  private detectProvider(
    user: User
  ): UserProvider {
    const usesGoogle =
      user.providerData.some(
        (provider) =>
          provider.providerId === 'google.com'
      );

    return usesGoogle
      ? 'google'
      : 'password';
  }

  private getNameFromEmail(
    email: string | null
  ): string {
    if (!email) {
      return '';
    }

    return email
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .trim();
  }

  getErrorMessage(
    error: unknown
  ): string {
    if (!(error instanceof FirebaseError)) {
      return 'Ocurrió un error inesperado. Inténtalo nuevamente.';
    }

    switch (error.code) {
      case 'auth/email-already-in-use':
        return 'Este correo ya está registrado. Inicia sesión con esa cuenta.';

      case 'auth/invalid-email':
        return 'El correo electrónico ingresado no es válido.';

      case 'auth/weak-password':
        return 'La contraseña es demasiado débil. Utiliza al menos 6 caracteres.';

      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'El correo o la contraseña son incorrectos.';

      case 'auth/user-disabled':
        return 'Esta cuenta fue deshabilitada.';

      case 'auth/too-many-requests':
        return 'Se realizaron demasiados intentos. Espera unos minutos antes de volver a intentar.';

      case 'auth/network-request-failed':
        return 'No se pudo conectar con Firebase. Revisa tu conexión a internet.';

      case 'auth/popup-closed-by-user':
        return 'La ventana de Google se cerró antes de completar el acceso.';

      case 'auth/popup-blocked':
        return 'El navegador bloqueó la ventana de Google. Permite las ventanas emergentes.';

      case 'auth/cancelled-popup-request':
        return 'Ya existe otra ventana de inicio de sesión abierta.';

      case 'auth/account-exists-with-different-credential':
        return 'Este correo ya está asociado con otro método de inicio de sesión.';

      case 'auth/unauthorized-domain':
        return 'Este dominio no está autorizado en Firebase Authentication.';

      case 'auth/configuration-not-found':
        return 'El proveedor de autenticación todavía no está habilitado en Firebase.';

      case 'PERMISSION_DENIED':
      case 'permission-denied':
        return 'Firebase rechazó el acceso a la base de datos. Revisa las reglas de Realtime Database.';

      default:
        console.error(
          'Error Firebase:',
          error.code,
          error.message
        );

        return 'No fue posible completar la operación. Revisa la configuración de Firebase.';
    }
  }
}