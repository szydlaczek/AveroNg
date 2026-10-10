import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChildren,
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

export interface AvInputOtpChangeEvent {
  originalEvent: Event;
  value: string | null;
}
@Component({
  selector: 'av-input-otp',
  imports: [AvInput, NgTemplateOutlet],
  templateUrl: './input-otp.html',
  styleUrl: './input-otp.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AvInputOtp), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => AvInputOtp), multi: true },
  ],
  host: { '(focusout)': 'leave($event)' },
})
export class AvInputOtp implements ControlValueAccessor, Validator {
  readonly inputId = input.required<string>();
  readonly label = input.required<string>();
  readonly length = input(4, { transform: numberAttribute });
  readonly integerOnly = input(false, { transform: booleanAttribute });
  readonly mask = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly describedBy = input<string | null>(null);
  readonly avSize = input<'sm' | 'md' | 'lg'>('md');
  readonly variant = input<'outlined' | 'filled'>('outlined');
  readonly separatorAfter = input(0, { transform: numberAttribute });
  readonly characterLabel = input('Character');
  readonly onChange = output<AvInputOtpChangeEvent>();
  readonly onComplete = output<AvInputOtpChangeEvent>();
  protected readonly separatorTemplate = contentChild<TemplateRef<unknown>>('separator');
  protected readonly count = computed(() =>
    Number.isFinite(this.length()) ? Math.max(1, Math.min(32, Math.floor(this.length()))) : 4,
  );
  protected readonly indices = computed(() => Array.from({ length: this.count() }, (_, i) => i));
  protected readonly cells = signal<string[]>([]);
  private readonly fields = viewChildren('field', { read: ElementRef<HTMLInputElement> });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private readonly locked = computed(() => this.isDisabled() || this.readonly());
  private readonly composing = new Set<number>();
  private source = '';
  private change: (value: string | null) => void = () => {};
  private touched = () => {};
  private validatorChanged = () => {};
  constructor() {
    effect(() => {
      const count = this.count();
      this.integerOnly();
      untracked(() => {
        this.cells.set(this.normalize(this.source, count));
        this.validatorChanged();
      });
    });
  }
  private characters(value: string): string[] {
    return Array.from(value).filter((char) =>
      this.integerOnly() ? /^[0-9]$/.test(char) : !/[\s\p{C}]/u.test(char),
    );
  }
  private normalize(value: string, count = this.count()): string[] {
    const chars = this.characters(value);
    return Array.from({ length: count }, (_, i) => chars[i] ?? '');
  }
  writeValue(value: unknown): void {
    this.source = typeof value === 'string' ? value : '';
    this.cells.set(this.normalize(this.source));
  }
  registerOnChange(fn: (value: string | null) => void): void {
    this.change = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.touched = fn;
  }
  setDisabledState(value: boolean): void {
    this.formDisabled.set(value);
  }
  registerOnValidatorChange(fn: () => void): void {
    this.validatorChanged = fn;
  }
  validate(control: AbstractControl): ValidationErrors | null {
    if (control.value == null || control.value === '') return null;
    const text = String(control.value);
    const valid =
      this.characters(text).join('') === text &&
      Array.from(text).length === this.count() &&
      (text !== this.cells().join('') || this.cells().every(Boolean));
    return valid ? null : { otp: { requiredLength: this.count() } };
  }
  private sync(): void {
    this.fields().forEach((field, i) => (field.nativeElement.value = this.cells()[i] ?? ''));
  }
  private focus(index: number): void {
    const field = this.fields()[Math.max(0, Math.min(this.count() - 1, index))]?.nativeElement;
    field?.focus();
    field?.select();
  }
  protected select(event: Event): void {
    (event.target as HTMLInputElement).select();
  }
  private commit(cells: string[], event: Event): void {
    if (this.locked()) {
      this.sync();
      return;
    }
    const previous = this.cells();
    const changed = cells.some((value, i) => value !== previous[i]);
    this.cells.set(cells);
    this.sync();
    if (!changed) return;
    this.source = cells.join('');
    const value = this.source || null;
    this.change(value);
    this.validatorChanged();
    const detail = { value, originalEvent: event };
    this.onChange.emit(detail);
    if (cells.every(Boolean)) this.onComplete.emit(detail);
  }
  private insert(text: string, index: number, event: Event): void {
    if (this.locked()) {
      this.sync();
      return;
    }
    const chars = this.characters(text);
    if (!chars.length) {
      this.sync();
      return;
    }
    // Autofill/full-code paste replaces the whole code, regardless of the focused cell.
    const start = chars.length >= this.count() ? 0 : index;
    const cells = [...this.cells()];
    const take = chars.slice(0, this.count() - start);
    take.forEach((char, offset) => (cells[start + offset] = char));
    this.commit(cells, event);
    this.focus(start + take.length);
  }
  private erase(index: number, backwards: boolean, event: Event): void {
    if (this.locked()) return;
    const cells = [...this.cells()];
    const target = backwards && !cells[index] ? Math.max(0, index - 1) : index;
    cells[target] = '';
    this.commit(cells, event);
    this.focus(backwards ? Math.max(0, index - 1) : index);
  }
  protected key(event: KeyboardEvent, index: number): void {
    if (event.isComposing || this.composing.has(index) || this.isDisabled()) return;
    const targets: Record<string, number> = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      Home: 0,
      End: this.count() - 1,
    };
    if (event.key in targets && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      this.focus(targets[event.key]);
    } else if (!this.readonly() && (event.key === 'Backspace' || event.key === 'Delete')) {
      event.preventDefault();
      this.erase(index, event.key === 'Backspace', event);
    }
  }
  protected beforeInput(event: InputEvent, index: number): void {
    if (this.locked()) {
      event.preventDefault();
      return;
    }
    if (event.isComposing || this.composing.has(index) || !event.cancelable) return;
    if (event.inputType.startsWith('insert') && event.data !== null) {
      event.preventDefault();
      this.insert(event.data, index, event);
    } else if (event.inputType.startsWith('delete')) {
      event.preventDefault();
      this.erase(index, event.inputType.includes('Backward'), event);
    }
  }
  protected inputChanged(event: Event, index: number): void {
    if (this.composing.has(index)) return;
    const value = (event.target as HTMLInputElement).value;
    if (value) this.insert(value, index, event);
    else {
      const cells = [...this.cells()];
      cells[index] = '';
      this.commit(cells, event);
    }
  }
  protected paste(event: ClipboardEvent, index: number): void {
    const value = event.clipboardData?.getData('text');
    if (value !== undefined) {
      event.preventDefault();
      this.insert(value, index, event);
    }
  }
  protected compositionStart(index: number): void {
    this.composing.add(index);
  }
  protected compositionEnd(event: Event, index: number): void {
    this.composing.delete(index);
    this.inputChanged(event, index);
  }
  protected leave(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) this.touched();
  }
}
