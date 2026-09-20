import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Wrap one text-like avInput with placeholder=" " for native value detection. */
@Component({
  selector: 'av-float-label',
  standalone: true,
  template: `
    <label class="field">
      <ng-content select="input[avInput]" />
      <span class="label">{{ label() }}</span>
    </label>
  `,
  styleUrl: './float-label.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvFloatLabel {
  readonly label = input.required<string>();
}
