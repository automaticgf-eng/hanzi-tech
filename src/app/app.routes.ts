import {
  Routes,
} from '@angular/router';
import {
  authChildGuard,
  authGuard,
} from './core/guards/auth.guard';
import {
  publicGuard,
} from './core/guards/public.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [publicGuard],
    loadComponent: () =>
      import(
        './pages/auth/login/login.page'
      ).then(
        (m) => m.LoginPage
      ),
  },
  {
    path: 'register',
    canActivate: [publicGuard],
    loadComponent: () =>
      import(
        './pages/auth/register/register.page'
      ).then(
        (m) => m.RegisterPage
      ),
  },
  {
    path: 'app',
    canActivate: [authGuard],
    canActivateChild: [
      authChildGuard,
    ],
    loadComponent: () =>
      import(
        './pages/tabs/tabs.page'
      ).then(
        (m) => m.TabsPage
      ),
    children: [
      {
        path:
          'learn/course/:courseId/lesson/:lessonId/exercises',
        loadComponent: () =>
          import(
            './pages/exercise/exercise.page'
          ).then(
            (m) => m.ExercisePage
          ),
      },
      {
        path:
          'learn/course/:courseId/lesson/:lessonId',
        loadComponent: () =>
          import(
            './pages/lesson-detail/lesson-detail.page'
          ).then(
            (m) =>
              m.LessonDetailPage
          ),
      },
      {
        path: 'profile/avatars',
        loadComponent: () =>
          import(
            './pages/avatar-selector/avatar-selector.page'
          ).then(
            (m) =>
              m.AvatarSelectorPage
          ),
      },
      {
        path: 'home',
        loadComponent: () =>
          import(
            './home/home.page'
          ).then(
            (m) => m.HomePage
          ),
      },
      {
        path: 'learn',
        loadComponent: () =>
          import(
            './pages/learn/learn.page'
          ).then(
            (m) => m.LearnPage
          ),
      },
      {
        path: 'badges',
        loadComponent: () =>
          import(
            './pages/badges/badges.page'
          ).then(
            (m) => m.BadgesPage
          ),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import(
            './pages/profile/profile.page'
          ).then(
            (m) => m.ProfilePage
          ),
      },
      {
        path: '',
        redirectTo: 'home',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
