import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  output,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface AvSwitchChangeEvent {
  checked: boolean;
  originalEvent: Event;
}

@Component({
  selector: 'av-switch',
  standalone: true,
  templateUrl: './switch.html',
  styleUrl: './switch.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AvSwitch), multi: true }],
})
export class AvSwitch implements ControlValueAccessor {
  readonly label = input.required<string>();
  readonly inputId = input<string | null>(null);
  readonly name = input<string | null>(null);
  readonly avSize = input<'sm' | 'md' | 'lg'>('md');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly describedBy = input<string | null>(null);
  /** Emitted only after a user changes the value. */
  readonly onChange = output<AvSwitchChangeEvent>();
  protected readonly checked = signal(false);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private propagateChange: (value: boolean) => void = () => {};
  protected onTouched: () => void = () => {};
  writeValue(value: boolean | null): void {
    this.checked.set(value === true);
  }
  registerOnChange(fn: (value: boolean) => void): void {
    this.propagateChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(value: boolean): void {
    this.formDisabled.set(value);
  }
  protected preventReadonly(event: Event): void {
    if (this.readonly()) event.preventDefault();
  }
  protected change(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (this.isDisabled() || this.readonly()) {
      input.checked = this.checked();
      return;
    }
    this.checked.set(input.checked);
    this.propagateChange(input.checked);
    this.onChange.emit({ checked: input.checked, originalEvent: event });
  }
}
