import { inject as injectFluid } from '@angular/core';
import { AvFluidControl } from '../fluid/fluid';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, forwardRef, input, output, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface AvToggleButtonChangeEvent {
  checked: boolean;
  originalEvent: Event;
}

@Component({
  hostDirectives: [{ directive: AvFluidControl, inputs: ['fluid'] }],
  selector: 'av-toggle-button',
  standalone: true,
  templateUrl: './toggle-button.html',
  styleUrl: './toggle-button.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.fluid]': 'fluid()' },
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AvToggleButton), multi: true }],
})
export class AvToggleButton implements ControlValueAccessor {
  readonly onLabel = input('Yes');
  readonly offLabel = input('No');
  /** CSS classes for icons from the application's icon library. */
  readonly onIcon = input<string | null>(null);
  readonly offIcon = input<string | null>(null);
  readonly iconPos = input<'left' | 'right'>('left');
  readonly ariaLabel = input<string | null>(null);
  readonly ariaLabelledBy = input<string | null>(null);
  readonly describedBy = input<string | null>(null);
  readonly inputId = input<string | null>(null);
  readonly name = input<string | null>(null);
  readonly avSize = input<'sm' | 'md' | 'lg'>('md');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly fluid = injectFluid(AvFluidControl).expanded;
  readonly onChange = output<AvToggleButtonChangeEvent>();
  protected readonly checked = signal(false);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly icon = computed(() => this.checked() ? this.onIcon() : this.offIcon());
  private propagateChange: (value: boolean) => void = () => {};
  protected onTouched: () => void = () => {};

  writeValue(value: boolean | null): void { this.checked.set(value === true); }
  registerOnChange(fn: (value: boolean) => void): void { this.propagateChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(value: boolean): void { this.formDisabled.set(value); }

  protected toggle(event: Event): void {
    if (this.isDisabled() || (event.currentTarget as HTMLButtonElement).matches(':disabled')) return;
    const checked = !this.checked();
    this.checked.set(checked);
    this.propagateChange(checked);
    this.onChange.emit({ checked, originalEvent: event });
  }
}
