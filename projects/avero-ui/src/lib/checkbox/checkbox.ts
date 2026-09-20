import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  model,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export type AvCheckboxValue = boolean | readonly unknown[];

@Component({
  selector: 'av-checkbox',
  standalone: true,
  templateUrl: './checkbox.html',
  styleUrl: './checkbox.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AvCheckbox), multi: true },
  ],
})
export class AvCheckbox implements ControlValueAccessor {
  readonly label = input.required<string>();
  readonly inputId = input<string | null>(null);
  readonly name = input<string | null>(null);
  readonly avSize = input<'sm' | 'md' | 'lg'>('md');
  readonly binary = input(true, { transform: booleanAttribute });
  readonly value = input<unknown>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly describedBy = input<string | null>(null);
  readonly indeterminate = model(false);
  private readonly current = signal<AvCheckboxValue>(false);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly checked = computed(() => {
    const current = this.current();
    return this.binary()
      ? current === true
      : Array.isArray(current) && current.some((item) => Object.is(item, this.value()));
  });
  private onChange: (value: AvCheckboxValue) => void = () => {};
  protected onTouched: () => void = () => {};
  writeValue(value: AvCheckboxValue | null): void {
    this.current.set(value ?? false);
  }
  registerOnChange(fn: (value: AvCheckboxValue) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(value: boolean): void {
    this.formDisabled.set(value);
  }
  protected change(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const current = this.current();
    const values = Array.isArray(current) ? current : [];
    const next = this.binary()
      ? checked
      : checked
        ? values.some((item) => Object.is(item, this.value()))
          ? [...values]
          : [...values, this.value()]
        : values.filter((item) => !Object.is(item, this.value()));
    this.indeterminate.set(false);
    this.current.set(next);
    this.onChange(next);
  }
}
