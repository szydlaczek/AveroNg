import { AvFluidControl } from 'avero-ui/fluid';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type AvButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type AvButtonSize = 'sm' | 'md' | 'lg';

/** Styles a native button while preserving its events and disabled state. */
@Component({
  hostDirectives: [{ directive: AvFluidControl, inputs: ['fluid'] }],
  selector: 'button[avButton]',
  standalone: true,
  template: '<ng-content />',
  styleUrl: './button.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'av-button',
    '[attr.data-av-variant]': 'variant()',
    '[attr.data-av-size]': 'avSize()',
    '[attr.type]': 'type()',
  },
})
export class AvButton {
  readonly variant = input<AvButtonVariant>('primary');
  readonly avSize = input<AvButtonSize>('md');
  readonly type = input<'button' | 'submit' | 'reset'>('button');
}
