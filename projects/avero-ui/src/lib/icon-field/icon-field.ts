import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

/** Decorative content only: SVGs, icon fonts or a loading indicator. */
@Component({
  selector: 'av-input-icon',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class AvInputIcon {}

/** Wrap one native avInput; icon placement follows the projected element order. */
@Component({
  selector: 'av-icon-field',
  template: '<ng-content />',
  styleUrl: './icon-field.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-icon-position]': 'iconPosition()' },
})
export class AvIconField {
  /** Use auto for icons before/after the input, or override a single icon's side. */
  readonly iconPosition = input<'auto' | 'left' | 'right'>('auto');
}
