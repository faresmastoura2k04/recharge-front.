import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ChiffreAffaires, Station } from '../core/models';

const API = '/api';

@Injectable({ providedIn: 'root' })
export class StationService {
  private http = inject(HttpClient);

  stations(ville?: string): Observable<Station[]> {
    const params = ville ? new HttpParams().set('ville', ville) : undefined;
    return this.http.get<Station[]>(`${API}/stations`, { params });
  }
  station(id: number) { return this.http.get<Station>(`${API}/stations/${id}`); }
  createStation(s: Station) { return this.http.post<Station>(`${API}/stations`, s); }
  updateStation(id: number, s: Station) { return this.http.put<Station>(`${API}/stations/${id}`, s); }
  deleteStation(id: number) { return this.http.delete<void>(`${API}/stations/${id}`); }
  addEquipementToStation(id: number, equipementId: number) {
    return this.http.post<Station>(`${API}/stations/${id}/equipements/${equipementId}`, {});
  }
  chiffreAffaires(id: number) {
    return this.http.get<ChiffreAffaires>(`${API}/stations/${id}/chiffre-affaires`);
  }
}
