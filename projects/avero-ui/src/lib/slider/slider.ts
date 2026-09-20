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

export interface AvSliderChangeEvent {
  value: number;
  originalEvent: Event;
}

@Component({
  selector: 'av-slider',
  standalone: true,
  templateUrl: './slider.html',
  styleUrl: './slider.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AvSlider), multi: true }],
})
export class AvSlider implements ControlValueAccessor {
  readonly inputId = input.required<string>();
  readonly label = input.required<string>();
  readonly min = input(0);
  readonly max = input(100);
  readonly step = input(1);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly showValue = input(true, { transform: booleanAttribute });
  readonly describedBy = input<string | null>(null);
  readonly valueText = input<string | null>(null);
  readonly onChange = output<AvSliderChangeEvent>();
  /** Emitted by the native change event when the user commits a value. */
  readonly onSlideEnd = output<AvSliderChangeEvent>();
  private readonly current = signal<number | null>(null);
  private readonly formDisabled = signal(false);
  protected readonly lower = computed(() => (Number.isFinite(this.min()) ? this.min() : 0));
  protected readonly upper = computed(() =>
    Math.max(this.lower(), Number.isFinite(this.max()) ? this.max() : 100),
  );
  protected readonly increment = computed(() =>
    Number.isFinite(this.step()) && this.step() > 0 ? this.step() : 1,
  );
  protected readonly locked = computed(
    () => this.disabled() || this.formDisabled() || this.lower() === this.upper(),
  );
  protected readonly value = computed(() => this.normalize(this.current() ?? this.lower()));
  protected readonly progress = computed(() =>
    this.upper() === this.lower()
      ? 0
      : ((this.value() - this.lower()) / (this.upper() - this.lower())) * 100,
  );
  private propagateChange: (value: number) => void = () => {};
  private onTouched: () => void = () => {};
  private normalize(value: number): number {
    const bounded = Math.min(this.upper(), Math.max(this.lower(), value));
    const steps = Math.min(
      Math.round((bounded - this.lower()) / this.increment()),
      Math.floor(Number(((this.upper() - this.lower()) / this.increment()).toPrecision(15))),
    );
    return Number((this.lower() + steps * this.increment()).toPrecision(15));
  }
  writeValue(value: number | null): void {
    this.current.set(typeof value === 'number' && Number.isFinite(value) ? value : null);
  }
  registerOnChange(fn: (value: number) => void): void {
    this.propagateChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(value: boolean): void {
    this.formDisabled.set(value);
  }
  protected change(event: Event): void {
    if (this.locked()) return;
    const field = event.target as HTMLInputElement;
    const value = this.normalize(field.valueAsNumber);
    if (!Number.isFinite(value)) return;
    field.value = String(value);
    if (Object.is(value, this.current())) return;
    this.current.set(value);
    this.propagateChange(value);
    this.onChange.emit({ value, originalEvent: event });
  }
  protected finish(event: Event): void {
    if (this.locked()) return;
    this.change(event);
    this.onTouched();
    this.onSlideEnd.emit({ value: this.value(), originalEvent: event });
  }
  protected blur(): void {
    this.onTouched();
  }
}
