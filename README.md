# ReCharge · Frontend Angular

Interface web pour l'API Spring Boot **« API de réservation de bornes de recharge »**.
Elle est déjà reliée au backend : toutes les requêtes passent par `/api`, et le serveur
de développement d'Angular les redirige vers `http://localhost:8081` (voir `proxy.conf.json`).
Le backend n'a pas besoin d'être modifié (aucune configuration CORS requise).

## Prérequis
- Node.js 22.22.3+, 24.15+ ou 26+ et npm
- Le backend Spring Boot démarré sur le port **8081** (MySQL en marche)

## Lancer
```bash
# 1. Backend (dans le dossier recharge-api)
mvn spring-boot:run

# 2. Frontend (dans ce dossier)
npm install
npm start            # http://localhost:4200

# 3. (optionnel) données de démonstration, à lancer une seule fois sur une base vide
node scripts/seed.mjs
```
Si le backend tourne sur un autre port, changez `target` dans `proxy.conf.json`.

## Écrans
| Écran | Endpoints utilisés |
|---|---|
| Tableau de bord | `/stations`, `/bornes`, `/reservations`, `/reservations/statistiques`, `/stations/{id}/chiffre-affaires` |
| Réserver (4 étapes) | `/utilisateurs`, `/utilisateurs/{id}/vehicules`, `/bornes/disponibles`, `POST /reservations` |
| Réservations | `/reservations`, `PUT /reservations/{id}?debut&fin`, `PATCH /reservations/{id}/annuler`, `DELETE` |
| Stations + fiche station | CRUD `/stations`, `?ville=`, `/stations/{id}/bornes`, `/stations/{id}/equipements/{eid}`, `PATCH /bornes/{id}/statut` |
| Bornes | `/bornes`, `/bornes/recherche`, `/bornes/disponibles`, `PUT/DELETE /bornes/{id}` |
| Équipements | CRUD `/equipements` |
| Utilisateurs + fiche | CRUD `/utilisateurs`, véhicules, `/utilisateurs/{id}/reservations` |

Les erreurs du `GlobalExceptionHandler` (400 champ par champ, 404, 409, 500) s'affichent en notification.

## Structure
```
src/app/
  core/     models.ts (types = entités JPA), error.interceptor.ts, toast.service.ts, format.ts
  service/  un service HttpClient par entité
  pipe/     libelle.pipe.ts (pipe personnalisé)
  shared/   toasts, badge de statut, formulaire de borne
  pages/    dashboard, reserver, reservations, stations, station-detail, bornes, equipements, utilisateurs, utilisateur-detail
proxy.conf.json   /api -> http://localhost:8081
scripts/seed.mjs  données de démonstration
```

## Build de production
`npm run build` produit `dist/recharge-frontend/browser`. Pour servir l'application sans proxy,
copiez le contenu de ce dossier dans `src/main/resources/static/` du backend (même origine, pas de CORS),
ou ajoutez une configuration CORS côté Spring Boot si le frontend est hébergé ailleurs.
# recharge-front.
# recharge-front.
