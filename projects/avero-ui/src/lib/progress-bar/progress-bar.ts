import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, contentChild, input, TemplateRef } from '@angular/core';

export type AvProgressBarMode = 'determinate' | 'indeterminate';

@Component({
  selector: 'av-progress-bar',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './progress-bar.scss',
  host: {
    role: 'progressbar',
    'aria-valuemin': '0',
    'aria-valuemax': '100',
    '[attr.aria-valuenow]': 'mode() === "determinate" ? normalizedValue() : null',
    '[class.indeterminate]': 'mode() === "indeterminate"',
  },
  template: `
    <div class="fill" [style.width.%]="mode() === 'determinate' ? normalizedValue() : null" [style.background]="color() || null"></div>
    @if (mode() === 'determinate' && showValue()) {
      <div class="label" aria-hidden="true">
        @if (contentTemplate(); as template) {
          <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletContext]="{ $implicit: normalizedValue() }" />
        } @else { {{ normalizedValue() }}{{ unit() }} }
      </div>
    }
  `,
})
export class AvProgressBar {
  readonly value = input<number | null | undefined>(0);
  readonly mode = input<AvProgressBarMode>('determinate');
  readonly showValue = input(true, { transform: booleanAttribute });
  readonly unit = input('%');
  readonly color = input('');
  protected readonly contentTemplate = contentChild<TemplateRef<{ $implicit: number }>>('content');
  protected readonly normalizedValue = computed(() => {
    const value = this.value();
    return typeof value === 'number' && Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
  });
}
