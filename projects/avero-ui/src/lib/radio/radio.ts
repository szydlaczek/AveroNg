import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Styles a native radio while preserving browser grouping and Angular forms. */
@Component({
  selector: 'input[type=radio][avRadio]',
  standalone: true,
  template: '',
  styleUrl: './radio.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'av-radio', '[attr.data-av-size]': 'avSize()' },
})
export class AvRadio {
  readonly avSize = input<'sm' | 'md' | 'lg'>('md');
}
