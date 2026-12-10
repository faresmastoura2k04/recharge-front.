// Remplit l'API avec des données de démonstration.
// Usage : node scripts/seed.mjs   (backend démarré sur http://localhost:8081)
const API = process.env.API_URL ?? 'http://localhost:8081/api';

async function call(method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${text}`);
  return text ? JSON.parse(text) : null;
}
const post = (p, b) => call('POST', p, b);

const pad = n => String(n).padStart(2, '0');
function slot(dayOffset, hour, hours) {
  const d = new Date(); d.setDate(d.getDate() + dayOffset); d.setHours(hour, 0, 0, 0);
  const f = new Date(d.getTime() + hours * 3600_000);
  const fmt = x => `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}T${pad(x.getHours())}:00:00`;
  return [fmt(d), fmt(f)];
}

const eq = {};
for (const l of ['Wi-Fi gratuit', 'Café', 'Toilettes', 'Parking couvert', 'Boutique']) eq[l] = await post('/equipements', { libelle: l });

const stations = [
  { nom: 'Lac Énergie', adresse: 'Rue du Lac Biwa, Les Berges du Lac', ville: 'Tunis', eq: ['Wi-Fi gratuit', 'Café', 'Toilettes'] },
  { nom: 'Centre Urbain Nord', adresse: 'Avenue de la Bourse', ville: 'Tunis', eq: ['Parking couvert', 'Wi-Fi gratuit'] },
  { nom: 'Sousse Corniche', adresse: 'Boulevard du 14 Janvier', ville: 'Sousse', eq: ['Café', 'Boutique'] },
  { nom: 'Sfax Médina Charge', adresse: 'Route de Gremda km 2', ville: 'Sfax', eq: ['Toilettes'] },
];
const st = [];
for (const s of stations) {
  const created = await post('/stations', { nom: s.nom, adresse: s.adresse, ville: s.ville });
  for (const e of s.eq) await post(`/stations/${created.id}/equipements/${eq[e].id}`);
  st.push(created);
}

const bornesDef = [
  [0, 'TUN-LAC-01', 150, 'CCS', 18], [0, 'TUN-LAC-02', 22, 'TYPE2', 8], [0, 'TUN-LAC-03', 50, 'CHADEMO', 12],
  [1, 'TUN-CUN-01', 50, 'CCS', 12], [1, 'TUN-CUN-02', 11, 'TYPE2', 6],
  [2, 'SOU-COR-01', 100, 'CCS', 15], [2, 'SOU-COR-02', 22, 'TYPE2', 8],
  [3, 'SFX-MED-01', 7.4, 'TYPE1', 5], [3, 'SFX-MED-02', 50, 'CCS', 12],
];
const b = {};
for (const [i, code, kw, type, tarif] of bornesDef)
  b[code] = await post(`/stations/${st[i].id}/bornes`, { code, puissanceKw: kw, typeConnecteur: type, tarifHoraire: tarif });
await call('PATCH', `/bornes/${b['TUN-CUN-02'].id}/statut?statut=EN_MAINTENANCE`);
await call('PATCH', `/bornes/${b['SFX-MED-01'].id}/statut?statut=HORS_SERVICE`);

const users = [
  ['Ben Salah', 'Amira', 'amira.bensalah@example.tn', '22123456', [['123 TU 4567', 'Tesla', 'Model 3', 'CCS']]],
  ['Trabelsi', 'Youssef', 'youssef.trabelsi@example.tn', '98765432', [['210 TU 1188', 'Renault', 'Zoe', 'TYPE2']]],
  ['Haddad', 'Leila', 'leila.haddad@example.tn', '55443322', [['198 TU 7021', 'Nissan', 'Leaf', 'CHADEMO'], ['230 TU 0042', 'Peugeot', 'e-208', 'CCS']]],
  ['Gharbi', 'Karim', 'karim.gharbi@example.tn', '29887766', [['201 TU 3355', 'Hyundai', 'Kona Electric', 'CCS']]],
];
const u = [];
for (const [nom, prenom, email, telephone, vs] of users) {
  const user = await post('/utilisateurs', { nom, prenom, email, telephone });
  user.v = [];
  for (const [immatriculation, marque, modele, typeConnecteur] of vs)
    user.v.push(await post(`/utilisateurs/${user.id}/vehicules`, { immatriculation, marque, modele, typeConnecteur }));
  u.push(user);
}

const resa = [
  [0, 0, 'TUN-LAC-01', 1, 9, 2], [1, 0, 'TUN-LAC-02', 1, 10, 3], [2, 0, 'TUN-LAC-03', 2, 14, 1.5],
  [3, 0, 'TUN-CUN-01', 2, 8, 2], [0, 0, 'SOU-COR-01', 3, 11, 1], [2, 1, 'TUN-LAC-01', 3, 16, 2],
  [3, 0, 'SFX-MED-02', 4, 9, 3], [1, 0, 'SOU-COR-02', 5, 13, 4], [0, 0, 'TUN-LAC-01', 6, 18, 1],
];
const created = [];
for (const [ui, vi, code, day, h, dur] of resa) {
  const [debut] = slot(day, h, 0);
  const fin = new Date(new Date(debut).getTime() + dur * 3600_000);
  const finS = `${fin.getFullYear()}-${pad(fin.getMonth() + 1)}-${pad(fin.getDate())}T${pad(fin.getHours())}:${pad(fin.getMinutes())}:00`;
  created.push(await post('/reservations', {
    utilisateurId: u[ui].id, vehiculeId: u[ui].v[vi].id, borneId: b[code].id, dateDebut: debut, dateFin: finS,
  }));
}
await call('PATCH', `/reservations/${created[7].id}/annuler`);

console.log(`OK : ${st.length} stations, ${Object.keys(b).length} bornes, ${u.length} utilisateurs, ${created.length} réservations.`);
