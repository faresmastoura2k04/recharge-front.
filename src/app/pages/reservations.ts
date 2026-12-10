import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ReservationService } from '../service/reservation.service';
import { Reservation, StatutReservation } from '../core/models';
import { toLocalDateTime } from '../core/format';
import { ToastService } from '../core/toast.service';
import { StatusBadge } from '../shared/status-badge';

@Component({
  selector: 'app-reservations',
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink, StatusBadge],
  template: `
    <div class="page-head">
      <div><div class="eyebrow">Activité</div><h1>Réservations</h1>
        <div class="sub">Modifier un créneau, annuler (PATCH) ou supprimer une réservation.</div></div>
      <a routerLink="/reserver"><button>⚡ Nouvelle réservation</button></a>
    </div>
    <div class="card">
      <div class="row" style="margin-bottom:14px">
        @for (f of filtres; track f.v) {
          <button class="sm" [class.ghost]="filtre() !== f.v" (click)="filtre.set(f.v)">{{ f.l }} ({{ count(f.v) }})</button>
        }
      </div>
      @if (filtered().length) {
        <div class="table-wrap"><table>
          <thead><tr><th>#</th><th>Client</th><th>Véhicule</th><th>Borne</th><th>Créneau</th><th>Statut</th><th class="num">Montant</th><th></th></tr></thead>
          <tbody>
            @for (r of filtered(); track r.id) {
              <tr>
                <td>{{ r.id }}</td>
                <td class="nw"><a [routerLink]="['/utilisateurs', r.utilisateur.id]">{{ r.utilisateur.prenom }} {{ r.utilisateur.nom }}</a></td>
                <td class="nw">{{ r.vehicule.marque }} {{ r.vehicule.modele }}</td>
                <td class="nw">{{ r.borne.code }}<div class="muted" style="font-size:12.5px">{{ r.borne.station?.nom }}</div></td>
                <td class="nw">{{ r.dateDebut | date: 'dd/MM/yy' }}<div class="muted" style="font-size:12.5px">{{ r.dateDebut | date: 'HH:mm' }} → {{ r.dateFin | date: 'HH:mm' }}</div></td>
                <td><app-status [value]="r.statut" /></td>
                <td class="num nw"><strong>{{ r.montant | currency: 'TND' : 'symbol' : '1.2-2' }}</strong></td>
                <td><div class="actions">
                  @if (r.statut === 'CONFIRMEE') {
                    <button class="ghost sm" (click)="openEdit(r)">Modifier</button>
                    <button class="ghost sm" (click)="annuler(r)">Annuler</button>
                  }
                  <button class="danger sm" (click)="remove(r)">Supprimer</button>
                </div></td>
              </tr>
            }
          </tbody>
        </table></div>
      } @else { <div class="empty">Aucune réservation.</div> }
    </div>

    @if (edit(); as r) {
      <div class="overlay" (click)="edit.set(null)">
        <form class="modal" (click)="$event.stopPropagation()" (ngSubmit)="saveEdit(r)">
          <h2>Modifier la réservation #{{ r.id }}</h2>
          <p class="muted" style="margin-top:-6px">Borne {{ r.borne.code }} · le montant est recalculé par le backend (durée × tarif).</p>
          <div class="grid g2">
            <label>Début <input type="datetime-local" name="debut" [(ngModel)]="debut" required></label>
            <label>Fin <input type="datetime-local" name="fin" [(ngModel)]="fin" required></label>
          </div>
          <div class="foot"><button type="button" class="ghost" (click)="edit.set(null)">Fermer</button>
            <button type="submit">Enregistrer</button></div>
        </form>
      </div>
    }
  `,
})
export class Reservations {
  private reservationService = inject(ReservationService);
  private toast = inject(ToastService);
  items = signal<Reservation[]>([]);
  filtre = signal<StatutReservation | 'TOUTES'>('TOUTES');
  edit = signal<Reservation | null>(null);
  debut = '';
  fin = '';
  filtres: { v: StatutReservation | 'TOUTES'; l: string }[] = [
    { v: 'TOUTES', l: 'Toutes' }, { v: 'CONFIRMEE', l: 'Confirmées' },
    { v: 'ANNULEE', l: 'Annulées' }, { v: 'TERMINEE', l: 'Terminées' },
  ];
  filtered = computed(() => {
    const f = this.filtre();
    const list = [...this.items()].sort((a, b) => b.id - a.id);
    return f === 'TOUTES' ? list : list.filter(r => r.statut === f);
  });

  constructor() { this.load(); }
  load() { this.reservationService.reservations().subscribe(r => this.items.set(r)); }
  count(v: string) { return v === 'TOUTES' ? this.items().length : this.items().filter(r => r.statut === v).length; }

  openEdit(r: Reservation) {
    this.debut = r.dateDebut.slice(0, 16);
    this.fin = r.dateFin.slice(0, 16);
    this.edit.set(r);
  }

  saveEdit(r: Reservation) {
    this.reservationService.modifierReservation(r.id, toLocalDateTime(this.debut), toLocalDateTime(this.fin)).subscribe(() => {
      this.toast.success('Réservation modifiée');
      this.edit.set(null);
      this.load();
    });
  }

  annuler(r: Reservation) {
    if (!confirm(`Annuler la réservation #${r.id} ?`)) return;
    this.reservationService.annulerReservation(r.id).subscribe(() => { this.toast.success('Réservation annulée'); this.load(); });
  }

  remove(r: Reservation) {
    if (!confirm(`Supprimer définitivement la réservation #${r.id} ?`)) return;
    this.reservationService.deleteReservation(r.id).subscribe(() => { this.toast.success('Réservation supprimée (204)'); this.load(); });
  }
}
