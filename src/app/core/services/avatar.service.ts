import { Injectable } from '@angular/core';
import { ref, update } from 'firebase/database';
import { firebaseDatabase } from '../firebase/firebase.config';
import { AVATAR_CATALOG } from '../config/avatar.catalog';
import { AvatarOption } from '../models/avatar.model';

@Injectable({
  providedIn: 'root',
})
export class AvatarService {
  private readonly database = firebaseDatabase;

  getAvatars(): AvatarOption[] {
    return AVATAR_CATALOG.map((avatar) => ({ ...avatar }));
  }

  getAvatar(avatarId: string | null | undefined): AvatarOption {
    const avatar = AVATAR_CATALOG.find((item) => item.id === avatarId);
    return avatar ?? AVATAR_CATALOG[0];
  }

  getAvatarUrl(avatarId: string | null | undefined): string {
    return this.getAvatar(avatarId).imageUrl;
  }

  isValidAvatar(avatarId: string): boolean {
    return AVATAR_CATALOG.some((avatar) => avatar.id === avatarId);
  }

  async selectAvatar(uid: string, avatarId: string): Promise<void> {
    if (!this.isValidAvatar(avatarId)) {
      throw new Error('El avatar seleccionado no existe.');
    }

    await update(ref(this.database, `users/${uid}`), { avatarId });
  }
}
