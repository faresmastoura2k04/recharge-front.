import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Borne, StatutBorne, TypeConnecteur } from '../core/models';

const API = '/api';

@Injectable({ providedIn: 'root' })
export class BorneService {
  private http = inject(HttpClient);

  bornes() { return this.http.get<Borne[]>(`${API}/bornes`); }
  borne(id: number) { return this.http.get<Borne>(`${API}/bornes/${id}`); }
  createBorne(stationId: number, b: Borne) {
    return this.http.post<Borne>(`${API}/stations/${stationId}/bornes`, b);
  }
  updateBorne(id: number, b: Borne) { return this.http.put<Borne>(`${API}/bornes/${id}`, b); }
  changerStatutBorne(id: number, statut: StatutBorne) {
    return this.http.patch<Borne>(`${API}/bornes/${id}/statut`, null, {
      params: new HttpParams().set('statut', statut),
    });
  }
  deleteBorne(id: number) { return this.http.delete<void>(`${API}/bornes/${id}`); }
  /** Requête personnalisée 1 : bornes libres dans une ville sur un créneau */
  bornesDisponibles(ville: string, debut: string, fin: string) {
    return this.http.get<Borne[]>(`${API}/bornes/disponibles`, {
      params: new HttpParams().set('ville', ville).set('debut', debut).set('fin', fin),
    });
  }
  /** Requête personnalisée 2 : bornes par connecteur et puissance minimale */
  rechercheBornes(type: TypeConnecteur, puissanceMin = 0) {
    return this.http.get<Borne[]>(`${API}/bornes/recherche`, {
      params: new HttpParams().set('type', type).set('puissanceMin', puissanceMin),
    });
  }
}
