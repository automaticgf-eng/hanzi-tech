import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const publicGuard: CanActivateFn =
  async () => {
    const authService =
      inject(AuthService);
    const router =
      inject(Router);
    const user =
      await authService.waitForAuthState();
    if (!user) {
      return true;
    }
    return router.parseUrl(
      '/app/home'
    );
  };