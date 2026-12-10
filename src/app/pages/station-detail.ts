import { Component, computed, inject, input, signal, OnInit } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BorneService } from '../service/borne.service';
import { EquipementService } from '../service/equipement.service';
import { StationService } from '../service/station.service';
import { Borne, Equipement, Station, STATUTS_BORNE, StatutBorne } from '../core/models';
import { ToastService } from '../core/toast.service';
import { BorneForm } from '../shared/borne-form';

@Component({
  selector: 'app-station-detail',
  imports: [CurrencyPipe, FormsModule, RouterLink, BorneForm],
  template: `
    @if (station(); as s) {
      <div class="page-head">
        <div><div class="eyebrow"><a routerLink="/stations">← Stations</a></div>
          <h1>{{ s.nom }}</h1><div class="sub">{{ s.adresse }}, {{ s.ville }}</div></div>
        <button (click)="formBorne.set({})">+ Ajouter une borne</button>
      </div>

      <div class="grid g3">
        <div class="card kpi"><div class="label">Bornes</div><div class="value">{{ bornes().length }}</div>
          <div class="hint">{{ dispo() }} disponible(s)</div></div>
        <div class="card kpi"><div class="label">Puissance installée</div><div class="value">{{ puissance() }} kW</div></div>
        <div class="card kpi"><div class="label">Chiffre d'affaires</div>
          <div class="value">{{ ca() | currency: 'TND' : 'symbol' : '1.2-2' }}</div>
          <div class="hint">/api/stations/{{ s.id }}/chiffre-affaires</div></div>
      </div>

      <div class="card mt">
        <h2>Équipements <span class="muted" style="font-weight:400;font-size:13px">· relation Many-to-Many</span></h2>
        <div class="row">
          @for (e of s.equipements; track e.id) { <span class="chip">{{ e.libelle }}</span> }
          @empty { <span class="muted">Aucun équipement.</span> }
          <span class="spacer"></span>
          <select [(ngModel)]="equipementId" style="width:220px">
            <option [ngValue]="null">Choisir un équipement…</option>
            @for (e of equipementsDispo(); track e.id) { <option [ngValue]="e.id">{{ e.libelle }}</option> }
          </select>
          <button class="ghost" [disabled]="!equipementId" (click)="addEquipement()">Associer</button>
        </div>
      </div>

      <div class="card mt">
        <h2>Bornes de la station</h2>
        @if (bornes().length) {
          <table>
            <thead><tr><th>Code</th><th>Connecteur</th><th class="num">Puissance</th><th class="num">Tarif / h</th><th>Statut</th><th></th></tr></thead>
            <tbody>
              @for (b of bornes(); track b.id) {
                <tr>
                  <td><strong>{{ b.code }}</strong></td>
                  <td><span class="conn">{{ b.typeConnecteur }}</span></td>
                  <td class="num">{{ b.puissanceKw }} kW</td>
                  <td class="num">{{ b.tarifHoraire | currency: 'TND' : 'symbol' : '1.2-2' }}</td>
                  <td>
                    <select [ngModel]="b.statut" (ngModelChange)="changerStatut(b, $event)" style="padding:4px 8px">
                      @for (st of statuts; track st) { <option [value]="st">{{ st }}</option> }
                    </select>
                  </td>
                  <td><div class="actions">
                    <button class="ghost sm" (click)="formBorne.set(b)">Modifier</button>
                    <button class="danger sm" (click)="removeBorne(b)">Supprimer</button>
                  </div></td>
                </tr>
              }
            </tbody>
          </table>
        } @else { <div class="empty">Aucune borne dans cette station.</div> }
      </div>

      @if (formBorne(); as fb) {
        <app-borne-form [borne]="fb.id ? $any(fb) : null" [stationId]="s.id!" (saved)="formBorne.set(null); load()" (closed)="formBorne.set(null)" />
      }
    }
  `,
})
export class StationDetail implements OnInit {
  private borneService = inject(BorneService);
  private equipementService = inject(EquipementService);
  private stationService = inject(StationService);
  private toast = inject(ToastService);
  id = input.required<string>();

  station = signal<Station | null>(null);
  bornes = signal<Borne[]>([]);
  equipements = signal<Equipement[]>([]);
  ca = signal(0);
  formBorne = signal<Partial<Borne> | null>(null);
  equipementId: number | null = null;
  statuts = STATUTS_BORNE;

  dispo = computed(() => this.bornes().filter(b => b.statut === 'DISPONIBLE').length);
  puissance = computed(() => this.bornes().reduce((s, b) => s + b.puissanceKw, 0));
  equipementsDispo = computed(() => {
    const has = new Set((this.station()?.equipements ?? []).map(e => e.id));
    return this.equipements().filter(e => !has.has(e.id));
  });

  ngOnInit() {
    this.load();
    this.equipementService.equipements().subscribe(e => this.equipements.set(e));
  }

  load() {
    const id = Number(this.id());
    this.stationService.station(id).subscribe(s => this.station.set(s));
    this.borneService.bornes().subscribe(b => this.bornes.set(b.filter(x => x.station?.id === id)));
    this.stationService.chiffreAffaires(id).subscribe(c => this.ca.set(Number(c.chiffreAffaires) || 0));
  }

  addEquipement() {
    this.stationService.addEquipementToStation(Number(this.id()), this.equipementId!).subscribe(s => {
      this.station.set(s);
      this.equipementId = null;
      this.toast.success('Équipement associé');
    });
  }

  changerStatut(b: Borne, statut: StatutBorne) {
    this.borneService.changerStatutBorne(b.id!, statut).subscribe(res => {
      this.bornes.update(list => list.map(x => (x.id === res.id ? res : x)));
      this.toast.success(`Borne ${b.code} → ${statut} (PATCH)`);
    });
  }

  removeBorne(b: Borne) {
    if (!confirm(`Supprimer la borne ${b.code} ?`)) return;
    this.borneService.deleteBorne(b.id!).subscribe(() => { this.toast.success('Borne supprimée'); this.load(); });
  }
}
