import { Pipe, PipeTransform } from '@angular/core';
import { LIBELLE_STATUT } from '../core/format';

/** Pipe personnalisé : EN_MAINTENANCE -> En maintenance */
@Pipe({ name: 'libelle' })
export class LibellePipe implements PipeTransform {
  transform(code: string): string {
    return LIBELLE_STATUT[code] ?? code;
  }
}
