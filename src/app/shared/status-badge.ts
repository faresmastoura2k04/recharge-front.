import { NgClass } from '@angular/common';
import { Component, input } from '@angular/core';
import { LibellePipe } from '../pipe/libelle.pipe';

@Component({
  selector: 'app-status',
  imports: [NgClass, LibellePipe],
  template: `<span class="badge" [ngClass]="'s-' + value()">{{ value() | libelle }}</span>`,
})
export class StatusBadge {
  value = input.required<string>();
}
