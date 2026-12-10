import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { UtilisateurService } from '../service/utilisateur.service';
import { Utilisateur } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-utilisateurs',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="page-head">
      <div><div class="eyebrow">Clients</div><h1>Utilisateurs</h1>
        <div class="sub">Chaque utilisateur possède ses véhicules (One-to-Many) et son historique de réservations.</div></div>
      <button (click)="open()">+ Nouvel utilisateur</button>
    </div>
    <div class="card">
      <div class="row" style="margin-bottom:14px">
        <input placeholder="Rechercher (nom, prénom, email)" [ngModel]="q()" (ngModelChange)="q.set($event)" style="width:300px">
      </div>
      @if (filtered().length) {
        <div class="table-wrap"><table>
          <thead><tr><th>#</th><th>Nom</th><th>Email</th><th>Téléphone</th><th></th></tr></thead>
          <tbody>
            @for (u of filtered(); track u.id) {
              <tr>
                <td>{{ u.id }}</td>
                <td><a [routerLink]="['/utilisateurs', u.id]"><strong>{{ u.prenom }} {{ u.nom }}</strong></a></td>
                <td>{{ u.email }}</td>
                <td>{{ u.telephone }}</td>
                <td><div class="actions">
                  <a [routerLink]="['/utilisateurs', u.id]"><button class="ghost sm">Véhicules & historique</button></a>
                  <button class="ghost sm" (click)="open(u)">Modifier</button>
                  <button class="danger sm" (click)="remove(u)">Supprimer</button>
                </div></td>
              </tr>
            }
          </tbody>
        </table></div>
      } @else { <div class="empty">Aucun utilisateur.</div> }
    </div>

    @if (edit(); as e) {
      <div class="overlay" (click)="edit.set(null)">
        <form class="modal" (click)="$event.stopPropagation()" (ngSubmit)="save(e)">
          <h2>{{ e.id ? 'Modifier l’utilisateur' : 'Nouvel utilisateur' }}</h2>
          <div class="grid g2">
            <label>Prénom <input name="prenom" [(ngModel)]="e.prenom" required></label>
            <label>Nom <input name="nom" [(ngModel)]="e.nom" required minlength="2" maxlength="50"></label>
            <label>Email <input name="email" type="email" [(ngModel)]="e.email" required></label>
            <label>Téléphone (8 chiffres) <input name="tel" [(ngModel)]="e.telephone" pattern="[0-9]{8}"></label>
          </div>
          <div class="muted mt" style="font-size:12.5px">Les règles de validation sont vérifiées par le backend (@Valid) : les erreurs 400 s'affichent champ par champ.</div>
          <div class="foot"><button type="button" class="ghost" (click)="edit.set(null)">Annuler</button>
            <button type="submit">Enregistrer</button></div>
        </form>
      </div>
    }
  `,
})
export class Utilisateurs {
  private utilisateurService = inject(UtilisateurService);
  private toast = inject(ToastService);
  items = signal<Utilisateur[]>([]);
  edit = signal<Utilisateur | null>(null);
  q = signal('');
  filtered = computed(() => {
    const q = this.q().toLowerCase().trim();
    return q ? this.items().filter(u => `${u.nom} ${u.prenom} ${u.email}`.toLowerCase().includes(q)) : this.items();
  });

  constructor() { this.load(); }
  load() { this.utilisateurService.utilisateurs().subscribe(u => this.items.set(u)); }

  open(u?: Utilisateur) { this.edit.set(u ? { ...u } : { nom: '', prenom: '', email: '', telephone: '' }); }

  save(u: Utilisateur) {
    const body: Utilisateur = { nom: u.nom, prenom: u.prenom, email: u.email, telephone: u.telephone || undefined };
    const req = u.id ? this.utilisateurService.updateUtilisateur(u.id, body) : this.utilisateurService.createUtilisateur(body);
    req.subscribe(() => {
      this.toast.success(u.id ? 'Utilisateur modifié' : 'Utilisateur créé (201)');
      this.edit.set(null);
      this.load();
    });
  }

  remove(u: Utilisateur) {
    if (!confirm(`Supprimer ${u.prenom} ${u.nom} et ses véhicules ?`)) return;
    this.utilisateurService.deleteUtilisateur(u.id!).subscribe(() => { this.toast.success('Utilisateur supprimé'); this.load(); });
  }
}
