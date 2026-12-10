import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ApiError } from './models';
import { ToastService } from './toast.service';

/**
 * Transforme les réponses JSON du GlobalExceptionHandler (400, 404, 409, 500)
 * en notifications lisibles. Les erreurs de validation (400) sont détaillées champ par champ.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const body = err.error as ApiError | null;
      if (err.status === 0 || err.status === 504 || err.status === 502) {
        toast.error('Backend injoignable', [
          'Vérifiez que l’API Spring Boot tourne sur http://localhost:8081.',
        ]);
      } else if (body && typeof body === 'object' && 'message' in body) {
        const title = `${body.status} · ${body.erreur}`;
        if (typeof body.message === 'string') toast.error(title, [body.message]);
        else toast.error(title, Object.entries(body.message).map(([k, v]) => `${k} : ${v}`));
      } else {
        toast.error(`Erreur ${err.status}`, [err.message]);
      }
      return throwError(() => err);
    }),
  );
};
