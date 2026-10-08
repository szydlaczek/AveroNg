import { DOCUMENT } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  AvColorPickerFormat,
  AvColorPickerHSB,
  AvColorPickerValue,
  clamp,
  hsbToRgb,
  parseColor,
  toHex,
} from './color-picker-color';
export type {
  AvColorPickerFormat,
  AvColorPickerHSB,
  AvColorPickerRGB,
  AvColorPickerValue,
} from './color-picker-color';
export interface AvColorPickerChangeEvent {
  originalEvent: Event;
  value: AvColorPickerValue;
}

@Component({
  selector: 'av-color-picker',
  templateUrl: './color-picker.html',
  styleUrl: './color-picker.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AvColorPicker), multi: true },
  ],
  host: {
    '(document:pointerdown)': 'outside($event)',
    '(focusout)': 'leave($event)',
    '(keydown.escape)': 'escape($event)',
  },
})
export class AvColorPicker implements ControlValueAccessor {
  readonly inputId = input.required<string>();
  readonly label = input.required<string>();
  readonly format = input<AvColorPickerFormat>('hex');
  readonly inline = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly defaultColor = input('ff0000');
  readonly describedBy = input<string | null>(null);
  readonly avSize = input<'sm' | 'md' | 'lg'>('md');
  readonly hueLabel = input('Hue');
  readonly saturationLabel = input('Saturation');
  readonly brightnessLabel = input('Brightness');
  readonly hexLabel = input('Hex color');
  readonly closeLabel = input('Done');
  readonly onChange = output<AvColorPickerChangeEvent>();
  readonly onShow = output<void>();
  readonly onHide = output<void>();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly hueInput = viewChild<ElementRef<HTMLInputElement>>('hueInput');
  private readonly plane = viewChild<ElementRef<HTMLElement>>('plane');
  private readonly current = signal<AvColorPickerHSB | null>(null);
  private readonly formDisabled = signal(false);
  private readonly focusPending = signal(false);
  protected readonly opened = signal(false);
  protected readonly above = signal(false);
  protected readonly panelMaxHeight = signal(500);
  protected readonly panelMaxWidth = signal(280);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly locked = computed(() => this.isDisabled() || this.readonly());
  protected readonly color = computed(
    () => this.current() ?? parseColor(this.defaultColor()) ?? { h: 0, s: 100, b: 100 },
  );
  protected readonly hex = computed(() => toHex(this.color()));
  protected readonly hueColor = computed(() => '#' + toHex({ h: this.color().h, s: 100, b: 100 }));
  protected readonly hasValue = computed(() => this.current() !== null);
  protected readonly channels = ['s', 'b'] as const;
  private pointerId: number | null = null;
  private change: (value: AvColorPickerValue) => void = () => {};
  private touched: () => void = () => {};
  constructor() {
    effect(() => {
      if (this.locked() || this.inline()) {
        this.close();
        this.endDrag();
      }
    });
    afterRenderEffect(() => {
      if (this.opened() && this.focusPending()) {
        this.hueInput()?.nativeElement.focus();
        this.focusPending.set(false);
      }
    });
  }
  writeValue(value: unknown): void {
    this.current.set(parseColor(value));
  }
  registerOnChange(fn: (value: AvColorPickerValue) => void): void {
    this.change = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.touched = fn;
  }
  setDisabledState(value: boolean): void {
    this.formDisabled.set(value);
  }
  protected rounded(value: number): number {
    return Math.round(value);
  }
  protected toggle(): void {
    if (this.locked()) return;
    if (this.opened()) {
      this.close();
      return;
    }
    const rect = this.trigger()?.nativeElement.getBoundingClientRect();
    const viewport = this.document.defaultView;
    const below = (viewport?.innerHeight ?? 800) - (rect?.bottom ?? 0) - 12;
    const above = (rect?.top ?? 0) - 12;
    this.above.set(below < 440 && above > below);
    this.panelMaxHeight.set(Math.max(80, this.above() ? above : below));
    const rtl = viewport?.getComputedStyle(this.host.nativeElement).direction === 'rtl';
    this.panelMaxWidth.set(
      Math.max(
        120,
        Math.min(
          280,
          rtl ? (rect?.right ?? 292) - 12 : (viewport?.innerWidth ?? 800) - (rect?.left ?? 0) - 12,
        ),
      ),
    );
    this.opened.set(true);
    this.focusPending.set(true);
    this.onShow.emit();
  }
  protected close(restore = false): void {
    if (!this.opened()) return;
    this.opened.set(false);
    this.focusPending.set(false);
    this.endDrag();
    this.onHide.emit();
    if (restore) {
      this.trigger()?.nativeElement.focus();
      this.touched();
    }
  }
  protected escape(event: Event): void {
    if (this.opened()) {
      event.preventDefault();
      event.stopPropagation();
      this.close(true);
    }
  }
  protected accept(event: Event): void {
    if (this.locked()) return;
    if (!this.hasValue()) this.commit(this.color(), event);
    this.close(true);
  }
  protected enter(event: Event): void {
    if (this.inline() || (event.target as HTMLElement).tagName !== 'INPUT') return;
    event.preventDefault();
    if ((event.target as HTMLInputElement).type === 'text') this.editHex(event);
    this.accept(event);
  }
  private commit(color: AvColorPickerHSB, event: Event): void {
    if (this.locked()) return;
    this.current.set(color);
    const value: AvColorPickerValue =
      this.format() === 'hex'
        ? toHex(color)
        : this.format() === 'rgb'
          ? hsbToRgb(color)
          : { h: Math.round(color.h), s: Math.round(color.s), b: Math.round(color.b) };
    this.change(value);
    this.onChange.emit({ value, originalEvent: event });
  }
  protected channel(event: Event, channel: 'h' | 's' | 'b'): void {
    const value = (event.target as HTMLInputElement).valueAsNumber;
    if (Number.isFinite(value))
      this.commit({ ...this.color(), [channel]: clamp(value, channel === 'h' ? 360 : 100) }, event);
  }
  protected editHex(event: Event): void {
    const field = event.target as HTMLInputElement;
    const color = parseColor(field.value);
    if (color) this.commit(color, event);
    field.value = '#' + this.hex();
  }
  protected startDrag(event: PointerEvent): void {
    if (this.locked() || event.button !== 0 || this.pointerId !== null) return;
    event.preventDefault();
    this.pointerId = event.pointerId;
    this.plane()?.nativeElement.setPointerCapture?.(event.pointerId);
    this.hueInput()?.nativeElement.focus({ preventScroll: true });
    this.drag(event);
  }
  protected drag(event: PointerEvent): void {
    if (this.locked() || event.pointerId !== this.pointerId) return;
    const rect = this.plane()?.nativeElement.getBoundingClientRect();
    if (!rect?.width || !rect.height) return;
    this.commit(
      {
        h: this.color().h,
        s: clamp(((event.clientX - rect.left) / rect.width) * 100, 100),
        b: clamp(((rect.bottom - event.clientY) / rect.height) * 100, 100),
      },
      event,
    );
  }
  protected finishDrag(event: PointerEvent): void {
    if (event.pointerId !== this.pointerId) return;
    if (event.type === 'pointerup') this.drag(event);
    this.endDrag();
    this.touched();
  }
  private endDrag(): void {
    const element = this.plane()?.nativeElement;
    if (this.pointerId !== null && element?.hasPointerCapture?.(this.pointerId))
      element.releasePointerCapture(this.pointerId);
    this.pointerId = null;
  }
  protected markTouched(): void {
    this.touched();
  }
  protected outside(event: Event): void {
    if (this.opened() && !this.host.nativeElement.contains(event.target as Node)) {
      this.close();
      this.touched();
    }
  }
  protected leave(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.close();
      this.touched();
    }
  }
}
