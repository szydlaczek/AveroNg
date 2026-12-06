import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  Injector,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  contentChildren,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';

export type AvStepValue = string | number;
export interface AvStepPanelContext {
  activateCallback: (value: AvStepValue) => void;
  value: AvStepValue | null;
  active: boolean;
}

@Component({
  selector: 'av-stepper',
  template: '<ng-content />',
  styles: ':host { display: block; color: var(--av-stepper-color, var(--av-text, #334155)); }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvStepper {
  readonly inputId = input.required<string>();
  readonly value = model<AvStepValue | null>(null);
  readonly linear = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  private readonly children = contentChildren<AvStep>(
    forwardRef(() => AvStep),
    { descendants: true },
  );
  readonly steps = computed(() => this.children().filter((step) => step.stepper === this));

  id(value: AvStepValue | null): string {
    return `${this.inputId()}-${typeof value === 'number' ? 'n' : 's'}-${encodeURIComponent(String(value))}`;
  }

  /** Explicit navigation for validated Next/Back actions; linear only locks headers. */
  activate(value: AvStepValue): void {
    const target = this.steps().find((step) => step.key() === value);
    if (!this.disabled() && target && !target.unavailable()) this.value.set(value);
  }

  navigate(step: AvStep, event: KeyboardEvent): void {
    const previous = step.item ? 'ArrowUp' : 'ArrowLeft';
    const next = step.item ? 'ArrowDown' : 'ArrowRight';
    if (step.blocked() || ![previous, next, 'Home', 'End'].includes(event.key)) return;
    const enabled = this.steps().filter((item) => !item.blocked());
    const index = enabled.indexOf(step);
    if (index < 0) return;
    const target =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? enabled.length - 1
          : (index + (event.key === next ? 1 : -1) + enabled.length) % enabled.length;
    event.preventDefault();
    enabled[target].focus();
  }
}

@Component({
  selector: 'av-step-list',
  template: '<ng-content />',
  styles: ':host { display: flex; gap: 12px; overflow-x: auto; padding: 4px; }',
  host: { role: 'tablist', '[attr.aria-label]': 'ariaLabel()', 'aria-orientation': 'horizontal' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvStepList {
  readonly ariaLabel = input('Steps');
}

@Component({
  selector: 'av-step-panels',
  template: '<ng-content />',
  styles: ':host { display: block; padding: 24px 4px 4px; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvStepPanels {}

@Component({
  selector: 'av-step-item',
  template: '<ng-content />',
  styles: ':host { display: block; padding-bottom: 16px; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvStepItem {
  readonly stepper = inject(AvStepper);
  readonly value = input.required<AvStepValue>();
  readonly disabled = input(false, { transform: booleanAttribute });
}

@Component({
  selector: 'av-step',
  template: `<button
      #button
      type="button"
      [id]="id() + '-header'"
      [attr.role]="item ? null : 'tab'"
      [disabled]="blocked()"
      [attr.aria-selected]="item ? null : active()"
      [attr.aria-expanded]="item ? active() : null"
      [attr.aria-current]="active() ? 'step' : null"
      [attr.aria-controls]="id() + '-panel'"
      [attr.tabindex]="tabIndex()"
      (click)="select()"
      (keydown)="stepper.navigate(this, $event)"
    >
      <span class="number" aria-hidden="true">{{ index() + 1 }}</span>
      <span class="label"><ng-content /></span></button
    ><span class="connector" aria-hidden="true"></span>`,
  styleUrl: './step.scss',
  host: { '[class.active]': 'active()', '[class.vertical]': '!!item' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvStep {
  readonly stepper = inject(AvStepper);
  private readonly parentItem = inject(AvStepItem, { optional: true });
  readonly item = this.parentItem?.stepper === this.stepper ? this.parentItem : null;
  readonly value = input<AvStepValue | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly key = computed(() => this.value() ?? this.item?.value() ?? null);
  readonly active = computed(() => this.key() !== null && this.stepper.value() === this.key());
  readonly unavailable = computed(
    () =>
      this.disabled() || !!this.item?.disabled() || this.stepper.disabled() || this.key() === null,
  );
  readonly blocked = computed(
    () => this.unavailable() || (this.stepper.linear() && !this.active()),
  );
  readonly index = computed(() => this.stepper.steps().indexOf(this));
  readonly id = computed(() => this.stepper.id(this.key()));
  readonly tabIndex = computed(() => {
    if (this.blocked()) return -1;
    if (this.item || this.active()) return 0;
    const steps = this.stepper.steps();
    return !steps.some((step) => step.active() && !step.blocked()) &&
      steps.find((step) => !step.blocked()) === this
      ? 0
      : -1;
  });
  private readonly button = viewChild<ElementRef<HTMLButtonElement>>('button');
  focus(): void {
    this.button()?.nativeElement.focus();
  }
  select(): void {
    const key = this.key();
    if (!this.blocked() && key !== null) this.stepper.activate(key);
  }
}

@Component({
  selector: 'av-step-panel',
  imports: [NgTemplateOutlet],
  template: `@if (content(); as template) {
      @if (active() || visited()) {
        <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletContext]="context()" />
      }
    } @else {
      <ng-content />
    }`,
  styles: `
    :host {
      display: block;
      outline: none;
    }
    :host([hidden]) {
      display: none;
    }
    :host(.vertical) {
      margin: 8px 0 0 19px;
      padding: 12px 0 8px 28px;
      border-left: 2px solid var(--av-stepper-border, var(--av-border, #dfe7e4));
    }
    :host(:focus-visible) {
      outline: 2px solid var(--av-stepper-accent, var(--av-primary, #16866b));
      outline-offset: 4px;
    }
  `,
  host: {
    '[attr.role]': "item ? 'region' : 'tabpanel'",
    '[id]': "stepper.id(key()) + '-panel'",
    '[attr.aria-labelledby]': "stepper.id(key()) + '-header'",
    '[hidden]': '!active()',
    '[class.vertical]': '!!item',
    tabindex: '0',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvStepPanel {
  readonly stepper = inject(AvStepper);
  private readonly parentItem = inject(AvStepItem, { optional: true });
  readonly item = this.parentItem?.stepper === this.stepper ? this.parentItem : null;
  readonly value = input<AvStepValue | null>(null);
  readonly key = computed(() => this.value() ?? this.item?.value() ?? null);
  readonly active = computed(() => this.key() !== null && this.stepper.value() === this.key());
  protected readonly content = contentChild<TemplateRef<AvStepPanelContext>>('content');
  protected readonly visited = signal(false);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  readonly activateCallback = (value: AvStepValue): void => {
    if (!this.active()) return;
    const hadFocus = this.element.nativeElement.contains(
      this.element.nativeElement.ownerDocument.activeElement,
    );
    this.stepper.activate(value);
    if (hadFocus && this.stepper.value() !== this.key()) {
      afterNextRender(
        () => {
          this.stepper
            .steps()
            .find((step) => step.key() === this.stepper.value())
            ?.focus();
        },
        { injector: this.injector },
      );
    }
  };
  protected readonly context = computed<AvStepPanelContext>(() => ({
    activateCallback: this.activateCallback,
    value: this.key(),
    active: this.active(),
  }));
  constructor() {
    effect(() => {
      if (this.active()) this.visited.set(true);
    });
  }
}
