import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

function day(value: Date): Date {
  const result = new Date(value);
  result.setHours(0, 0, 0, 0);
  return result;
}

@Component({
  selector: 'av-calendar',
  standalone: true,
  templateUrl: './calendar.html',
  styleUrl: './calendar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AvCalendar), multi: true },
  ],
  host: {
    '(document:pointerdown)': 'outside($event)',
    '(focusout)': 'blur($event)',
    '(keydown.escape)': 'close(true)',
  },
})
export class AvCalendar implements ControlValueAccessor {
  readonly inputId = input.required<string>();
  readonly label = input.required<string>();
  readonly placeholder = input('Select a date');
  readonly avSize = input<'sm' | 'md' | 'lg'>('md');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly describedBy = input<string | null>(null);
  readonly minDate = input<Date | null>(null);
  readonly maxDate = input<Date | null>(null);
  /** Emits a local date, or null on clear, only after user interaction. */
  readonly onSelect = output<Date | null>();
  private readonly element = inject(ElementRef<HTMLElement>);
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly value = signal<Date | null>(null);
  protected readonly opened = signal(false);
  protected readonly active = signal(day(new Date()));
  protected readonly month = signal(day(new Date()));
  private readonly focusPending = signal(false);
  protected readonly visible = computed(() => this.opened() && !this.isDisabled());
  protected readonly weekdays = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
  protected readonly weekdayNames = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];
  protected readonly heading = computed(() =>
    this.month().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
  );
  protected readonly display = computed(
    () => this.value()?.toLocaleDateString('en-GB') ?? this.placeholder(),
  );
  protected readonly weeks = computed(() => {
    const first = new Date(this.month());
    first.setDate(1);
    first.setDate(1 - ((first.getDay() + 6) % 7));
    return Array.from({ length: 6 }, (_, week) =>
      Array.from({ length: 7 }, (_, index) => {
        const date = new Date(first);
        date.setDate(first.getDate() + week * 7 + index);
        return date;
      }),
    );
  });
  private propagateChange: (value: Date | null) => void = () => {};
  private onTouched: () => void = () => {};
  constructor() {
    afterRenderEffect(() => {
      if (this.visible() && this.focusPending()) {
        this.panel()
          ?.nativeElement.querySelector<HTMLButtonElement>('[data-active="true"]')
          ?.focus();
        this.focusPending.set(false);
      }
    });
  }
  writeValue(value: Date | null): void {
    this.value.set(value instanceof Date && !Number.isNaN(value.getTime()) ? day(value) : null);
    this.opened.set(false);
  }
  registerOnChange(fn: (value: Date | null) => void): void {
    this.propagateChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(value: boolean): void {
    this.formDisabled.set(value);
    if (value) this.opened.set(false);
  }
  protected same(a: Date | null, b: Date): boolean {
    return a?.getTime() === b.getTime();
  }
  protected dateLabel(date: Date): string {
    return date.toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
  protected allowed(date: Date): boolean {
    return (
      (!this.minDate() || date >= day(this.minDate()!)) &&
      (!this.maxDate() || date <= day(this.maxDate()!))
    );
  }
  private clamp(date: Date): Date {
    if (this.minDate() && date < day(this.minDate()!)) return day(this.minDate()!);
    if (this.maxDate() && date > day(this.maxDate()!)) return day(this.maxDate()!);
    return date;
  }
  protected toggle(): void {
    if (this.isDisabled()) return;
    if (this.visible()) {
      this.close(false);
      return;
    }
    const date = this.clamp(this.value() ?? day(new Date()));
    this.active.set(date);
    this.month.set(date);
    this.opened.set(true);
    this.focusPending.set(true);
  }
  protected close(focus: boolean): void {
    if (!this.opened()) return;
    this.opened.set(false);
    if (focus) this.trigger()?.nativeElement.focus();
  }
  protected select(date: Date | null): void {
    if (this.isDisabled() || (date && !this.allowed(date))) return;
    this.value.set(date ? day(date) : null);
    this.propagateChange(date ? day(date) : null);
    this.onSelect.emit(date ? day(date) : null);
    this.onTouched();
    this.close(true);
  }
  protected today(): void {
    this.select(day(new Date()));
  }
  protected todayAllowed(): boolean {
    return this.allowed(day(new Date()));
  }
  protected moveMonth(delta: number): void {
    if (!this.canMoveMonth(delta)) return;
    const next = new Date(this.month());
    next.setDate(1);
    next.setMonth(next.getMonth() + delta);
    this.month.set(next);
    this.active.set(this.clamp(next));
  }
  protected canMoveMonth(delta: number): boolean {
    const first = new Date(this.month());
    first.setDate(1);
    first.setMonth(first.getMonth() + delta);
    const last = new Date(first);
    last.setMonth(last.getMonth() + 1);
    last.setDate(0);
    return (
      (!this.minDate() || last >= day(this.minDate()!)) &&
      (!this.maxDate() || first <= day(this.maxDate()!))
    );
  }
  protected key(event: KeyboardEvent, date: Date): void {
    const offsets: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
      Home: -(date.getDay() + 6) % 7,
      End: 6 - ((date.getDay() + 6) % 7),
    };
    if (!(event.key in offsets)) return;
    event.preventDefault();
    const next = new Date(date);
    next.setDate(next.getDate() + offsets[event.key]);
    const bounded = this.clamp(next);
    this.active.set(bounded);
    this.month.set(bounded);
    this.focusPending.set(true);
  }
  protected outside(event: Event): void {
    if (!this.element.nativeElement.contains(event.target as Node)) this.close(false);
  }
  protected blur(event: FocusEvent): void {
    if (!this.element.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.onTouched();
      this.close(false);
    }
  }
}
