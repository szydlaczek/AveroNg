import { AvFluidControl } from '../fluid/fluid';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type AvInputSize = 'sm' | 'md' | 'lg';

/** Styles a native input without replacing its value, events or disabled state. */
@Component({
  hostDirectives: [{ directive: AvFluidControl, inputs: ['fluid'] }],
  selector: 'input[avInput]',
  standalone: true,
  template: '',
  styleUrl: './input.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'av-input',
    '[attr.data-av-size]': 'avSize()',
  },
})
export class AvInput {
  readonly avSize = input<AvInputSize>('md');
}
