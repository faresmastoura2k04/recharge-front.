import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Vehicule } from '../core/models';

const API = '/api';

@Injectable({ providedIn: 'root' })
export class VehiculeService {
  private http = inject(HttpClient);

  vehicules(userId: number) { return this.http.get<Vehicule[]>(`${API}/utilisateurs/${userId}/vehicules`); }
  createVehicule(userId: number, v: Vehicule) {
    return this.http.post<Vehicule>(`${API}/utilisateurs/${userId}/vehicules`, v);
  }
  updateVehicule(id: number, v: Vehicule) { return this.http.put<Vehicule>(`${API}/vehicules/${id}`, v); }
  deleteVehicule(id: number) { return this.http.delete<void>(`${API}/vehicules/${id}`); }
}
