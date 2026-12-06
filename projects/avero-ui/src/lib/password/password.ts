import { AvFluidControl } from 'avero-ui/fluid';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  forwardRef,
  input,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { AvInput, AvInputSize } from 'avero-ui/input';

export type AvPasswordStrength = 'empty' | 'weak' | 'medium' | 'strong';

/** A local complexity hint, not a password policy or breach check. */
export function assessPasswordStrength(value: string): AvPasswordStrength {
  if (!value.length) return 'empty';
  const variety = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9\s]/].filter((rule) =>
    rule.test(value),
  ).length;
  if (/^(.)\1+$/u.test(value) || value.length < 8) return 'weak';
  if (value.length >= 16 || (value.length >= 12 && variety >= 3)) return 'strong';
  return 'medium';
}

@Component({
  hostDirectives: [{ directive: AvFluidControl, inputs: ['fluid'] }],
  selector: 'av-password',
  standalone: true,
  imports: [AvInput],
  templateUrl: './password.html',
  styleUrl: './password.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AvPassword), multi: true },
  ],
})
export class AvPassword implements ControlValueAccessor {
  readonly inputId = input.required<string>();
  readonly label = input('Password');
  readonly avSize = input<AvInputSize>('md');
  readonly placeholder = input('Enter your password');
  readonly autocomplete = input('new-password');
  readonly name = input<string | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly describedBy = input<string | null>(null);
  readonly toggleMask = input(true, { transform: booleanAttribute });
  readonly feedback = input(true, { transform: booleanAttribute });
  readonly floatingLabel = input(false, { transform: booleanAttribute });
  readonly promptLabel = input('Choose a password');
  readonly weakLabel = input('Weak');
  readonly mediumLabel = input('Medium');
  readonly strongLabel = input('Strong');
  readonly showLabel = input('Show password');
  readonly hideLabel = input('Hide password');
  protected readonly value = signal('');
  protected readonly revealed = signal(false);
  protected readonly focused = signal(false);
  protected readonly dismissed = signal(false);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly isRevealed = computed(
    () => this.toggleMask() && this.revealed() && !this.isDisabled(),
  );
  protected readonly strength = computed(() => assessPasswordStrength(this.value()));
  protected readonly strengthLabel = computed(
    () =>
      ({
        empty: this.promptLabel(),
        weak: this.weakLabel(),
        medium: this.mediumLabel(),
        strong: this.strongLabel(),
      })[this.strength()],
  );
  protected readonly showFeedback = computed(
    () => this.feedback() && this.focused() && !this.dismissed() && !this.isDisabled(),
  );
  protected readonly description = computed(
    () =>
      [this.describedBy(), this.showFeedback() ? this.inputId() + '-strength' : null]
        .filter(Boolean)
        .join(' ') || null,
  );
  private onChange: (value: string) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    effect(() => {
      if (this.isDisabled() || !this.toggleMask()) this.revealed.set(false);
    });
  }

  writeValue(value: string | null): void {
    this.value.set(value ?? '');
    this.revealed.set(false);
  }
  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }

  protected update(event: Event): void {
    this.value.set((event.target as HTMLInputElement).value);
    this.onChange(this.value());
    this.dismissed.set(false);
  }
  protected focus(): void {
    this.focused.set(true);
    this.dismissed.set(false);
  }
  protected leave(event: FocusEvent): void {
    if ((event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) return;
    this.focused.set(false);
    this.revealed.set(false);
    this.onTouched();
  }
  protected escape(): void {
    this.dismissed.set(true);
    this.revealed.set(false);
  }
}
