import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Utilisateur } from '../core/models';

const API = '/api';

@Injectable({ providedIn: 'root' })
export class UtilisateurService {
  private http = inject(HttpClient);

  utilisateurs() { return this.http.get<Utilisateur[]>(`${API}/utilisateurs`); }
  utilisateur(id: number) { return this.http.get<Utilisateur>(`${API}/utilisateurs/${id}`); }
  createUtilisateur(u: Utilisateur) { return this.http.post<Utilisateur>(`${API}/utilisateurs`, u); }
  updateUtilisateur(id: number, u: Utilisateur) { return this.http.put<Utilisateur>(`${API}/utilisateurs/${id}`, u); }
  deleteUtilisateur(id: number) { return this.http.delete<void>(`${API}/utilisateurs/${id}`); }
}
