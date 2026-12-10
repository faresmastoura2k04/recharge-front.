import { Component, inject, input, EventEmitter, Output, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BorneService } from '../service/borne.service';
import { Borne, STATUTS_BORNE, TYPES_CONNECTEUR } from '../core/models';
import { ToastService } from '../core/toast.service';

/** Modale de création (POST /stations/{id}/bornes) ou de modification (PUT /bornes/{id}) d'une borne. */
@Component({
  selector: 'app-borne-form',
  imports: [FormsModule],
  template: `
    <div class="overlay" (click)="closed.emit()">
      <form class="modal" (click)="$event.stopPropagation()" (ngSubmit)="save()">
        <h2>{{ b.id ? 'Modifier la borne ' + b.code : 'Nouvelle borne' }}</h2>
        <div class="grid g2">
          <label>Code <input name="code" [(ngModel)]="b.code" required placeholder="TUN-01"></label>
          <label>Connecteur
            <select name="type" [(ngModel)]="b.typeConnecteur" required>
              @for (t of types; track t) { <option [value]="t">{{ t }}</option> }
            </select></label>
          <label>Puissance (kW) <input name="kw" type="number" min="1" step="0.1" [(ngModel)]="b.puissanceKw" required></label>
          <label>Tarif horaire (TND) <input name="tarif" type="number" min="0.01" step="0.01" [(ngModel)]="b.tarifHoraire" required></label>
          <label>Statut
            <select name="statut" [(ngModel)]="b.statut">
              @for (s of statuts; track s) { <option [value]="s">{{ s }}</option> }
            </select></label>
        </div>
        <div class="foot"><button type="button" class="ghost" (click)="closed.emit()">Annuler</button>
          <button type="submit">Enregistrer</button></div>
      </form>
    </div>
  `,
})
export class BorneForm implements OnInit {
  private borneService = inject(BorneService);
  private toast = inject(ToastService);
  borne = input<Borne | null>(null);
  stationId = input<number | null>(null);
  @Output() saved = new EventEmitter<Borne>();
  @Output() closed = new EventEmitter<void>();

  types = TYPES_CONNECTEUR;
  statuts = STATUTS_BORNE;
  b: Borne = { code: '', puissanceKw: 22, typeConnecteur: 'TYPE2', tarifHoraire: 10, statut: 'DISPONIBLE' };

  ngOnInit() {
    const src = this.borne();
    if (src) this.b = { ...src };
  }

  save() {
    const body: Borne = {
      code: this.b.code, puissanceKw: Number(this.b.puissanceKw), typeConnecteur: this.b.typeConnecteur,
      tarifHoraire: Number(this.b.tarifHoraire), statut: this.b.statut,
    };
    const req = this.b.id ? this.borneService.updateBorne(this.b.id, body) : this.borneService.createBorne(this.stationId()!, body);
    req.subscribe(res => {
      this.toast.success(this.b.id ? 'Borne modifiée' : 'Borne créée (201)');
      this.saved.emit(res);
    });
  }
}
