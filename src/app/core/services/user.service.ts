import {
  Injectable,
} from '@angular/core';

import {
  DataSnapshot,
  get,
  onValue,
  ref,
  update,
} from 'firebase/database';

import {
  firebaseDatabase,
} from '../firebase/firebase.config';

import {
  UserProfile,
} from '../models/user-profile.model';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private readonly database =
    firebaseDatabase;

  async getUserProfile(
    uid: string
  ): Promise<UserProfile | null> {
    const userReference = ref(
      this.database,
      `users/${uid}`
    );

    const snapshot =
      await get(userReference);

    if (!snapshot.exists()) {
      return null;
    }

    return snapshot.val() as UserProfile;
  }

  observeUserProfile(
    uid: string,
    callback: (
      profile: UserProfile | null
    ) => void
  ): () => void {
    const userReference = ref(
      this.database,
      `users/${uid}`
    );

    return onValue(
      userReference,
      (snapshot: DataSnapshot) => {
        if (!snapshot.exists()) {
          callback(null);
          return;
        }

        callback(
          snapshot.val() as UserProfile
        );
      },
      (error) => {
        console.error(
          'Error leyendo perfil:',
          error
        );

        callback(null);
      }
    );
  }

  async updateUserProfile(
    uid: string,
    data: Partial<UserProfile>
  ): Promise<void> {
    const userReference = ref(
      this.database,
      `users/${uid}`
    );

    await update(
      userReference,
      data
    );
  }
}