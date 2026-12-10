import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Toasts } from './shared/toasts';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Toasts],
  templateUrl: './app.html',
})
export class App {
  links = [
    { to: '/', label: 'Tableau de bord', icon: '◧', exact: true },
    { to: '/reserver', label: 'Réserver', icon: '⚡', exact: false },
    { to: '/reservations', label: 'Réservations', icon: '☰', exact: false },
    { to: '/stations', label: 'Stations', icon: '⌂', exact: false },
    { to: '/bornes', label: 'Bornes', icon: '⏻', exact: false },
    { to: '/equipements', label: 'Équipements', icon: '✦', exact: false },
    { to: '/utilisateurs', label: 'Utilisateurs', icon: '☺', exact: false },
  ];
}
