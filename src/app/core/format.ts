/** Convertit la valeur d'un <input type="datetime-local"> en LocalDateTime ISO (yyyy-MM-ddTHH:mm:ss). */
export function toLocalDateTime(v: string): string {
  return v.length === 16 ? `${v}:00` : v;
}

/** Valeur pour <input type="datetime-local"> à partir d'une date (heure locale). */
export function toInputValue(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Prochaine heure pleine + offset en heures. */
export function nextHour(offsetHours = 1): string {
  const d = new Date();
  d.setMinutes(0, 0, 0);
  d.setHours(d.getHours() + offsetHours);
  return toInputValue(d);
}

export const LIBELLE_STATUT: Record<string, string> = {
  DISPONIBLE: 'Disponible',
  EN_MAINTENANCE: 'En maintenance',
  HORS_SERVICE: 'Hors service',
  CONFIRMEE: 'Confirmée',
  ANNULEE: 'Annulée',
  TERMINEE: 'Terminée',
};
