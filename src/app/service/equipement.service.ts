import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Equipement } from '../core/models';

const API = '/api';

@Injectable({ providedIn: 'root' })
export class EquipementService {
  private http = inject(HttpClient);

  equipements() { return this.http.get<Equipement[]>(`${API}/equipements`); }
  createEquipement(e: Equipement) { return this.http.post<Equipement>(`${API}/equipements`, e); }
  updateEquipement(id: number, e: Equipement) { return this.http.put<Equipement>(`${API}/equipements/${id}`, e); }
  deleteEquipement(id: number) { return this.http.delete<void>(`${API}/equipements/${id}`); }
}
