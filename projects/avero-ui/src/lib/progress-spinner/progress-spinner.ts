import { ChangeDetectionStrategy, Component, computed, input, numberAttribute } from '@angular/core';

@Component({
  selector: 'av-progress-spinner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './progress-spinner.scss',
  host: {
    role: 'progressbar',
    '[attr.aria-label]': 'labelAttribute() || ariaLabel() || null',
  },
  template: `<svg viewBox="0 0 50 50" aria-hidden="true" focusable="false" [style.animation-duration]="duration()">
    <circle cx="25" cy="25" r="20" [attr.stroke-width]="width()" [attr.fill]="fill()" />
  </svg>`,
})
export class AvProgressSpinner {
  readonly strokeWidth = input(2, { transform: numberAttribute });
  readonly fill = input('transparent');
  readonly animationDuration = input('2s');
  readonly ariaLabel = input('');
  readonly labelAttribute = input('', { alias: 'aria-label' });
  protected readonly width = computed(() => Number.isFinite(this.strokeWidth()) ? Math.min(10, Math.max(1, this.strokeWidth())) : 2);
  protected readonly duration = computed(() => {
    const value = this.animationDuration().trim();
    return /^(?:\d+(?:\.\d+)?|\.\d+)(?:ms|s)$/.test(value) && parseFloat(value) > 0 ? value : '2s';
  });
}
