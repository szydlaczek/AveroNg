import { NgTemplateOutlet } from '@angular/common';
import {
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
  OnInit,
} from '@angular/core';

export type AvTabValue = string | number;

@Component({
  selector: 'av-tabs',
  template: '<ng-content />',
  styles:
    ':host { display: block; min-width: 0; color: var(--av-tabs-color, var(--av-text, #334155)); }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvTabs {
  readonly inputId = input.required<string>();
  readonly value = model<AvTabValue | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly scrollable = input(false, { transform: booleanAttribute });
  readonly lazy = input(false, { transform: booleanAttribute });
  readonly selectOnFocus = input(false, { transform: booleanAttribute });
  private readonly children = contentChildren<AvTab>(
    forwardRef(() => AvTab),
    { descendants: true },
  );
  readonly tabs = computed(() => this.children().filter((tab) => tab.tabs === this));
  readonly focused = signal<AvTab | null>(null);
  readonly tabStop = computed(() => {
    const enabled = this.tabs().filter((tab) => !tab.blocked());
    const focused = this.focused();
    return (
      (focused && enabled.includes(focused) ? focused : null) ??
      enabled.find((tab) => tab.active()) ??
      enabled[0]
    );
  });

  constructor() {
    effect(() => {
      this.value();
      this.focused.set(null);
    });
  }

  id(value: AvTabValue): string {
    return `${this.inputId()}-${typeof value === 'number' ? 'n' : 's'}-${encodeURIComponent(String(value))}`;
  }

  activate(value: AvTabValue): void {
    const tab = this.tabs().find((item) => item.value() === value);
    if (tab && !tab.blocked()) this.value.set(value);
  }

  navigate(tab: AvTab, event: KeyboardEvent): void {
    if (tab.blocked() || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const enabled = this.tabs().filter((item) => !item.blocked());
    const index = enabled.indexOf(tab);
    if (index < 0) return;
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? enabled.length - 1
          : (index + (event.key === 'ArrowRight' ? 1 : -1) + enabled.length) % enabled.length;
    event.preventDefault();
    enabled[next].focus();
  }
}

@Component({
  selector: 'av-tab-list',
  template: `@if (tabs.scrollable()) {
      <button
        type="button"
        class="scroll"
        [disabled]="tabs.disabled()"
        [attr.aria-label]="previousLabel()"
        (click)="scroll(-1)"
      >
        ‹
      </button>
    }
    <div
      #list
      class="list"
      role="tablist"
      aria-orientation="horizontal"
      [attr.aria-label]="ariaLabel()"
    >
      <ng-content />
    </div>
    @if (tabs.scrollable()) {
      <button
        type="button"
        class="scroll"
        [disabled]="tabs.disabled()"
        [attr.aria-label]="nextLabel()"
        (click)="scroll(1)"
      >
        ›
      </button>
    }`,
  styleUrl: './tab-list.scss',
  host: { '[class.scrollable]': 'tabs.scrollable()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvTabList {
  readonly tabs = inject(AvTabs);
  readonly ariaLabel = input('Tabs');
  readonly previousLabel = input('Scroll tabs left');
  readonly nextLabel = input('Scroll tabs right');
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  scroll(direction: number): void {
    const list = this.list()?.nativeElement;
    if (list && !this.tabs.disabled())
      list.scrollBy({ left: direction * list.clientWidth * 0.75, behavior: 'auto' });
  }
}

@Component({
  selector: 'av-tab',
  template: `<button
    #button
    type="button"
    role="tab"
    [id]="tabs.id(value()) + '-tab'"
    [disabled]="blocked()"
    [attr.aria-selected]="active()"
    [attr.aria-controls]="tabs.id(value()) + '-panel'"
    [tabIndex]="tabs.tabStop() === this ? 0 : -1"
    (focus)="onFocus()"
    (click)="tabs.activate(value())"
    (keydown)="tabs.navigate(this, $event)"
  >
    <ng-content />
  </button>`,
  styleUrl: './tab.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvTab implements OnInit {
  readonly tabs = inject(AvTabs);
  readonly value = input.required<AvTabValue>();
  readonly disabled = input(false, { transform: booleanAttribute });
  // A dynamic content query can see later siblings before Angular binds their inputs.
  private readonly initialized = signal(false);
  readonly blocked = computed(() => !this.initialized() || this.disabled() || this.tabs.disabled());
  readonly active = computed(() => this.tabs.value() === this.value());
  private readonly button = viewChild<ElementRef<HTMLButtonElement>>('button');
  ngOnInit(): void {
    this.initialized.set(true);
  }
  focus(): void {
    this.button()?.nativeElement.focus();
  }
  protected onFocus(): void {
    if (this.blocked()) return;
    this.tabs.focused.set(this);
    if (this.tabs.selectOnFocus()) this.tabs.activate(this.value());
    if (this.tabs.scrollable())
      this.button()?.nativeElement.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }
}

@Component({
  selector: 'av-tab-panels',
  template: '<ng-content />',
  styles:
    ':host { display: block; padding: var(--av-tabs-panel-padding, 24px); background: var(--av-tabs-background, var(--av-surface, white)); }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvTabPanels {}

@Component({
  selector: 'av-tab-panel',
  imports: [NgTemplateOutlet],
  template: `@if (content(); as template) {
      @if (!deferred() || active() || visited()) {
        <ng-container [ngTemplateOutlet]="template" />
      }
    } @else {
      <ng-content />
    }`,
  styles: `
    :host {
      display: block;
      line-height: 1.7;
    }
    :host([hidden]) {
      display: none;
    }
    :host(:focus-visible) {
      outline: 2px solid var(--av-tabs-accent, var(--av-primary, #16866b));
      outline-offset: 4px;
    }
  `,
  host: {
    role: 'tabpanel',
    tabindex: '0',
    '[id]': "tabs.id(value()) + '-panel'",
    '[attr.aria-labelledby]': "tabs.id(value()) + '-tab'",
    '[hidden]': '!active()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvTabPanel {
  readonly tabs = inject(AvTabs);
  readonly value = input.required<AvTabValue>();
  readonly lazy = input(false, { transform: booleanAttribute });
  readonly active = computed(() => this.tabs.value() === this.value());
  protected readonly deferred = computed(() => this.lazy() || this.tabs.lazy());
  protected readonly content = contentChild<TemplateRef<unknown>>('content');
  protected readonly visited = signal(false);
  constructor() {
    effect(() => {
      if (this.active()) this.visited.set(true);
    });
  }
}
