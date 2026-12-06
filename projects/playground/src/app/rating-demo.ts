import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvRating } from 'avero-ui/rating';

@Component({
  selector: 'app-rating-demo',
  imports: [AvRating, AvButton, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './rating-demo.html',
  styleUrls: ['./component-demo.scss', './switch-demo.scss'],
})
export class RatingDemo {
  protected readonly value = signal(3);
  protected readonly control = new FormControl<number | null>(null, Validators.required);
  protected readonly event = signal('Select a rating.');
  protected readonly sections = ['Overview', 'Stars', 'Template', 'States', 'Forms', 'Usage'];
  protected readonly basicCode = '<av-rating ariaLabel="Product rating" [(ngModel)]="value" />';
  protected readonly usage = `import { AvRating } from 'avero-ui';
// Import FormsModule or ReactiveFormsModule alongside AvRating.
<av-rating [stars]="10" [formControl]="rating" />
<av-rating [(ngModel)]="value">
  <ng-template #onicon>♥</ng-template>
  <ng-template #officon>♡</ng-template>
</av-rating>`;
}
