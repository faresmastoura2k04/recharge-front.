// Types alignés sur les entités JPA du backend Spring Boot (com.votrenom.recharge.model)

export type TypeConnecteur = 'TYPE1' | 'TYPE2' | 'CCS' | 'CHADEMO';
export type StatutBorne = 'DISPONIBLE' | 'EN_MAINTENANCE' | 'HORS_SERVICE';
export type StatutReservation = 'CONFIRMEE' | 'ANNULEE' | 'TERMINEE';

export const TYPES_CONNECTEUR: TypeConnecteur[] = ['TYPE1', 'TYPE2', 'CCS', 'CHADEMO'];
export const STATUTS_BORNE: StatutBorne[] = ['DISPONIBLE', 'EN_MAINTENANCE', 'HORS_SERVICE'];

export interface Equipement {
  id?: number;
  libelle: string;
}

export interface Station {
  id?: number;
  nom: string;
  adresse: string;
  ville: string;
  equipements?: Equipement[];
}

export interface Borne {
  id?: number;
  code: string;
  puissanceKw: number;
  typeConnecteur: TypeConnecteur;
  statut?: StatutBorne;
  tarifHoraire: number;
  station?: Station;
}

export interface Utilisateur {
  id?: number;
  nom: string;
  prenom: string;
  email: string;
  telephone?: string;
}

export interface Vehicule {
  id?: number;
  immatriculation: string;
  marque: string;
  modele: string;
  typeConnecteur: TypeConnecteur;
}

export interface Reservation {
  id: number;
  dateDebut: string;
  dateFin: string;
  statut: StatutReservation;
  montant: number;
  utilisateur: Utilisateur;
  borne: Borne;
  vehicule: Vehicule;
}

/** DTO ReservationRequest (record Java) */
export interface ReservationRequest {
  utilisateurId: number;
  vehiculeId: number;
  borneId: number;
  dateDebut: string;
  dateFin: string;
}

/** DTO StatStation (record Java) */
export interface StatStation {
  station: string;
  nbReservations: number;
}

export interface ChiffreAffaires {
  stationId: number;
  chiffreAffaires: number;
}

/** Corps d'erreur produit par GlobalExceptionHandler */
export interface ApiError {
  timestamp: string;
  status: number;
  erreur: string;
  message: string | Record<string, string>;
}
