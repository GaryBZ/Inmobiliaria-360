import { Routes } from '@angular/router';
import { PagePlaceholderComponent } from './shared/components/page-placeholder.component';
import { adminGuard, authGuard, staffGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'back-office/dashboard' },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login.component').then((module) => module.LoginComponent),
  },
  {
    path: 'mi-portal',
    canActivate: [authGuard],
    loadComponent: () => import('./features/auth/tenant-portal.component').then((module) => module.TenantPortalComponent),
  },
  {
    path: 'back-office',
    canActivate: [authGuard, staffGuard],
    loadComponent: () =>
      import('./features/back-office/admin-shell.component').then((module) => module.AdminShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/back-office/admin-dashboard.component').then((module) => module.AdminDashboardComponent),
      },
      ...['inmuebles', 'propietarios', 'oficinas', 'arrendatarios', 'contratos', 'pagos', 'garantias', 'visitas'].map((resource) => ({
        path: resource,
        canActivate: resource === 'garantias' ? [adminGuard] : [],
        data: { resource },
        loadComponent: () =>
          import('./features/back-office/admin-resource.component').then((module) => module.AdminResourceComponent),
      })),
      {
        path: 'usuarios',
        canActivate: [adminGuard],
        data: { resource: 'usuarios' },
        loadComponent: () =>
          import('./features/back-office/admin-resource.component').then((module) => module.AdminResourceComponent),
      },
      {
        path: 'consultas',
        data: { title: 'Consultas avanzadas' },
        loadComponent: () =>
          import('./features/back-office/admin-reports.component').then((module) => module.AdminReportsComponent),
      },
      {
        path: 'reportes',
        data: { title: 'Reportes administrativos' },
        loadComponent: () =>
          import('./features/back-office/admin-reports.component').then((module) => module.AdminReportsComponent),
      },
    ],
  },
  {
    path: 'dashboard',
    redirectTo: 'back-office/dashboard',
  },
  {
    path: 'catalogo',
    loadComponent: () =>
      import('./features/catalogo/catalogo.component').then((module) => module.CatalogoComponent),
  },
  {
    path: 'catalogo/:id',
    loadComponent: () =>
      import('./features/catalogo/catalogo.component').then((module) => module.CatalogoComponent),
  },
  {
    path: 'mantenimiento',
    redirectTo: 'back-office/inmuebles',
  },
  {
    path: 'visitas',
    redirectTo: 'back-office/visitas',
  },
  {
    path: 'reportes',
    redirectTo: 'back-office/reportes',
  },
  {
    path: 'reportes/:id',
    redirectTo: 'back-office/reportes',
  },
  {
    path: '**',
    component: PagePlaceholderComponent,
    data: {
      title: 'Página no encontrada',
      description: 'La ruta solicitada no existe.',
      notFound: true,
    },
  },
];
