import { inject as injectFluid } from '@angular/core';
import { AvIdGenerator } from 'avero-ui/core';
import { AvFluidControl } from 'avero-ui/fluid';
import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface AvAutoCompleteEvent {
  originalEvent: Event;
  query: string;
}
export interface AvAutoCompleteSelectEvent {
  originalEvent: Event;
  value: unknown;
}

@Component({
  hostDirectives: [{ directive: AvFluidControl, inputs: ['fluid'] }],
  selector: 'av-auto-complete',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auto-complete.html',
  styleUrl: './auto-complete.scss',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AvAutoComplete), multi: true },
  ],
  host: {
    '(focusout)': 'leave($event)',
    '[class.disabled]': 'isDisabled()',
    '[class.invalid]': 'invalid()',
    '[class.fluid]': 'fluid()',
  },
})
export class AvAutoComplete implements ControlValueAccessor {
  readonly inputId = input(inject(AvIdGenerator).next('av-auto-complete'));
  readonly suggestions = input<readonly unknown[]>([]);
  readonly optionLabel = input<string | ((option: unknown) => string)>('');
  readonly dataKey = input('');
  readonly placeholder = input('');
  readonly ariaLabel = input('');
  readonly describedBy = input<string | null>(null);
  readonly dropdown = input(false, { transform: booleanAttribute });
  readonly dropdownMode = input<'blank' | 'current'>('blank');
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly forceSelection = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly fluid = injectFluid(AvFluidControl).expanded;
  readonly loading = input(false, { transform: booleanAttribute });
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly minLength = input(1);
  readonly delay = input(200);
  readonly emptyMessage = input('No results found');
  readonly completeMethod = output<AvAutoCompleteEvent>();
  readonly onSelect = output<AvAutoCompleteSelectEvent>();
  readonly onUnselect = output<AvAutoCompleteSelectEvent>();
  readonly onClear = output<Event>();
  protected readonly itemTemplate = contentChild<TemplateRef<unknown>>('item');
  protected readonly value = signal<unknown>(null);
  protected readonly text = signal('');
  protected readonly open = signal(false);
  protected readonly active = signal(-1);
  protected readonly selected = computed<readonly unknown[]>(() =>
    Array.isArray(this.value()) ? (this.value() as unknown[]) : [],
  );
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly options = computed(() =>
    this.suggestions().filter(
      (option) => !this.multiple() || !this.selected().some((value) => this.same(value, option)),
    ),
  );
  protected readonly activeId = computed(() =>
    this.open() && this.active() >= 0 && this.active() < this.options().length
      ? `${this.inputId()}-option-${this.active()}`
      : null,
  );
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private timer?: ReturnType<typeof setTimeout>;
  private change: (value: unknown) => void = () => {};
  private touched: () => void = () => {};

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    effect(() => {
      if (this.isDisabled() || this.readonly()) this.close();
    });
  }
  writeValue(value: unknown): void {
    this.close();
    this.value.set(value);
    this.text.set(this.multiple() ? '' : this.label(value));
  }
  registerOnChange(fn: (value: unknown) => void): void {
    this.change = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.touched = fn;
  }
  setDisabledState(value: boolean): void {
    this.formDisabled.set(value);
  }
  protected label(value: unknown): string {
    if (value == null) return '';
    const label = this.optionLabel();
    if (typeof label === 'function') return label(value);
    return String(
      label && typeof value === 'object'
        ? ((value as Record<string, unknown>)[label] ?? '')
        : value,
    );
  }
  private same(a: unknown, b: unknown): boolean {
    const key = this.dataKey();
    return key && a && b && typeof a === 'object' && typeof b === 'object'
      ? Object.is((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])
      : Object.is(a, b);
  }
  private commit(value: unknown): void {
    this.value.set(value);
    this.change(value);
  }
  protected edit(event: Event): void {
    if (this.isDisabled() || this.readonly()) return;
    const text = (event.target as HTMLInputElement).value;
    this.text.set(text);
    if (!this.multiple()) this.commit(this.forceSelection() ? null : text || null);
    if (!(event as InputEvent).isComposing) this.search(event, text);
  }
  private search(event: Event, query: string, immediate = false): void {
    this.close();
    if (!immediate && query.length < Math.max(0, this.minLength())) return;
    const run = () => {
      if (this.isDisabled() || this.readonly()) return;
      this.open.set(true);
      this.completeMethod.emit({ originalEvent: event, query });
    };
    if (immediate || this.delay() <= 0) run();
    else this.timer = setTimeout(run, Number.isFinite(this.delay()) ? this.delay() : 200);
  }
  protected toggle(event: Event): void {
    if (this.isDisabled() || this.readonly()) return;
    this.field().nativeElement.focus();
    if (this.open()) this.close();
    else this.search(event, this.dropdownMode() === 'blank' ? '' : this.text(), true);
  }
  protected choose(option: unknown, event: Event): void {
    if (this.isDisabled() || this.readonly()) return;
    this.commit(this.multiple() ? [...this.selected(), option] : option);
    this.text.set(this.multiple() ? '' : this.label(option));
    this.close();
    this.field().nativeElement.focus();
    this.onSelect.emit({ originalEvent: event, value: option });
  }
  protected remove(index: number, event: Event): void {
    if (this.isDisabled() || this.readonly()) return;
    const option = this.selected()[index];
    this.commit(this.selected().filter((_, i) => i !== index));
    this.field().nativeElement.focus();
    this.onUnselect.emit({ originalEvent: event, value: option });
  }
  protected clear(event: Event): void {
    if (this.isDisabled() || this.readonly()) return;
    this.commit(this.multiple() ? [] : null);
    this.text.set('');
    this.close();
    this.field().nativeElement.focus();
    this.onClear.emit(event);
  }
  protected key(event: KeyboardEvent): void {
    if (event.isComposing || this.isDisabled() || this.readonly()) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!this.open()) {
        this.search(event, this.text(), true);
        return;
      }
      const length = this.options().length;
      if (!length) return;
      this.active.set(
        (this.active() + (event.key === 'ArrowDown' ? 1 : this.active() < 0 ? 0 : -1) + length) %
          length,
      );
      this.host.nativeElement
        .querySelectorAll<HTMLElement>('[role="option"]')
        [this.active()]?.scrollIntoView?.({ block: 'nearest' });
    } else if (event.key === 'Enter' && this.activeId()) {
      event.preventDefault();
      this.choose(this.options()[this.active()], event);
    } else if (event.key === 'Escape') {
      if (this.open()) {
        event.preventDefault();
        event.stopPropagation();
      }
      this.close();
    } else if (event.key === 'Tab') this.close();
    else if (
      event.key === 'Backspace' &&
      this.multiple() &&
      !this.text() &&
      this.selected().length
    ) {
      event.preventDefault();
      this.remove(this.selected().length - 1, event);
    }
  }
  protected leave(event: FocusEvent): void {
    if (
      event.relatedTarget instanceof Node &&
      this.host.nativeElement.contains(event.relatedTarget)
    )
      return;
    this.close();
    if (this.forceSelection() && !this.multiple() && this.text() !== this.label(this.value())) {
      const match = this.suggestions().find(
        (option) => this.label(option).toLocaleLowerCase() === this.text().toLocaleLowerCase(),
      );
      this.commit(match ?? null);
      this.text.set(match == null ? '' : this.label(match));
    }
    if (this.multiple()) this.text.set('');
    this.touched();
  }
  private close(): void {
    clearTimeout(this.timer);
    this.open.set(false);
    this.active.set(-1);
  }
}
