import { inject as injectFluid } from '@angular/core';
import { AvFluidControl } from '../fluid/fluid';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  forwardRef,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { AvInput } from '../input/input';
import { accepts, compileMask, formatMask, parseMask } from './mask';

export interface AvInputMaskEvent {
  originalEvent: Event;
  value: string | null;
  unmaskedValue: string;
}
@Component({
  hostDirectives: [{ directive: AvFluidControl, inputs: ['fluid'] }],
  selector: 'av-input-mask',
  imports: [AvInput],
  templateUrl: './input-mask.html',
  styleUrl: './input-mask.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.fluid]': 'fluid()' },
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AvInputMask), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => AvInputMask), multi: true },
  ],
})
export class AvInputMask implements ControlValueAccessor, Validator {
  readonly inputId = input.required<string>();
  readonly label = input.required<string>();
  readonly mask = input.required<string>();
  readonly slotChar = input('_');
  readonly placeholder = input('');
  readonly unmask = input(false, { transform: booleanAttribute });
  readonly autoClear = input(true, { transform: booleanAttribute });
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly clearLabel = input('Clear value');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly fluid = injectFluid(AvFluidControl).expanded;
  readonly avSize = input<'sm' | 'md' | 'lg'>('md');
  readonly variant = input<'outlined' | 'filled'>('outlined');
  readonly describedBy = input<string | null>(null);
  readonly autocomplete = input('off');
  readonly inputmode = input<'text' | 'tel' | 'numeric'>('text');
  readonly name = input<string | null>(null);
  readonly onComplete = output<AvInputMaskEvent>();
  readonly onInput = output<AvInputMaskEvent>();
  readonly onClear = output<Event>();
  private readonly field = viewChild('field', { read: ElementRef<HTMLInputElement> });
  private readonly values = signal<(string | null)[]>([]);
  private readonly formDisabled = signal(false);
  protected readonly focused = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly locked = computed(() => this.isDisabled() || this.readonly());
  private readonly slots = computed(() => compileMask(this.mask()));
  protected readonly hasValue = computed(() => this.values().some(Boolean));
  protected readonly display = computed(() =>
    formatMask(this.values(), this.slots(), this.slotChar(), this.focused()),
  );
  private readonly complete = computed(() =>
    this.slots().every((slot, i) => slot.literal !== null || slot.optional || !!this.values()[i]),
  );
  private source = '';
  private composing = false;
  private change: (value: string | null) => void = () => {};
  private touched: () => void = () => {};
  private validatorChanged = () => {};
  constructor() {
    effect(() => {
      const slots = this.slots(),
        placeholder = this.slotChar();
      untracked(() => {
        this.values.set(parseMask(this.source, slots, placeholder));
        this.validatorChanged();
      });
    });
  }
  writeValue(value: unknown): void {
    this.source = typeof value === 'string' ? value : '';
    this.values.set(parseMask(this.source, this.slots(), this.slotChar()));
  }
  registerOnChange(fn: (value: string | null) => void): void {
    this.change = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.touched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
  registerOnValidatorChange(fn: () => void): void {
    this.validatorChanged = fn;
  }
  validate(control: AbstractControl): ValidationErrors | null {
    if (control.value == null || control.value === '') return null;
    const values =
      String(control.value) === this.source ||
      (this.unmask() && String(control.value) === this.values().filter(Boolean).join(''))
        ? this.values()
        : parseMask(String(control.value), this.slots(), this.slotChar());
    return this.slots().some((slot, i) => slot.literal === null && !slot.optional && !values[i])
      ? { mask: { requiredMask: this.mask() } }
      : null;
  }
  private sync(caret?: number): void {
    const element = this.field()?.nativeElement;
    if (!element) return;
    element.value = this.display();
    if (caret !== undefined) element.setSelectionRange(caret, caret);
  }
  protected focus(): void {
    this.focused.set(true);
    this.sync();
    if (!this.hasValue()) this.sync(this.nextSlot(0));
  }
  protected blur(event: Event): void {
    this.composing = false;
    if (!this.locked() && this.autoClear() && this.hasValue() && !this.complete())
      this.commit(
        this.slots().map(() => null),
        event,
      );
    this.focused.set(false);
    this.sync();
    this.touched();
  }
  private nextSlot(start: number): number {
    const next = this.slots().findIndex((slot, i) => i >= start && slot.literal === null);
    return next < 0 ? this.slots().length : next;
  }
  private commit(values: (string | null)[], event: Event): void {
    const wasComplete = this.hasValue() && this.complete();
    const changed = values.some((value, i) => value !== this.values()[i]);
    this.values.set(values);
    this.source = formatMask(values, this.slots(), this.slotChar(), false);
    if (!changed) return;
    const raw = values.filter(Boolean).join('');
    const value = raw ? (this.unmask() ? raw : this.source) : null;
    this.change(value);
    this.validatorChanged();
    const detail = { originalEvent: event, value, unmaskedValue: raw };
    this.onInput.emit(detail);
    if (!wasComplete && this.hasValue() && this.complete()) this.onComplete.emit(detail);
  }
  private insert(text: string, event: Event): void {
    const field = this.field()!.nativeElement;
    const start = field.selectionStart ?? 0,
      end = field.selectionEnd ?? start;
    const values = [...this.values()];
    for (let i = start; i < end; i++) values[i] = null;
    let cursor = start;
    for (const char of text) {
      if (cursor >= this.slots().length) break;
      if (this.slots()[cursor].literal === char) {
        cursor++;
        continue;
      }
      cursor = this.nextSlot(cursor);
      if (cursor < this.slots().length && accepts(this.slots()[cursor], char)) {
        values[cursor] = char;
        cursor = this.nextSlot(cursor + 1);
      }
    }
    this.commit(values, event);
    this.sync(cursor);
  }
  protected beforeInput(event: InputEvent): void {
    if (this.locked()) {
      event.preventDefault();
      return;
    }
    if (this.composing || event.isComposing || !event.cancelable) return;
    if (event.inputType.startsWith('insert') && event.data !== null) {
      event.preventDefault();
      this.insert(event.data, event);
    } else if (event.inputType.startsWith('delete')) {
      event.preventDefault();
      const field = this.field()!.nativeElement;
      let start = field.selectionStart ?? 0,
        end = field.selectionEnd ?? start;
      if (start === end) {
        if (event.inputType.includes('Backward')) {
          start--;
          while (start >= 0 && this.slots()[start]?.literal !== null) start--;
        } else {
          start = this.nextSlot(start);
          end = start + 1;
        }
      }
      const values = [...this.values()];
      for (let i = Math.max(0, start); i < Math.min(end, values.length); i++) values[i] = null;
      this.commit(values, event);
      this.sync(Math.max(0, Math.min(start, this.slots().length)));
    }
  }
  protected paste(event: ClipboardEvent): void {
    if (this.locked()) {
      event.preventDefault();
      return;
    }
    const text = event.clipboardData?.getData('text');
    if (text !== undefined) {
      event.preventDefault();
      this.insert(text, event);
    }
  }
  protected inputChanged(event: Event): void {
    if (this.composing) return;
    if (this.locked()) {
      this.sync();
      return;
    }
    const field = this.field()!.nativeElement;
    const caret = field.selectionStart ?? field.value.length;
    this.commit(parseMask(field.value, this.slots(), this.slotChar()), event);
    this.sync(this.nextSlot(Math.min(caret, this.slots().length)));
  }
  protected compositionStart(): void {
    this.composing = true;
  }
  protected compositionEnd(event: Event): void {
    this.composing = false;
    this.inputChanged(event);
  }
  protected clear(event: Event): void {
    if (this.locked()) return;
    this.commit(
      this.slots().map(() => null),
      event,
    );
    this.field()?.nativeElement.focus();
    this.sync(this.nextSlot(0));
    this.onClear.emit(event);
  }
}
