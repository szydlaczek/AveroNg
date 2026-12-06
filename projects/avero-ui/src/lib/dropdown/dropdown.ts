import { AvFluidControl } from 'avero-ui/fluid';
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
  viewChildren,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface AvDropdownOption<T = unknown> {
  label: string;
  value: T;
  disabled?: boolean;
}

@Component({
  hostDirectives: [{ directive: AvFluidControl, inputs: ['fluid'] }],
  selector: 'av-dropdown',
  standalone: true,
  templateUrl: './dropdown.html',
  styleUrl: './dropdown.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AvDropdown), multi: true },
  ],
  host: { '(document:pointerdown)': 'outside($event)', '(focusout)': 'leave($event)' },
})
export class AvDropdown implements ControlValueAccessor {
  /** Emits on user selection (including reselection); clearing emits null. */
  readonly onSelectedElement = output<AvDropdownOption | null>();
  readonly inputId = input.required<string>();
  readonly label = input.required<string>();
  readonly options = input<readonly AvDropdownOption[]>([]);
  readonly placeholder = input('Select an option');
  readonly filter = input(false, { transform: booleanAttribute });
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly describedBy = input<string | null>(null);
  readonly avSize = input<'sm' | 'md' | 'lg'>('md');
  readonly filterPlaceholder = input('Search options');
  readonly emptyMessage = input('No options found');
  readonly clearLabel = input('Clear selection');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly search = viewChild<ElementRef<HTMLInputElement>>('search');
  private readonly optionElements = viewChildren<ElementRef<HTMLElement>>('optionElement');
  private readonly value = signal<unknown>(null);
  private readonly formDisabled = signal(false);
  private readonly opened = signal(false);
  private readonly focusSearch = signal(false);
  protected readonly query = signal('');
  protected readonly active = signal(-1);
  protected readonly above = signal(false);
  protected readonly panelHeight = signal(280);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly open = computed(() => this.opened() && !this.isDisabled());
  protected readonly selected = computed(() =>
    this.options().find((option) => this.value() != null && Object.is(option.value, this.value())),
  );
  protected readonly hasValue = computed(() => this.value() != null);
  protected readonly visible = computed(() =>
    this.options().filter((option) =>
      option.label.toLocaleLowerCase().includes(this.query().trim().toLocaleLowerCase()),
    ),
  );
  protected readonly activeId = computed(() =>
    this.open() && this.visible()[this.active()]
      ? this.inputId() + '-option-' + this.active()
      : null,
  );
  private onChange: (value: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    effect(() => {
      if (this.isDisabled()) this.opened.set(false);
    });
    effect(() => {
      const options = this.visible();
      if (!options[this.active()] || options[this.active()]?.disabled)
        this.active.set(options.findIndex((option) => !option.disabled));
    });
    afterRenderEffect(() => {
      if (this.open() && this.focusSearch() && this.search()) {
        this.search()!.nativeElement.focus();
        this.focusSearch.set(false);
      }
      if (this.open())
        this.optionElements()[this.active()]?.nativeElement.scrollIntoView?.({ block: 'nearest' });
    });
  }

  writeValue(value: unknown): void {
    this.value.set(value ?? null);
  }
  registerOnChange(fn: (value: unknown) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(value: boolean): void {
    this.formDisabled.set(value);
  }

  protected toggle(): void {
    this.open() ? this.close() : this.show();
  }
  private show(): void {
    if (this.isDisabled()) return;
    this.query.set('');
    const selected = this.options().findIndex(
      (option) => !option.disabled && Object.is(option.value, this.value()),
    );
    this.active.set(
      selected >= 0 ? selected : this.options().findIndex((option) => !option.disabled),
    );
    const rect = this.trigger()?.nativeElement.getBoundingClientRect();
    const height = this.document.defaultView?.innerHeight ?? 800;
    const below = rect ? height - rect.bottom - 12 : 280;
    const above = rect ? rect.top - 12 : 0;
    this.above.set(below < 280 && above > below);
    this.panelHeight.set(Math.max(80, Math.min(280, this.above() ? above : below)));
    this.opened.set(true);
    this.focusSearch.set(this.filter());
  }
  private close(restore = false): void {
    this.opened.set(false);
    this.focusSearch.set(false);
    if (restore) this.trigger()?.nativeElement.focus();
  }
  protected choose(option: AvDropdownOption): void {
    if (option.disabled || this.isDisabled()) return;
    if (!Object.is(this.value(), option.value)) {
      this.value.set(option.value);
      this.onChange(option.value);
    }
    this.close(true);
    this.onSelectedElement.emit(option);
  }
  protected clear(): void {
    if (this.isDisabled()) return;
    this.value.set(null);
    this.onChange(null);
    this.close(true);
    this.onSelectedElement.emit(null);
  }
  protected searchChanged(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.active.set(this.visible().findIndex((option) => !option.disabled));
  }
  protected selectedOption(option: AvDropdownOption): boolean {
    return this.hasValue() && Object.is(option.value, this.value());
  }
  protected key(event: KeyboardEvent, searching = false): void {
    if (this.isDisabled()) return;
    if (event.key === 'Escape') {
      if (this.open()) {
        event.preventDefault();
        event.stopPropagation();
        this.close(true);
      }
      return;
    }
    if (event.key === 'Tab') {
      if (!searching) this.close();
      return;
    }
    if (event.key === 'Enter' || (!searching && event.key === ' ')) {
      event.preventDefault();
      if (!this.open()) this.show();
      else {
        const option = this.visible()[this.active()];
        if (option) this.choose(option);
      }
      return;
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      if (searching && ['Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      if (!this.open()) {
        this.show();
        return;
      }
      const indices = this.visible()
        .map((option, i) => (option.disabled ? -1 : i))
        .filter((i) => i >= 0);
      if (!indices.length) return;
      const position = indices.indexOf(this.active());
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? indices.length - 1
            : Math.max(
                0,
                Math.min(indices.length - 1, position + (event.key === 'ArrowDown' ? 1 : -1)),
              );
      this.active.set(indices[next]);
      return;
    }
    if (!searching && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      if (!this.open()) this.show();
      const index = this.visible().findIndex(
        (option) =>
          !option.disabled &&
          option.label.toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()),
      );
      if (index >= 0) this.active.set(index);
    }
  }
  protected outside(event: Event): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.close();
      this.onTouched();
    }
  }
  protected leave(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.close();
      this.onTouched();
    }
  }
}
