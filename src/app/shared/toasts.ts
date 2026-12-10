import { Component, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-toasts',
  template: `
    <div class="toasts" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class.err]="t.kind === 'err'" (click)="toast.dismiss(t.id)">
          <strong>{{ t.title }}</strong>
          @for (l of t.lines; track $index) { <div>{{ l }}</div> }
        </div>
      }
    </div>
  `,
})
export class Toasts {
  toast = inject(ToastService);
}
