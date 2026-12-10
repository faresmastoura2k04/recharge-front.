import { Injectable, signal } from '@angular/core';

export interface Toast { id: number; kind: 'ok' | 'err'; title: string; lines: string[]; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private seq = 0;

  success(title: string) { this.push('ok', title, []); }
  error(title: string, lines: string[] = []) { this.push('err', title, lines); }

  dismiss(id: number) { this.toasts.update(t => t.filter(x => x.id !== id)); }

  private push(kind: Toast['kind'], title: string, lines: string[]) {
    const id = ++this.seq;
    this.toasts.update(t => [...t, { id, kind, title, lines }]);
    setTimeout(() => this.dismiss(id), kind === 'err' ? 7000 : 3500);
  }
}
