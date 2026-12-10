import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BorneService } from '../service/borne.service';
import { Borne, STATUTS_BORNE, StatutBorne, TYPES_CONNECTEUR, TypeConnecteur } from '../core/models';
import { nextHour, toLocalDateTime } from '../core/format';
import { ToastService } from '../core/toast.service';
import { BorneForm } from '../shared/borne-form';

type Tab = 'toutes' | 'recherche' | 'disponibles';

@Component({
  selector: 'app-bornes',
  imports: [CurrencyPipe, FormsModule, RouterLink, BorneForm],
  template: `
    <div class="page-head">
      <div><div class="eyebrow">Infrastructure</div><h1>Bornes de recharge</h1>
        <div class="sub">Liste, recherche par connecteur et disponibilité sur un créneau.</div></div>
    </div>

    <div class="tabs">
      <button [class.on]="tab() === 'toutes'" (click)="setTab('toutes')">Toutes les bornes</button>
      <button [class.on]="tab() === 'recherche'" (click)="setTab('recherche')">Recherche connecteur / puissance</button>
      <button [class.on]="tab() === 'disponibles'" (click)="setTab('disponibles')">Disponibles sur un créneau</button>
    </div>

    @if (tab() === 'recherche') {
      <div class="card" style="margin-bottom:16px">
        <div class="muted" style="font-size:13px;margin-bottom:12px">GET /api/bornes/recherche · requête dérivée findByTypeConnecteurAndPuissanceKwGreaterThanEqual</div>
        <div class="form-grid">
          <label>Type de connecteur
            <select [(ngModel)]="type">@for (t of types; track t) { <option [value]="t">{{ t }}</option> }</select></label>
          <label>Puissance minimale (kW) <input type="number" min="0" [(ngModel)]="puissanceMin"></label>
          <button (click)="rechercher()">Rechercher</button>
        </div>
      </div>
    }
    @if (tab() === 'disponibles') {
      <div class="card" style="margin-bottom:16px">
        <div class="muted" style="font-size:13px;margin-bottom:12px">GET /api/bornes/disponibles · JPQL avec NOT EXISTS</div>
        <div class="form-grid">
          <label>Ville <input [(ngModel)]="ville" placeholder="Tunis"></label>
          <label>Début <input type="datetime-local" [(ngModel)]="debut"></label>
          <label>Fin <input type="datetime-local" [(ngModel)]="fin"></label>
          <button (click)="disponibles()" [disabled]="!ville">Vérifier</button>
        </div>
      </div>
    }

    <div class="card">
      @if (searched() || tab() === 'toutes') {
        @if (items().length) {
          <div class="table-wrap"><table>
            <thead><tr><th>Code</th><th>Station</th><th>Connecteur</th><th class="num">Puissance</th><th class="num">Tarif / h</th><th>Statut</th><th></th></tr></thead>
            <tbody>
              @for (b of items(); track b.id) {
                <tr>
                  <td><strong>{{ b.code }}</strong></td>
                  <td><a [routerLink]="['/stations', b.station?.id]">{{ b.station?.nom }}</a> <span class="muted">· {{ b.station?.ville }}</span></td>
                  <td><span class="conn">{{ b.typeConnecteur }}</span></td>
                  <td class="num">{{ b.puissanceKw }} kW</td>
                  <td class="num">{{ b.tarifHoraire | currency: 'TND' : 'symbol' : '1.2-2' }}</td>
                  <td>
                    <select [ngModel]="b.statut" (ngModelChange)="changerStatut(b, $event)" style="padding:4px 8px">
                      @for (st of statuts; track st) { <option [value]="st">{{ st }}</option> }
                    </select>
                  </td>
                  <td><div class="actions">
                    @if (tab() === 'disponibles') {
                      <a [routerLink]="['/reserver']" [queryParams]="{ borne: b.id, debut: debut, fin: fin }"><button class="sm">Réserver</button></a>
                    }
                    <button class="ghost sm" (click)="edit.set(b)">Modifier</button>
                    <button class="danger sm" (click)="remove(b)">Supprimer</button>
                  </div></td>
                </tr>
              }
            </tbody>
          </table></div>
          <div class="muted mt" style="font-size:13px">{{ items().length }} borne(s)</div>
        } @else { <div class="empty">Aucune borne ne correspond.</div> }
      } @else { <div class="empty">Lancez une recherche.</div> }
    </div>

    @if (edit(); as b) {
      <app-borne-form [borne]="b" (saved)="edit.set(null); refresh()" (closed)="edit.set(null)" />
    }
  `,
})
export class Bornes {
  private borneService = inject(BorneService);
  private toast = inject(ToastService);
  tab = signal<Tab>('toutes');
  items = signal<Borne[]>([]);
  searched = signal(false);
  edit = signal<Borne | null>(null);
  types = TYPES_CONNECTEUR;
  statuts = STATUTS_BORNE;

  type: TypeConnecteur = 'CCS';
  puissanceMin = 0;
  ville = '';
  debut = nextHour(1);
  fin = nextHour(3);

  constructor() { this.refresh(); }

  setTab(t: Tab) {
    this.tab.set(t);
    this.searched.set(false);
    this.items.set([]);
    if (t === 'toutes') this.refresh();
  }

  refresh() {
    if (this.tab() === 'toutes') this.borneService.bornes().subscribe(b => this.items.set(b));
    else if (this.tab() === 'recherche') this.rechercher();
    else this.disponibles();
  }

  rechercher() {
    this.borneService.rechercheBornes(this.type, Number(this.puissanceMin) || 0)
      .subscribe(b => { this.items.set(b); this.searched.set(true); });
  }

  disponibles() {
    this.borneService.bornesDisponibles(this.ville.trim(), toLocalDateTime(this.debut), toLocalDateTime(this.fin))
      .subscribe(b => { this.items.set(b); this.searched.set(true); });
  }

  changerStatut(b: Borne, statut: StatutBorne) {
    this.borneService.changerStatutBorne(b.id!, statut).subscribe(res => {
      this.items.update(l => l.map(x => (x.id === res.id ? res : x)));
      this.toast.success(`Borne ${b.code} → ${statut}`);
    });
  }

  remove(b: Borne) {
    if (!confirm(`Supprimer la borne ${b.code} ?`)) return;
    this.borneService.deleteBorne(b.id!).subscribe(() => { this.toast.success('Borne supprimée'); this.refresh(); });
  }
}
