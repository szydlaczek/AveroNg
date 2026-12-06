import { AvFluidControl } from 'avero-ui/fluid';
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
import { AvInput } from 'avero-ui/input';

export interface AvInputNumberChangeEvent {
  value: number | null;
  originalEvent: Event;
}

@Component({
  hostDirectives: [{ directive: AvFluidControl, inputs: ['fluid'] }],
  selector: 'av-input-number',
  imports: [AvInput],
  templateUrl: './input-number.html',
  styleUrl: './input-number.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AvInputNumber), multi: true },
  ],
})
export class AvInputNumber implements ControlValueAccessor {
  readonly inputId = input.required<string>();
  readonly label = input.required<string>();
  readonly min = input<number | null>(null);
  readonly max = input<number | null>(null);
  readonly step = input(1);
  readonly showButtons = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly avSize = input<'sm' | 'md' | 'lg'>('md');
  readonly placeholder = input('');
  readonly prefix = input('');
  readonly suffix = input('');
  readonly describedBy = input<string | null>(null);
  readonly onChange = output<AvInputNumberChangeEvent>();
  protected readonly value = signal<number | null>(null);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly safeStep = computed(() =>
    Number.isFinite(this.step()) && this.step() > 0 ? this.step() : 1,
  );
  private propagateChange: (value: number | null) => void = () => {};
  protected onTouched: () => void = () => {};
  writeValue(value: number | null): void {
    this.value.set(typeof value === 'number' && Number.isFinite(value) ? value : null);
  }
  registerOnChange(fn: (value: number | null) => void): void {
    this.propagateChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(value: boolean): void {
    this.formDisabled.set(value);
  }
  private clamp(value: number): number {
    return Math.min(this.max() ?? Infinity, Math.max(this.min() ?? -Infinity, value));
  }
  private commit(value: number | null, event: Event): void {
    if (this.isDisabled() || this.readonly() || Object.is(value, this.value())) return;
    this.value.set(value);
    this.propagateChange(value);
    this.onChange.emit({ value, originalEvent: event });
  }
  protected edit(event: Event): void {
    const field = event.target as HTMLInputElement;
    this.commit(Number.isFinite(field.valueAsNumber) ? field.valueAsNumber : null, event);
  }
  protected finish(event: Event): void {
    const field = event.target as HTMLInputElement;
    if (this.value() !== null) this.commit(this.clamp(this.value()!), event);
    field.value = this.value() === null ? '' : String(this.value());
    this.onTouched();
  }
  protected blocked(direction: number): boolean {
    return (
      this.isDisabled() ||
      this.readonly() ||
      (this.value() !== null &&
        (direction > 0
          ? this.value()! >= (this.max() ?? Infinity)
          : this.value()! <= (this.min() ?? -Infinity)))
    );
  }
  protected spin(direction: number, event: Event): void {
    if (this.blocked(direction)) return;
    const current = this.value();
    const next =
      current === null
        ? this.clamp(0)
        : this.clamp(Number((current + direction * this.safeStep()).toPrecision(15)));
    if (Number.isFinite(next)) this.commit(next, event);
    this.onTouched();
  }
  protected key(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      this.spin(event.key === 'ArrowUp' ? 1 : -1, event);
    }
  }
}
