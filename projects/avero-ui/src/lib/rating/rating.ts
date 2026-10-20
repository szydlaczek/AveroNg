import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  forwardRef,
  input,
  output,
  signal,
  TemplateRef,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface AvRatingChangeEvent {
  value: number;
  originalEvent: Event;
}

@Component({
  selector: 'av-rating',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './rating.html',
  styleUrl: './rating.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AvRating), multi: true }],
})
export class AvRating implements ControlValueAccessor {
  readonly stars = input(5);
  readonly ariaLabel = input('Rating');
  readonly ariaLabelledBy = input<string | null>(null);
  readonly describedBy = input<string | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly onChange = output<AvRatingChangeEvent>();
  readonly onicon = contentChild<TemplateRef<unknown>>('onicon');
  readonly officon = contentChild<TemplateRef<unknown>>('officon');
  protected readonly value = signal<number | null>(null);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly items = computed(() =>
    Array.from(
      { length: Number.isFinite(this.stars()) ? Math.max(1, Math.floor(this.stars())) : 5 },
      (_, i) => i + 1,
    ),
  );
  protected readonly selected = computed(() =>
    Math.min(this.items().length, Math.max(0, Math.floor(this.value() ?? 0))),
  );
  private propagateChange: (value: number) => void = () => {};
  protected onTouched: () => void = () => {};

  writeValue(value: number | null): void {
    this.value.set(typeof value === 'number' && Number.isFinite(value) ? value : null);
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

  protected select(value: number, event: Event): void {
    if (this.isDisabled() || this.readonly() || this.selected() === value) return;
    this.value.set(value);
    this.propagateChange(value);
    this.onChange.emit({ value, originalEvent: event });
  }

  protected keydown(event: KeyboardEvent, current: number): void {
    if (this.isDisabled() || this.readonly()) return;
    let next: number;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = (current % this.items().length) + 1;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        next = ((current + this.items().length - 2) % this.items().length) + 1;
        break;
      case 'Home':
        next = 1;
        break;
      case 'End':
        next = this.items().length;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.select(next, event);
    const button = event.currentTarget as HTMLButtonElement;
    button.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next - 1]?.focus();
  }
}
