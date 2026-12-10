import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/dashboard').then(m => m.Dashboard), title: 'Tableau de bord' },
  { path: 'stations', loadComponent: () => import('./pages/stations').then(m => m.Stations), title: 'Stations' },
  { path: 'stations/:id', loadComponent: () => import('./pages/station-detail').then(m => m.StationDetail), title: 'Station' },
  { path: 'bornes', loadComponent: () => import('./pages/bornes').then(m => m.Bornes), title: 'Bornes' },
  { path: 'equipements', loadComponent: () => import('./pages/equipements').then(m => m.Equipements), title: 'Équipements' },
  { path: 'utilisateurs', loadComponent: () => import('./pages/utilisateurs').then(m => m.Utilisateurs), title: 'Utilisateurs' },
  { path: 'utilisateurs/:id', loadComponent: () => import('./pages/utilisateur-detail').then(m => m.UtilisateurDetail), title: 'Utilisateur' },
  { path: 'reservations', loadComponent: () => import('./pages/reservations').then(m => m.Reservations), title: 'Réservations' },
  { path: 'reserver', loadComponent: () => import('./pages/reserver').then(m => m.Reserver), title: 'Nouvelle réservation' },
  { path: '**', redirectTo: '' },
];
