import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EquipementService } from '../service/equipement.service';
import { Equipement } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-equipements',
  imports: [FormsModule],
  template: `
    <div class="page-head">
      <div><div class="eyebrow">Services</div><h1>Équipements</h1>
        <div class="sub">Services proposés par les stations (Wi-Fi, café, toilettes…), reliés en Many-to-Many.</div></div>
    </div>
    <div class="grid" style="grid-template-columns: 1fr 340px; align-items:start">
      <div class="card">
        @if (items().length) {
          <table>
            <thead><tr><th>#</th><th>Libellé</th><th></th></tr></thead>
            <tbody>
              @for (e of items(); track e.id) {
                <tr>
                  <td>{{ e.id }}</td>
                  <td>
                    @if (editId() === e.id) {
                      <input [(ngModel)]="editLibelle" (keyup.enter)="update(e)" style="width:100%">
                    } @else { {{ e.libelle }} }
                  </td>
                  <td><div class="actions">
                    @if (editId() === e.id) {
                      <button class="sm" (click)="update(e)">OK</button>
                      <button class="ghost sm" (click)="editId.set(null)">Annuler</button>
                    } @else {
                      <button class="ghost sm" (click)="editId.set(e.id!); editLibelle = e.libelle">Modifier</button>
                      <button class="danger sm" (click)="remove(e)">Supprimer</button>
                    }
                  </div></td>
                </tr>
              }
            </tbody>
          </table>
        } @else { <div class="empty">Aucun équipement.</div> }
      </div>
      <form class="card stack" (ngSubmit)="create()">
        <h2>Ajouter un équipement</h2>
        <label>Libellé <input name="libelle" [(ngModel)]="libelle" placeholder="Wi-Fi gratuit" required></label>
        <button type="submit" [disabled]="!libelle.trim()">Ajouter</button>
      </form>
    </div>
  `,
})
export class Equipements {
  private equipementService = inject(EquipementService);
  private toast = inject(ToastService);
  items = signal<Equipement[]>([]);
  editId = signal<number | null>(null);
  libelle = '';
  editLibelle = '';

  constructor() { this.load(); }
  load() { this.equipementService.equipements().subscribe(e => this.items.set(e)); }

  create() {
    this.equipementService.createEquipement({ libelle: this.libelle.trim() }).subscribe(() => {
      this.toast.success('Équipement créé (201)');
      this.libelle = '';
      this.load();
    });
  }
  update(e: Equipement) {
    this.equipementService.updateEquipement(e.id!, { libelle: this.editLibelle.trim() }).subscribe(() => {
      this.toast.success('Équipement modifié');
      this.editId.set(null);
      this.load();
    });
  }
  remove(e: Equipement) {
    if (!confirm(`Supprimer « ${e.libelle} » ?`)) return;
    this.equipementService.deleteEquipement(e.id!).subscribe(() => { this.toast.success('Équipement supprimé'); this.load(); });
  }
}
