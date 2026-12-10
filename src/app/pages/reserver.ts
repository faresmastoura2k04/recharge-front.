import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { BorneService } from '../service/borne.service';
import { ReservationService } from '../service/reservation.service';
import { UtilisateurService } from '../service/utilisateur.service';
import { VehiculeService } from '../service/vehicule.service';
import { Borne, Utilisateur, Vehicule } from '../core/models';
import { nextHour, toLocalDateTime } from '../core/format';
import { ToastService } from '../core/toast.service';

/**
 * Parcours de réservation en 4 étapes. Le backend applique les règles métier :
 * véhicule du client, connecteur compatible, borne DISPONIBLE, pas de chevauchement, durée ≤ 8 h.
 * L'interface les anticipe (filtre des bornes compatibles + disponibles) pour éviter les 409.
 */
@Component({
  selector: 'app-reserver',
  imports: [CurrencyPipe, DecimalPipe, FormsModule],
  template: `
    <div class="page-head">
      <div><div class="eyebrow">Réservation</div><h1>Réserver une borne</h1>
        <div class="sub">POST /api/reservations · le montant est calculé par le backend.</div></div>
    </div>

    <div class="grid" style="grid-template-columns: 1fr 320px; align-items:start">
      <div class="stack">
        <div class="card step" [class.done]="user()">
          <div class="step-n">1</div>
          <div class="step-body">
            <h3>Client</h3>
            <select [ngModel]="user()?.id ?? null" (ngModelChange)="selectUser($event)" style="width:100%">
              <option [ngValue]="null">Choisir un utilisateur…</option>
              @for (u of users(); track u.id) { <option [ngValue]="u.id">{{ u.prenom }} {{ u.nom }} · {{ u.email }}</option> }
            </select>
          </div>
        </div>

        <div class="card step" [class.done]="vehicule()">
          <div class="step-n">2</div>
          <div class="step-body">
            <h3>Véhicule</h3>
            @if (!user()) { <div class="muted">Choisissez d'abord un client.</div> }
            @else if (!vehicules().length) { <div class="notice">Ce client n'a aucun véhicule : ajoutez-en un depuis sa fiche.</div> }
            @else {
              <div class="pick">
                @for (v of vehicules(); track v.id) {
                  <button type="button" [class.sel]="vehicule()?.id === v.id" (click)="vehicule.set(v); search()">
                    <strong>{{ v.marque }} {{ v.modele }}</strong>
                    <small>{{ v.immatriculation }} · <span class="conn">{{ v.typeConnecteur }}</span></small>
                  </button>
                }
              </div>
            }
          </div>
        </div>

        <div class="card step" [class.done]="debut && fin && dureeOk()">
          <div class="step-n">3</div>
          <div class="step-body">
            <h3>Créneau et ville</h3>
            <div class="form-grid">
              <label>Ville <input [(ngModel)]="ville" (change)="search()" placeholder="Tunis"></label>
              <label>Début <input type="datetime-local" [(ngModel)]="debut" (change)="search()"></label>
              <label>Fin <input type="datetime-local" [(ngModel)]="fin" (change)="search()"></label>
            </div>
            @if (!dureeOk()) { <div class="notice mt">La durée doit être comprise entre 0 et 8 heures.</div> }
          </div>
        </div>

        <div class="card step" [class.done]="borne()">
          <div class="step-n">4</div>
          <div class="step-body">
            <h3>Borne disponible et compatible</h3>
            @if (!vehicule() || !ville.trim()) { <div class="muted">Choisissez un véhicule et une ville.</div> }
            @else if (loading()) { <div class="muted">Recherche…</div> }
            @else if (!compatibles().length) {
              <div class="notice">Aucune borne {{ vehicule()!.typeConnecteur }} libre à {{ ville }} sur ce créneau
                ({{ dispos().length }} borne(s) libre(s) avec un autre connecteur).</div>
            } @else {
              <div class="pick">
                @for (b of compatibles(); track b.id) {
                  <button type="button" [class.sel]="borne()?.id === b.id" (click)="borne.set(b)">
                    <strong>{{ b.code }}</strong> · {{ b.puissanceKw }} kW
                    <small>{{ b.station?.nom }} · {{ b.tarifHoraire | currency: 'TND' : 'symbol' : '1.2-2' }}/h</small>
                  </button>
                }
              </div>
            }
          </div>
        </div>
      </div>

      <div class="card summary" style="position:sticky; top:20px">
        <div style="color:#8fb3ad;font-size:13px">Montant estimé</div>
        <div class="big">{{ estimation() | currency: 'TND' : 'symbol' : '1.2-2' }}</div>
        <dl>
          <dt>Client</dt><dd>{{ user() ? user()!.prenom + ' ' + user()!.nom : '—' }}</dd>
          <dt>Véhicule</dt><dd>{{ vehicule() ? vehicule()!.marque + ' ' + vehicule()!.modele : '—' }}</dd>
          <dt>Borne</dt><dd>{{ borne()?.code ?? '—' }}</dd>
          <dt>Station</dt><dd>{{ borne()?.station?.nom ?? '—' }}</dd>
          <dt>Durée</dt><dd>{{ heures() > 0 ? (heures() | number: '1.0-2') + ' h' : '—' }}</dd>
        </dl>
        <button style="width:100%" [disabled]="!canSubmit() || submitting()" (click)="submit()">Confirmer la réservation</button>
      </div>
    </div>
  `,
})
export class Reserver implements OnInit {
  private borneService = inject(BorneService);
  private reservationService = inject(ReservationService);
  private utilisateurService = inject(UtilisateurService);
  private vehiculeService = inject(VehiculeService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  users = signal<Utilisateur[]>([]);
  user = signal<Utilisateur | null>(null);
  vehicules = signal<Vehicule[]>([]);
  vehicule = signal<Vehicule | null>(null);
  dispos = signal<Borne[]>([]);
  borne = signal<Borne | null>(null);
  loading = signal(false);
  submitting = signal(false);
  /** Valeurs du créneau en signal pour recalculer l'estimation */
  private range = signal({ debut: nextHour(1), fin: nextHour(3) });
  ville = '';
  private wantedBorne: number | null = null;

  get debut() { return this.range().debut; }
  set debut(v: string) { this.range.update(r => ({ ...r, debut: v })); }
  get fin() { return this.range().fin; }
  set fin(v: string) { this.range.update(r => ({ ...r, fin: v })); }

  heures = computed(() => {
    const { debut, fin } = this.range();
    return (new Date(fin).getTime() - new Date(debut).getTime()) / 3_600_000;
  });
  dureeOk = computed(() => this.heures() > 0 && this.heures() <= 8);
  compatibles = computed(() => this.dispos().filter(b => b.typeConnecteur === this.vehicule()?.typeConnecteur));
  estimation = computed(() => (this.borne() && this.dureeOk() ? this.borne()!.tarifHoraire * this.heures() : 0));
  canSubmit = computed(() => !!(this.user() && this.vehicule() && this.borne() && this.dureeOk()));

  ngOnInit() {
    const qp = this.route.snapshot.queryParamMap;
    if (qp.get('debut')) this.debut = qp.get('debut')!;
    if (qp.get('fin')) this.fin = qp.get('fin')!;
    this.wantedBorne = qp.get('borne') ? Number(qp.get('borne')) : null;
    if (this.wantedBorne) {
      this.borneService.borne(this.wantedBorne).subscribe(b => { this.ville = b.station?.ville ?? ''; this.search(); });
    }
    this.utilisateurService.utilisateurs().subscribe(u => {
      this.users.set(u);
      const pre = Number(qp.get('utilisateur'));
      if (pre) this.selectUser(pre);
    });
  }

  selectUser(id: number | null) {
    this.user.set(this.users().find(u => u.id === id) ?? null);
    this.vehicule.set(null);
    this.borne.set(null);
    this.vehicules.set([]);
    if (id) this.vehiculeService.vehicules(id).subscribe(v => {
      this.vehicules.set(v);
      if (v.length === 1) { this.vehicule.set(v[0]); this.search(); }
    });
  }

  search() {
    this.borne.set(null);
    if (!this.vehicule() || !this.ville.trim() || !this.dureeOk()) { this.dispos.set([]); return; }
    this.loading.set(true);
    this.borneService.bornesDisponibles(this.ville.trim(), toLocalDateTime(this.debut), toLocalDateTime(this.fin)).subscribe({
      next: b => {
        this.dispos.set(b);
        this.loading.set(false);
        const w = this.compatibles().find(x => x.id === this.wantedBorne);
        if (w) this.borne.set(w);
      },
      error: () => this.loading.set(false),
    });
  }

  submit() {
    this.submitting.set(true);
    this.reservationService.createReservation({
      utilisateurId: this.user()!.id!, vehiculeId: this.vehicule()!.id!, borneId: this.borne()!.id!,
      dateDebut: toLocalDateTime(this.debut), dateFin: toLocalDateTime(this.fin),
    }).subscribe({
      next: r => {
        this.toast.success(`Réservation #${r.id} confirmée · ${r.montant} TND`);
        this.router.navigate(['/reservations']);
      },
      error: () => this.submitting.set(false),
    });
  }
}
