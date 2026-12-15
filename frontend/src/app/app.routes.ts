import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    title: 'Iniciar sesión',
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage)
  },
  {
    path: 'dashboard',
    title: 'Inicio',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/dashboard/dashboard.page').then((m) => m.DashboardPage)
  },
  {
    path: 'entradas',
    title: 'Entradas',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/entries/entries.page').then((m) => m.EntriesPage)
  },
  {
    path: 'bitacora',
    title: 'Bitácora',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/bitacora/bitacora.page').then((m) => m.BitacoraPage)
  },
  {
    path: 'editar/:id',
    title: 'Editar entrada',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/edit-entry/edit-entry.page').then((m) => m.EditEntryPage)
  },
  {
    path: 'usuarios',
    title: 'Usuarios',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/users/users.page').then((m) => m.UsersPage)
  },
  {
    path: 'usuarios/nuevo',
    title: 'Nuevo usuario',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/user-form/user-form.page').then((m) => m.UserFormPage)
  },
  {
    path: 'usuarios/editar/:id',
    title: 'Editar usuario',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/user-form/user-form.page').then((m) => m.UserFormPage)
  },
  {
    path: 'informes',
    title: 'Informes',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/reports/reports.page').then((m) => m.ReportsPage)
  },
  {
    path: 'catalogos',
    title: 'Catálogos',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/catalogs/catalogs.page').then((m) => m.CatalogsPage)
  },
  {
    path: 'inventario/nuevo',
    title: 'Nuevo inventario',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/inventory-form/inventory-form.page').then((m) => m.InventoryFormPage)
  },
  {
    path: 'inventario/editar/:id',
    title: 'Editar inventario',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/inventory-form/inventory-form.page').then((m) => m.InventoryFormPage)
  },
  {
    path: 'inventario/:id/reporte',
    title: 'Reporte de inventario',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/inventory-report/inventory-report.page').then((m) => m.InventoryReportPage)
  },
  {
    path: 'inventario',
    title: 'Inventario',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/inventory/inventory.page').then((m) => m.InventoryPage)
  },
  { path: '**', redirectTo: 'login' }
];
