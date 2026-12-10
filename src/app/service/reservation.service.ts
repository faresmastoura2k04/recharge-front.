import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Reservation, ReservationRequest, StatStation } from '../core/models';

const API = '/api';

@Injectable({ providedIn: 'root' })
export class ReservationService {
  private http = inject(HttpClient);

  reservationsUtilisateur(userId: number) {
    return this.http.get<Reservation[]>(`${API}/utilisateurs/${userId}/reservations`);
  }
  reservations() { return this.http.get<Reservation[]>(`${API}/reservations`); }
  createReservation(r: ReservationRequest) { return this.http.post<Reservation>(`${API}/reservations`, r); }
  modifierReservation(id: number, debut: string, fin: string) {
    return this.http.put<Reservation>(`${API}/reservations/${id}`, null, {
      params: new HttpParams().set('debut', debut).set('fin', fin),
    });
  }
  annulerReservation(id: number) { return this.http.patch<Reservation>(`${API}/reservations/${id}/annuler`, null); }
  deleteReservation(id: number) { return this.http.delete<void>(`${API}/reservations/${id}`); }
  /** Requête personnalisée 3 : nombre de réservations par station */
  statistiques() { return this.http.get<StatStation[]>(`${API}/reservations/statistiques`); }
}
