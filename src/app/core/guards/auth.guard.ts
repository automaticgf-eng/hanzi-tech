import { inject } from '@angular/core';
import {
  CanActivateChildFn,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { AuthService } from '../services/auth.service';

async function verifyAuthentication( state: RouterStateSnapshot ):
  Promise<boolean | UrlTree> {
  const authService = inject(AuthService);
  const router = inject(Router);
  const user = await authService.waitForAuthState();
  if (user) {
    return true;
  }
  return router.createUrlTree( ['/login'],
    {
      queryParams: {
        returnUrl: state.url,
      },
    }
  );
}

export const authGuard: CanActivateFn = ( _route, state ) => verifyAuthentication(state);

export const authChildGuard: CanActivateChildFn = ( _childRoute, state ) => verifyAuthentication(state);