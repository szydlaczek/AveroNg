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

export interface AvKnobChangeEvent {
  value: number;
  originalEvent: Event;
}

@Component({
  selector: 'av-knob',
  standalone: true,
  templateUrl: './knob.html',
  styleUrl: './knob.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AvKnob), multi: true }],
})
export class AvKnob implements ControlValueAccessor {
  readonly min = input(0);
  readonly max = input(100);
  readonly step = input(1);
  readonly size = input(100);
  readonly strokeWidth = input(14);
  readonly valueTemplate = input('{value}');
  readonly showValue = input(true, { transform: booleanAttribute });
  readonly valueColor = input<string | null>(null);
  readonly rangeColor = input<string | null>(null);
  readonly textColor = input<string | null>(null);
  readonly ariaLabel = input('Value');
  readonly ariaLabelledBy = input<string | null>(null);
  readonly describedBy = input<string | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly onChange = output<AvKnobChangeEvent>();
  private readonly current = signal<number | null>(null);
  private readonly formDisabled = signal(false);
  private pointerId: number | null = null;
  protected readonly lower = computed(() => (Number.isFinite(this.min()) ? this.min() : 0));
  protected readonly upper = computed(() =>
    Math.max(this.lower(), Number.isFinite(this.max()) ? this.max() : 100),
  );
  protected readonly increment = computed(() =>
    Number.isFinite(this.step()) && this.step() > 0 ? this.step() : 1,
  );
  protected readonly diameter = computed(() =>
    Number.isFinite(this.size()) ? Math.max(24, this.size()) : 100,
  );
  protected readonly stroke = computed(() =>
    Number.isFinite(this.strokeWidth()) ? Math.min(40, Math.max(1, this.strokeWidth())) : 14,
  );
  protected readonly isDisabled = computed(
    () => this.disabled() || this.formDisabled() || this.lower() === this.upper(),
  );
  protected readonly value = computed(() => this.normalize(this.current() ?? this.lower()));
  protected readonly text = computed(() =>
    this.valueTemplate().replaceAll('{value}', String(this.value())),
  );
  protected readonly progress = computed(() =>
    this.upper() === this.lower()
      ? 0
      : ((this.value() - this.lower()) / (this.upper() - this.lower())) * 100,
  );
  protected readonly arc = computed(() => {
    const r = 50 - this.stroke() / 2 - 2;
    const offset = r / Math.sqrt(2);
    return `M ${50 - offset} ${50 + offset} A ${r} ${r} 0 1 1 ${50 + offset} ${50 + offset}`;
  });
  private propagateChange: (value: number) => void = () => {};
  protected onTouched: () => void = () => {};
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

  private normalize(value: number): number {
    const bounded = Math.min(this.upper(), Math.max(this.lower(), value));
    if (bounded === this.upper()) return this.upper();
    const stepped =
      this.lower() + Math.round((bounded - this.lower()) / this.increment()) * this.increment();
    return Math.min(this.upper(), Math.max(this.lower(), Number(stepped.toPrecision(15))));
  }
  private change(value: number, event: Event): void {
    if (this.isDisabled() || this.readonly()) return;
    const next = this.normalize(value);
    if (next === this.value()) return;
    this.current.set(next);
    this.propagateChange(next);
    this.onChange.emit({ value: next, originalEvent: event });
  }
  protected keydown(event: KeyboardEvent): void {
    if (this.isDisabled() || this.readonly()) return;
    let next: number;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        next = this.value() + this.increment();
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        next = this.value() - this.increment();
        break;
      case 'PageUp':
        next = this.value() + this.increment() * 10;
        break;
      case 'PageDown':
        next = this.value() - this.increment() * 10;
        break;
      case 'Home':
        next = this.lower();
        break;
      case 'End':
        next = this.upper();
        break;
      default:
        return;
    }
    event.preventDefault();
    this.change(next, event);
  }
  protected pointerDown(event: PointerEvent): void {
    if (this.isDisabled() || this.readonly() || event.button !== 0 || this.pointerId !== null)
      return;
    const element = event.currentTarget as HTMLElement;
    event.preventDefault();
    element.focus();
    this.pointerId = event.pointerId;
    element.setPointerCapture(event.pointerId);
    this.updatePointer(event);
  }
  protected pointerMove(event: PointerEvent): void {
    if (this.pointerId === event.pointerId) this.updatePointer(event);
  }
  protected pointerEnd(event: PointerEvent): void {
    if (this.pointerId !== event.pointerId) return;
    this.pointerId = null;
    const element = event.currentTarget as HTMLElement;
    if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
    this.onTouched();
  }
  private updatePointer(event: PointerEvent): void {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    if (Math.hypot(x, y) < Math.min(rect.width, rect.height) * 0.1) return;
    let angle = ((Math.atan2(y, x) * 180) / Math.PI - 135 + 360) % 360;
    if (angle > 270) angle = angle > 315 ? 0 : 270;
    this.change(this.lower() + (angle / 270) * (this.upper() - this.lower()), event);
  }
}
