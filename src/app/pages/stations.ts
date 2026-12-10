import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { StationService } from '../service/station.service';
import { Station } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-stations',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="page-head">
      <div><div class="eyebrow">Réseau</div><h1>Stations</h1>
        <div class="sub">CRUD complet · filtre par ville (GET /api/stations?ville=…)</div></div>
      <button (click)="open()">+ Nouvelle station</button>
    </div>

    <div class="card">
      <div class="row" style="margin-bottom:14px">
        <input placeholder="Filtrer par ville (ex. Tunis)" [(ngModel)]="ville" (keyup.enter)="load()" style="width:260px">
        <button class="ghost" (click)="load()">Filtrer</button>
        @if (ville) { <button class="ghost" (click)="ville=''; load()">Réinitialiser</button> }
      </div>
      @if (items().length) {
        <div class="table-wrap"><table>
          <thead><tr><th>#</th><th>Nom</th><th>Adresse</th><th>Ville</th><th>Équipements</th><th></th></tr></thead>
          <tbody>
            @for (s of items(); track s.id) {
              <tr>
                <td>{{ s.id }}</td>
                <td><a [routerLink]="['/stations', s.id]"><strong>{{ s.nom }}</strong></a></td>
                <td>{{ s.adresse }}</td>
                <td>{{ s.ville }}</td>
                <td>@for (e of s.equipements; track e.id) { <span class="chip">{{ e.libelle }}</span> }</td>
                <td><div class="actions">
                  <a [routerLink]="['/stations', s.id]"><button class="ghost sm">Détails</button></a>
                  <button class="ghost sm" (click)="open(s)">Modifier</button>
                  <button class="danger sm" (click)="remove(s)">Supprimer</button>
                </div></td>
              </tr>
            }
          </tbody>
        </table></div>
      } @else { <div class="empty">Aucune station trouvée.</div> }
    </div>

    @if (edit(); as e) {
      <div class="overlay" (click)="edit.set(null)">
        <form class="modal" (click)="$event.stopPropagation()" (ngSubmit)="save(e)">
          <h2>{{ e.id ? 'Modifier la station' : 'Nouvelle station' }}</h2>
          <div class="stack">
            <label>Nom <input name="nom" [(ngModel)]="e.nom" required></label>
            <label>Adresse <input name="adresse" [(ngModel)]="e.adresse" required></label>
            <label>Ville <input name="ville" [(ngModel)]="e.ville" required></label>
          </div>
          <div class="foot"><button type="button" class="ghost" (click)="edit.set(null)">Annuler</button>
            <button type="submit">Enregistrer</button></div>
        </form>
      </div>
    }
  `,
})
export class Stations {
  private stationService = inject(StationService);
  private toast = inject(ToastService);
  items = signal<Station[]>([]);
  edit = signal<Station | null>(null);
  ville = '';

  constructor() { this.load(); }

  load() { this.stationService.stations(this.ville.trim() || undefined).subscribe(s => this.items.set(s)); }

  open(s?: Station) { this.edit.set(s ? { ...s } : { nom: '', adresse: '', ville: '' }); }

  save(s: Station) {
    const body = { nom: s.nom, adresse: s.adresse, ville: s.ville };
    const req = s.id ? this.stationService.updateStation(s.id, body) : this.stationService.createStation(body);
    req.subscribe(() => {
      this.toast.success(s.id ? 'Station modifiée' : 'Station créée (201)');
      this.edit.set(null);
      this.load();
    });
  }

  remove(s: Station) {
    if (!confirm(`Supprimer la station « ${s.nom} » et ses bornes ?`)) return;
    this.stationService.deleteStation(s.id!).subscribe(() => { this.toast.success('Station supprimée (204)'); this.load(); });
  }
}
