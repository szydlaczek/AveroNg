import { inject as injectFluid } from '@angular/core';
import { AvFluidControl } from '../fluid/fluid';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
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
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface AvCascadeSelectChangeEvent {
  originalEvent: Event;
  value: unknown;
}
interface CascadeNode {
  option: unknown;
  key: string;
  label: string;
  value: unknown;
  disabled: boolean;
  group: boolean;
  children: CascadeNode[];
  parent: string | null;
  depth: number;
  index: number;
  count: number;
}

@Component({
  hostDirectives: [{ directive: AvFluidControl, inputs: ['fluid'] }],
  selector: 'av-cascade-select',
  imports: [NgTemplateOutlet],
  templateUrl: './cascade-select.html',
  styleUrl: './cascade-select.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AvCascadeSelect), multi: true },
  ],
  host: {
    '(document:pointerdown)': 'outside($event)',
    '(focusout)': 'leave($event)',
    '[class.fluid]': 'fluid()',
  },
})
export class AvCascadeSelect implements ControlValueAccessor {
  readonly inputId = input.required<string>();
  readonly label = input.required<string>();
  readonly options = input<readonly unknown[]>([]);
  readonly optionLabel = input('label');
  readonly optionValue = input<string | null>(null);
  readonly optionGroupLabel = input('label');
  readonly optionGroupChildren = input<readonly string[]>(['children']);
  readonly optionDisabled = input('disabled');
  readonly dataKey = input<string | null>(null);
  readonly placeholder = input('Select an option');
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly fluid = injectFluid(AvFluidControl).expanded;
  readonly avSize = input<'sm' | 'md' | 'lg'>('md');
  readonly variant = input<'outlined' | 'filled'>('outlined');
  readonly describedBy = input<string | null>(null);
  readonly emptyMessage = input('No options found');
  readonly clearLabel = input('Clear selection');
  readonly onChange = output<AvCascadeSelectChangeEvent>();
  readonly onSelectedElement = output<unknown>();
  readonly onClear = output<Event>();
  protected readonly optionTemplate = contentChild<TemplateRef<unknown>>('option');
  protected readonly valueTemplate = contentChild<TemplateRef<unknown>>('value');
  protected readonly headerTemplate = contentChild<TemplateRef<unknown>>('header');
  protected readonly footerTemplate = contentChild<TemplateRef<unknown>>('footer');
  protected readonly dropdownTemplate = contentChild<TemplateRef<unknown>>('dropdownicon');
  protected readonly loadingTemplate = contentChild<TemplateRef<unknown>>('loadingicon');
  protected readonly groupTemplate = contentChild<TemplateRef<unknown>>('optiongroupicon');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly value = signal<unknown>(null);
  private readonly formDisabled = signal(false);
  protected readonly opened = signal(false);
  protected readonly active = signal<string | null>(null);
  private readonly expanded = signal<string[]>([]);
  protected readonly above = signal(false);
  protected readonly panelHeight = signal(280);
  protected readonly panelWidth = signal(600);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly blocked = computed(() => this.isDisabled() || this.loading());
  protected readonly hasValue = computed(() => this.value() != null);
  protected readonly nodes = computed(() => this.normalize(this.options(), 0, null));
  private readonly all = computed(() => {
    const flatten = (nodes: CascadeNode[]): CascadeNode[] =>
      nodes.flatMap((node) => [node, ...flatten(node.children)]);
    return flatten(this.nodes());
  });
  protected readonly selected = computed(() =>
    this.hasValue()
      ? this.all().find((node) => !node.group && this.equal(node.value, this.value()))
      : undefined,
  );
  protected readonly visible = computed(() =>
    this.all().filter((node) => node.parent === null || this.expanded().includes(node.parent)),
  );
  protected readonly columns = computed(() =>
    Math.max(1, ...this.visible().map((node) => node.depth + 1)),
  );
  protected readonly activeId = computed(() =>
    this.opened() && this.visible().some((node) => node.key === this.active())
      ? this.inputId() + '-option-' + this.active()
      : null,
  );
  private change: (value: unknown) => void = () => {};
  private touch: () => void = () => {};

  constructor() {
    effect(() => {
      if (this.blocked()) this.close();
    });
    effect(() => {
      const all = this.all();
      const path: string[] = [];
      for (const key of this.expanded()) {
        const node = all.find((item) => item.key === key);
        if (!node || node.disabled || !node.group || (node.parent && !path.includes(node.parent)))
          break;
        path.push(key);
      }
      if (path.length !== this.expanded().length) this.expanded.set(path);
      if (!this.visible().some((node) => node.key === this.active() && !node.disabled))
        this.active.set(this.visible().find((node) => !node.disabled)?.key ?? null);
    });
    afterRenderEffect(() => {
      const id = this.activeId();
      if (id)
        this.document.getElementById(id)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    });
  }
  private field(option: unknown, name: string): unknown {
    return name
      .split('.')
      .reduce<unknown>(
        (value, key) =>
          value != null && typeof value === 'object'
            ? (value as Record<string, unknown>)[key]
            : undefined,
        option,
      );
  }
  private normalize(
    options: readonly unknown[],
    depth: number,
    parent: string | null,
    inheritedDisabled = false,
  ): CascadeNode[] {
    return options.map((option, index) => {
      const key = parent === null ? String(index) : parent + '-' + index;
      const childField = this.optionGroupChildren()[depth];
      const children = childField ? this.field(option, childField) : undefined;
      const group = Array.isArray(children);
      const disabled = inheritedDisabled || !!this.field(option, this.optionDisabled());
      return {
        option,
        key,
        group,
        disabled,
        parent,
        depth,
        index,
        count: options.length,
        label: String(
          this.field(option, group ? this.optionGroupLabel() : this.optionLabel()) ??
            (typeof option === 'object' ? '' : option),
        ),
        value: this.optionValue() ? this.field(option, this.optionValue()!) : option,
        children: group ? this.normalize(children, depth + 1, key, disabled) : [],
      };
    });
  }
  private equal(a: unknown, b: unknown): boolean {
    if (Object.is(a, b)) return true;
    const key = this.dataKey();
    return (
      !!key &&
      !this.optionValue() &&
      this.field(a, key) !== undefined &&
      Object.is(this.field(a, key), this.field(b, key))
    );
  }
  writeValue(value: unknown): void {
    this.value.set(value ?? null);
  }
  registerOnChange(fn: (value: unknown) => void): void {
    this.change = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.touch = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
  protected isExpanded(node: CascadeNode): boolean {
    return this.expanded().includes(node.key);
  }
  protected isSelected(node: CascadeNode): boolean {
    return !node.group && this.hasValue() && this.equal(node.value, this.value());
  }
  protected toggle(): void {
    if (this.opened()) this.close();
    else this.show();
  }
  private show(): void {
    if (this.blocked()) return;
    const selected = this.selected();
    const path: string[] = [];
    let parent = selected?.parent;
    while (parent) {
      path.unshift(parent);
      parent = this.all().find((node) => node.key === parent)?.parent;
    }
    this.expanded.set(path);
    this.active.set(
      selected && !selected.disabled
        ? selected.key
        : (this.nodes().find((node) => !node.disabled)?.key ?? null),
    );
    const rect = this.trigger()?.nativeElement.getBoundingClientRect();
    const viewport = this.document.defaultView;
    const below = (viewport?.innerHeight ?? 800) - (rect?.bottom ?? 0) - 12;
    const above = (rect?.top ?? 0) - 12;
    this.above.set(below < 280 && above > below);
    this.panelHeight.set(Math.max(80, Math.min(320, this.above() ? above : below)));
    const rtl = viewport?.getComputedStyle(this.host.nativeElement).direction === 'rtl';
    this.panelWidth.set(
      Math.max(
        160,
        rtl ? (rect?.right ?? 600) - 12 : (viewport?.innerWidth ?? 800) - (rect?.left ?? 0) - 12,
      ),
    );
    this.opened.set(true);
  }
  private close(restore = false): void {
    this.opened.set(false);
    if (restore) this.trigger()?.nativeElement.focus();
  }
  protected choose(node: CascadeNode, event: Event): void {
    if (this.blocked() || node.disabled) return;
    this.active.set(node.key);
    if (node.group) {
      this.expand(node);
      return;
    }
    if (!this.equal(this.value(), node.value)) {
      this.value.set(node.value);
      this.change(node.value);
    }
    this.onChange.emit({ originalEvent: event, value: node.value });
    this.onSelectedElement.emit(node.option);
    this.close(true);
  }
  private expand(node: CascadeNode): void {
    this.expanded.update((path) => [...path.slice(0, node.depth), node.key]);
    this.active.set(node.children.find((child) => !child.disabled)?.key ?? node.key);
  }
  protected clear(event: Event): void {
    if (this.blocked()) return;
    this.value.set(null);
    this.change(null);
    this.close(true);
    this.onChange.emit({ originalEvent: event, value: null });
    this.onSelectedElement.emit(null);
    this.onClear.emit(event);
  }
  protected key(event: KeyboardEvent): void {
    if (this.blocked()) return;
    if (event.key === 'Tab') {
      this.close();
      return;
    }
    if (event.key === 'Escape') {
      if (this.opened()) {
        event.preventDefault();
        event.stopPropagation();
        this.close(true);
      }
      return;
    }
    const navigation = [
      'ArrowDown',
      'ArrowUp',
      'ArrowRight',
      'ArrowLeft',
      'Home',
      'End',
      'Enter',
      ' ',
    ];
    const typing = event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
    if (!navigation.includes(event.key) && !typing) return;
    event.preventDefault();
    if (!this.opened()) {
      this.show();
      if (!typing || event.key === ' ') return;
    }
    const node = this.visible().find((item) => item.key === this.active());
    const siblings = this.visible().filter(
      (item) => item.parent === (node?.parent ?? null) && !item.disabled,
    );
    const rtl =
      this.document.defaultView?.getComputedStyle(this.host.nativeElement).direction === 'rtl';
    if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
      if (node?.group) this.expand(node);
    } else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
      if (node?.parent) {
        this.expanded.update((path) => path.slice(0, node.depth - 1));
        this.active.set(node.parent);
      } else if (node?.group) this.expanded.set([]);
    } else if (event.key === 'Enter' || event.key === ' ') {
      if (node) this.choose(node, event);
    } else {
      let next: CascadeNode | undefined;
      if (event.key === 'Home') next = siblings[0];
      else if (event.key === 'End') next = siblings.at(-1);
      else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        const index = siblings.findIndex((item) => item.key === node?.key);
        next =
          siblings[
            Math.max(0, Math.min(siblings.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)))
          ];
      } else
        next = siblings.find((item) =>
          item.label.toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()),
        );
      if (next) {
        this.expanded.update((path) => path.slice(0, next.depth));
        this.active.set(next.key);
      }
    }
  }
  protected outside(event: Event): void {
    if (this.opened() && !this.host.nativeElement.contains(event.target as Node)) {
      this.close();
      this.touch();
    }
  }
  protected leave(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.close();
      this.touch();
    }
  }
}
