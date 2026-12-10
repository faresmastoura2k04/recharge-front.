import { Component, inject, input, signal, OnInit } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ReservationService } from '../service/reservation.service';
import { UtilisateurService } from '../service/utilisateur.service';
import { VehiculeService } from '../service/vehicule.service';
import { Reservation, TYPES_CONNECTEUR, Utilisateur, Vehicule } from '../core/models';
import { ToastService } from '../core/toast.service';
import { StatusBadge } from '../shared/status-badge';

@Component({
  selector: 'app-utilisateur-detail',
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink, StatusBadge],
  template: `
    @if (user(); as u) {
      <div class="page-head">
        <div><div class="eyebrow"><a routerLink="/utilisateurs">← Utilisateurs</a></div>
          <h1>{{ u.prenom }} {{ u.nom }}</h1><div class="sub">{{ u.email }} · {{ u.telephone }}</div></div>
        <a routerLink="/reserver" [queryParams]="{ utilisateur: u.id }"><button>⚡ Réserver pour ce client</button></a>
      </div>

      <div class="grid" style="grid-template-columns: 1fr 340px; align-items:start">
        <div class="card">
          <h2>Véhicules</h2>
          @if (vehicules().length) {
            <table>
              <thead><tr><th>Immatriculation</th><th>Marque</th><th>Modèle</th><th>Connecteur</th><th></th></tr></thead>
              <tbody>
                @for (v of vehicules(); track v.id) {
                  <tr>
                    <td><strong>{{ v.immatriculation }}</strong></td><td>{{ v.marque }}</td><td>{{ v.modele }}</td>
                    <td><span class="conn">{{ v.typeConnecteur }}</span></td>
                    <td><div class="actions">
                      <button class="ghost sm" (click)="form = { ...v }">Modifier</button>
                      <button class="danger sm" (click)="removeVehicule(v)">Supprimer</button>
                    </div></td>
                  </tr>
                }
              </tbody>
            </table>
          } @else { <div class="empty">Aucun véhicule enregistré.</div> }
        </div>

        <form class="card stack" (ngSubmit)="saveVehicule()">
          <h2>{{ form.id ? 'Modifier le véhicule' : 'Ajouter un véhicule' }}</h2>
          <label>Immatriculation <input name="imm" [(ngModel)]="form.immatriculation" required placeholder="123 TU 4567"></label>
          <label>Marque <input name="marque" [(ngModel)]="form.marque" required></label>
          <label>Modèle <input name="modele" [(ngModel)]="form.modele" required></label>
          <label>Connecteur
            <select name="type" [(ngModel)]="form.typeConnecteur">@for (t of types; track t) { <option [value]="t">{{ t }}</option> }</select></label>
          <div class="row">
            <button type="submit">{{ form.id ? 'Enregistrer' : 'Ajouter' }}</button>
            @if (form.id) { <button type="button" class="ghost" (click)="resetForm()">Annuler</button> }
          </div>
        </form>
      </div>

      <div class="card mt">
        <h2>Historique des réservations</h2>
        @if (reservations().length) {
          <table>
            <thead><tr><th>#</th><th>Borne</th><th>Véhicule</th><th>Début</th><th>Fin</th><th>Statut</th><th class="num">Montant</th></tr></thead>
            <tbody>
              @for (r of reservations(); track r.id) {
                <tr>
                  <td>{{ r.id }}</td>
                  <td>{{ r.borne.code }} <span class="muted">· {{ r.borne.station?.nom }}</span></td>
                  <td>{{ r.vehicule.marque }} {{ r.vehicule.modele }}</td>
                  <td>{{ r.dateDebut | date: 'dd/MM/yyyy HH:mm' }}</td>
                  <td>{{ r.dateFin | date: 'dd/MM/yyyy HH:mm' }}</td>
                  <td><app-status [value]="r.statut" /></td>
                  <td class="num">{{ r.montant | currency: 'TND' : 'symbol' : '1.2-2' }}</td>
                </tr>
              }
            </tbody>
          </table>
        } @else { <div class="empty">Aucune réservation.</div> }
      </div>
    }
  `,
})
export class UtilisateurDetail implements OnInit {
  private reservationService = inject(ReservationService);
  private utilisateurService = inject(UtilisateurService);
  private vehiculeService = inject(VehiculeService);
  private toast = inject(ToastService);
  id = input.required<string>();
  user = signal<Utilisateur | null>(null);
  vehicules = signal<Vehicule[]>([]);
  reservations = signal<Reservation[]>([]);
  types = TYPES_CONNECTEUR;
  form: Vehicule = this.empty();

  ngOnInit() { this.load(); }

  private empty(): Vehicule { return { immatriculation: '', marque: '', modele: '', typeConnecteur: 'TYPE2' }; }
  resetForm() { this.form = this.empty(); }

  load() {
    const id = Number(this.id());
    this.utilisateurService.utilisateur(id).subscribe(u => this.user.set(u));
    this.vehiculeService.vehicules(id).subscribe(v => this.vehicules.set(v));
    this.reservationService.reservationsUtilisateur(id).subscribe(r => this.reservations.set(r));
  }

  saveVehicule() {
    const f = this.form;
    const body: Vehicule = { immatriculation: f.immatriculation, marque: f.marque, modele: f.modele, typeConnecteur: f.typeConnecteur };
    const req = f.id ? this.vehiculeService.updateVehicule(f.id, body) : this.vehiculeService.createVehicule(Number(this.id()), body);
    req.subscribe(() => {
      this.toast.success(f.id ? 'Véhicule modifié' : 'Véhicule ajouté (201)');
      this.resetForm();
      this.load();
    });
  }

  removeVehicule(v: Vehicule) {
    if (!confirm(`Supprimer le véhicule ${v.immatriculation} ?`)) return;
    this.vehiculeService.deleteVehicule(v.id!).subscribe(() => { this.toast.success('Véhicule supprimé'); this.load(); });
  }
}
