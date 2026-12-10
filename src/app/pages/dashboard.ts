import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { BorneService } from '../service/borne.service';
import { ReservationService } from '../service/reservation.service';
import { StationService } from '../service/station.service';
import { Borne, Reservation, StatStation, Station } from '../core/models';
import { StatusBadge } from '../shared/status-badge';

interface CaRow { station: Station; ca: number; }

@Component({
  selector: 'app-dashboard',
  imports: [CurrencyPipe, DatePipe, RouterLink, StatusBadge],
  template: `
    <div class="page-head">
      <div>
        <div class="eyebrow">Vue d'ensemble</div>
        <h1>Tableau de bord</h1>
        <div class="sub">Données chargées en direct depuis l'API Spring Boot.</div>
      </div>
      <a routerLink="/reserver"><button>⚡ Nouvelle réservation</button></a>
    </div>

    <div class="grid g4">
      <div class="card kpi"><div class="label">Stations</div><div class="value">{{ stations().length }}</div>
        <div class="hint">{{ villes() }} ville(s)</div></div>
      <div class="card kpi"><div class="label">Bornes disponibles</div>
        <div class="value">{{ bornesDispo() }}<span class="muted" style="font-size:18px"> / {{ bornes().length }}</span></div>
        <div class="hint">{{ bornes().length - bornesDispo() }} en maintenance ou hors service</div></div>
      <div class="card kpi"><div class="label">Réservations confirmées</div><div class="value">{{ confirmees() }}</div>
        <div class="hint">{{ reservations().length }} au total</div></div>
      <div class="card kpi"><div class="label">Chiffre d'affaires</div>
        <div class="value">{{ caTotal() | currency: 'TND' : 'symbol' : '1.0-2' }}</div>
        <div class="hint">hors réservations annulées</div></div>
    </div>

    <div class="grid g2 mt">
      <div class="card">
        <h2>Réservations par station</h2>
        <div class="muted" style="font-size:13px;margin:-8px 0 14px">GET /api/reservations/statistiques · JPQL GROUP BY</div>
        @if (stats().length) {
          <div class="bars">
            @for (s of stats(); track s.station) {
              <div class="bar-row">
                <span>{{ s.station }}</span>
                <div class="bar-track"><div class="bar-fill" [style.width.%]="(s.nbReservations / maxStat()) * 100"></div></div>
                <span class="num"><strong>{{ s.nbReservations }}</strong></span>
              </div>
            }
          </div>
        } @else { <div class="empty">Aucune réservation pour l'instant.</div> }
      </div>

      <div class="card">
        <h2>Chiffre d'affaires par station</h2>
        <div class="muted" style="font-size:13px;margin:-8px 0 14px">GET /api/stations/{{ '{' }}id{{ '}' }}/chiffre-affaires · JPQL SUM + COALESCE</div>
        @if (ca().length) {
          <table>
            <thead><tr><th>Station</th><th>Ville</th><th class="num">CA</th></tr></thead>
            <tbody>
              @for (r of ca(); track r.station.id) {
                <tr><td><a [routerLink]="['/stations', r.station.id]">{{ r.station.nom }}</a></td>
                  <td>{{ r.station.ville }}</td>
                  <td class="num"><strong>{{ r.ca | currency: 'TND' : 'symbol' : '1.2-2' }}</strong></td></tr>
              }
            </tbody>
          </table>
        } @else { <div class="empty">Aucune station.</div> }
      </div>
    </div>

    <div class="card mt">
      <div class="row"><h2>Dernières réservations</h2><span class="spacer"></span><a routerLink="/reservations">Tout voir →</a></div>
      @if (recent().length) {
        <div class="table-wrap"><table>
          <thead><tr><th>#</th><th>Client</th><th>Borne</th><th>Début</th><th>Fin</th><th>Statut</th><th class="num">Montant</th></tr></thead>
          <tbody>
            @for (r of recent(); track r.id) {
              <tr>
                <td>{{ r.id }}</td>
                <td>{{ r.utilisateur.prenom }} {{ r.utilisateur.nom }}</td>
                <td>{{ r.borne.code }} <span class="muted">· {{ r.borne.station?.nom }}</span></td>
                <td>{{ r.dateDebut | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td>{{ r.dateFin | date: 'HH:mm' }}</td>
                <td><app-status [value]="r.statut" /></td>
                <td class="num">{{ r.montant | currency: 'TND' : 'symbol' : '1.2-2' }}</td>
              </tr>
            }
          </tbody>
        </table></div>
      } @else { <div class="empty">Aucune réservation.</div> }
    </div>
  `,
})
export class Dashboard {
  private borneService = inject(BorneService);
  private reservationService = inject(ReservationService);
  private stationService = inject(StationService);
  stations = signal<Station[]>([]);
  bornes = signal<Borne[]>([]);
  reservations = signal<Reservation[]>([]);
  stats = signal<StatStation[]>([]);
  ca = signal<CaRow[]>([]);

  villes = computed(() => new Set(this.stations().map(s => s.ville.toLowerCase())).size);
  bornesDispo = computed(() => this.bornes().filter(b => b.statut === 'DISPONIBLE').length);
  confirmees = computed(() => this.reservations().filter(r => r.statut === 'CONFIRMEE').length);
  caTotal = computed(() => this.ca().reduce((s, r) => s + r.ca, 0));
  maxStat = computed(() => Math.max(1, ...this.stats().map(s => s.nbReservations)));
  recent = computed(() =>
    [...this.reservations()].sort((a, b) => b.id - a.id).slice(0, 6));

  constructor() {
    this.borneService.bornes().subscribe(b => this.bornes.set(b));
    this.reservationService.reservations().subscribe(r => this.reservations.set(r));
    this.reservationService.statistiques().subscribe(s => this.stats.set(s));
    this.stationService.stations().pipe(
      switchMap(st => {
        this.stations.set(st);
        if (!st.length) return of([] as CaRow[]);
        return forkJoin(st.map(s => this.stationService.chiffreAffaires(s.id!).pipe(
          map(c => ({ station: s, ca: Number(c.chiffreAffaires) || 0 })))));
      }),
    ).subscribe(rows => this.ca.set(rows.sort((a, b) => b.ca - a.ca)));
  }
}
