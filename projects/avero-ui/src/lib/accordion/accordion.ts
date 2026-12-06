import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  contentChildren,
  Directive,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

export type AvAccordionKey = string | number;
export type AvAccordionValue = AvAccordionKey | readonly AvAccordionKey[] | null;
export interface AvAccordionEvent {
  value: AvAccordionKey;
  originalEvent: Event;
}

@Component({
  selector: 'av-accordion',
  standalone: true,
  template: '<ng-content />',
  styleUrl: './accordion.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvAccordion {
  readonly inputId = input.required<string>();
  readonly value = model<AvAccordionValue>(null);
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly headingLevel = input(3);
  readonly onOpen = output<AvAccordionEvent>();
  readonly onClose = output<AvAccordionEvent>();
  private readonly children = contentChildren<AvAccordionPanel>(
    forwardRef(() => AvAccordionPanel),
    { descendants: true },
  );
  readonly panels = computed(() => this.children().filter((panel) => panel.accordion === this));
  readonly activeValues = computed<readonly AvAccordionKey[]>(() => {
    const value = this.value();
    const keys = value === null ? [] : Array.isArray(value) ? value : [value as AvAccordionKey];
    return this.multiple() ? [...new Set(keys)] : keys.slice(0, 1);
  });
  readonly level = computed(() => Math.max(1, Math.min(6, Math.trunc(this.headingLevel()) || 3)));

  toggle(panel: AvAccordionPanel, event: Event): void {
    if (panel.blocked()) return;
    const key = panel.value();
    const previous = this.activeValues();
    const open = previous.includes(key);
    const next = open
      ? previous.filter((item) => item !== key)
      : this.multiple()
        ? [...previous, key]
        : [key];
    this.value.set(this.multiple() ? next : (next[0] ?? null));
    for (const item of previous) {
      if (!next.includes(item)) this.onClose.emit({ value: item, originalEvent: event });
    }
    if (!open) this.onOpen.emit({ value: key, originalEvent: event });
  }
  navigate(panel: AvAccordionPanel, event: KeyboardEvent): void {
    if (panel.blocked() || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const enabled = this.panels().filter((item) => !item.blocked());
    const index = enabled.indexOf(panel);
    if (index < 0) return;
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? enabled.length - 1
          : (index + (event.key === 'ArrowDown' ? 1 : -1) + enabled.length) % enabled.length;
    event.preventDefault();
    enabled[next].header()?.focus();
  }
}

@Component({
  selector: 'av-accordion-panel',
  standalone: true,
  template: '<ng-content />',
  styles:
    ':host { display: block; border-top: 1px solid var(--av-accordion-border, var(--av-border, #dfe7e4)); } :host(:first-of-type) { border-top: 0; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvAccordionPanel {
  readonly accordion = inject(AvAccordion);
  readonly value = input.required<AvAccordionKey>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly expanded = computed(() => this.accordion.activeValues().includes(this.value()));
  readonly blocked = computed(() => this.disabled() || this.accordion.disabled());
  readonly header = contentChild<AvAccordionHeader>(forwardRef(() => AvAccordionHeader));
  readonly id = computed(
    () =>
      `${this.accordion.inputId()}-${typeof this.value() === 'number' ? 'n' : 's'}-${encodeURIComponent(String(this.value()))}`,
  );
}

@Component({
  selector: 'av-accordion-header',
  standalone: true,
  template: `<div role="heading" [attr.aria-level]="panel.accordion.level()">
    <button
      #button
      type="button"
      [id]="panel.id() + '-header'"
      [disabled]="panel.blocked()"
      [attr.aria-expanded]="panel.expanded()"
      [attr.aria-controls]="panel.id() + '-content'"
      (click)="panel.accordion.toggle(panel, $event)"
      (keydown)="keydown($event)"
    >
      <span class="label"><ng-content /></span>
      <svg viewBox="0 0 16 16" aria-hidden="true" [class.open]="panel.expanded()">
        <path d="m5 3 5 5-5 5" />
      </svg>
    </button>
  </div>`,
  styleUrl: './accordion-header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvAccordionHeader {
  readonly panel = inject(AvAccordionPanel);
  private readonly button = viewChild<ElementRef<HTMLButtonElement>>('button');
  focus(): void {
    this.button()?.nativeElement.focus();
  }
  protected keydown(event: KeyboardEvent): void {
    if (event.target === this.button()?.nativeElement)
      this.panel.accordion.navigate(this.panel, event);
  }
}

@Directive({ selector: 'ng-template[avAccordionLazy]', standalone: true })
export class AvAccordionLazy {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

@Component({
  selector: 'av-accordion-content',
  standalone: true,
  imports: [NgTemplateOutlet],
  template: `@if (lazy(); as content) {
      @if (panel.expanded() || visited()) {
        <ng-container [ngTemplateOutlet]="content.template" />
      }
    } @else {
      <ng-content />
    }`,
  styles: `
    :host {
      display: block;
      padding: 0 20px 20px;
      line-height: 1.7;
      font-size: 14px;
      color: var(--av-accordion-content-color, var(--av-text-muted, #64748b));
    }
    :host([hidden]) {
      display: none;
    }
  `,
  host: {
    role: 'region',
    '[id]': "panel.id() + '-content'",
    '[attr.aria-labelledby]': "panel.id() + '-header'",
    '[hidden]': '!panel.expanded()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvAccordionContent {
  readonly panel = inject(AvAccordionPanel);
  protected readonly lazy = contentChild(AvAccordionLazy);
  protected readonly visited = signal(false);
  constructor() {
    effect(() => {
      if (this.panel.expanded()) this.visited.set(true);
    });
  }
}
