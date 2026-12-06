import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  Directive,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { NgClass, NgStyle, NgTemplateOutlet } from '@angular/common';
import type { AvTreeNode } from 'avero-ui/tree';

export interface AvOrganizationChartNode<T = unknown> extends Omit<AvTreeNode<T>, 'children'> {
  children?: readonly AvOrganizationChartNode<T>[];
  type?: string;
  expanded?: boolean;
  styleClass?: string;
  style?: Record<string, string | number>;
}
export type AvOrganizationChartSelection = string | readonly string[] | null;
export type AvOrganizationChartSelectionMode = 'none' | 'single' | 'multiple';
export interface AvOrganizationChartNodeEvent<T> {
  node: AvOrganizationChartNode<T>;
  originalEvent: Event;
}
export interface AvOrganizationChartContext<T> {
  $implicit: AvOrganizationChartNode<T>;
  level: number;
  expanded: boolean;
  selected: boolean;
}
@Directive({ selector: 'ng-template[avOrganizationChartNode]', standalone: true })
export class AvOrganizationChartNodeTemplate<T> {
  readonly avOrganizationChartNode = input.required<readonly AvOrganizationChartNode<T>[]>();
  readonly type = input('default');
  readonly template = inject<TemplateRef<AvOrganizationChartContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(
    _directive: AvOrganizationChartNodeTemplate<T>,
    context: unknown,
  ): context is AvOrganizationChartContext<T> {
    return true;
  }
}
interface ChartRow<T> {
  node: AvOrganizationChartNode<T>;
  parent: string | null;
}

@Component({
  selector: 'av-organization-chart',
  standalone: true,
  imports: [NgTemplateOutlet, NgClass, NgStyle],
  templateUrl: './organization-chart.html',
  styleUrl: './organization-chart.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvOrganizationChart<T = unknown> {
  readonly inputId = input.required<string>();
  readonly value = input<readonly AvOrganizationChartNode<T>[]>([]);
  readonly label = input('Organization chart');
  readonly collapsible = input(true, { transform: booleanAttribute });
  readonly selectionMode = input<AvOrganizationChartSelectionMode>('none');
  readonly selection = model<AvOrganizationChartSelection>(null);
  /** Null follows node.expanded (default true); an array explicitly controls open branches. */
  readonly expandedKeys = model<readonly string[] | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly emptyMessage = input('No nodes found.');
  readonly onNodeSelect = output<AvOrganizationChartNodeEvent<T>>();
  readonly onNodeUnselect = output<AvOrganizationChartNodeEvent<T>>();
  readonly onNodeExpand = output<AvOrganizationChartNodeEvent<T>>();
  readonly onNodeCollapse = output<AvOrganizationChartNodeEvent<T>>();

  protected readonly chart = viewChild<ElementRef<HTMLElement>>('chart');
  private readonly templates = contentChildren<AvOrganizationChartNodeTemplate<T>>(
    AvOrganizationChartNodeTemplate,
  );
  private readonly focusedKey = signal<string | null>(null);
  protected readonly rows = computed(() => {
    const rows: ChartRow<T>[] = [];
    const visit = (nodes: readonly AvOrganizationChartNode<T>[], parent: string | null) => {
      for (const node of nodes) {
        rows.push({ node, parent });
        if (this.expanded(node)) visit(node.children ?? [], node.key);
      }
    };
    visit(this.value(), null);
    return rows;
  });
  private readonly indices = computed(
    () => new Map(this.rows().map((row, index) => [row.node.key, index])),
  );
  protected readonly activeIndex = computed(
    () => this.indices().get(this.focusedKey() ?? '') ?? (this.rows().length ? 0 : -1),
  );
  private readonly renderers = computed(
    () => new Map(this.templates().map((template) => [template.type(), template.template])),
  );

  constructor() {
    afterRenderEffect(() => {
      const index = this.activeIndex();
      const chart = this.chart()?.nativeElement;
      if (chart && chart.ownerDocument.activeElement === chart) {
        chart
          .querySelectorAll<HTMLElement>('[role="treeitem"]')
          [index]?.querySelector<HTMLElement>('.node-card')
          ?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
      }
    });
  }
  protected nodeId(node: AvOrganizationChartNode<T>): string {
    return `${this.inputId()}-node-${this.indices().get(node.key)}`;
  }
  protected active(node: AvOrganizationChartNode<T>): boolean {
    return this.rows()[this.activeIndex()]?.node.key === node.key;
  }
  protected branch(node: AvOrganizationChartNode<T>): boolean {
    return !!node.children?.length || node.leaf === false;
  }
  protected expanded(node: AvOrganizationChartNode<T>): boolean {
    return (
      this.branch(node) &&
      (!this.collapsible() || (this.expandedKeys()?.includes(node.key) ?? node.expanded !== false))
    );
  }
  protected selected(node: AvOrganizationChartNode<T>): boolean {
    if (this.selectionMode() === 'none' || node.selectable === false) return false;
    const selection = this.selection();
    return this.selectionMode() === 'single'
      ? selection === node.key
      : Array.isArray(selection) && selection.includes(node.key);
  }
  protected blocked(node: AvOrganizationChartNode<T>): boolean {
    return this.disabled() || this.loading() || !!node.disabled;
  }
  protected renderer(node: AvOrganizationChartNode<T>) {
    return this.renderers().get(node.type ?? 'default') ?? this.renderers().get('default');
  }
  protected toggle(node: AvOrganizationChartNode<T>, event: Event): void {
    event.stopPropagation();
    if (!this.collapsible() || this.blocked(node) || !this.branch(node)) return;
    const open = this.expanded(node);
    let keys = this.expandedKeys();
    if (keys === null) {
      const initial: string[] = [];
      const visit = (nodes: readonly AvOrganizationChartNode<T>[]) => {
        for (const item of nodes) {
          if (this.branch(item) && item.expanded !== false) initial.push(item.key);
          visit(item.children ?? []);
        }
      };
      visit(this.value());
      keys = initial;
    }
    this.focus(node);
    this.expandedKeys.set(open ? keys.filter((key) => key !== node.key) : [...keys, node.key]);
    (open ? this.onNodeCollapse : this.onNodeExpand).emit({ node, originalEvent: event });
  }
  protected select(node: AvOrganizationChartNode<T>, event: Event): void {
    // Custom links and controls keep their native behavior without selecting a node.
    if (
      event.target instanceof Element &&
      event.target.closest('button, a, input, select, textarea, [contenteditable="true"]')
    )
      return;
    if (this.disabled() || this.loading()) return;
    this.focus(node);
    if (this.blocked(node) || node.selectable === false || this.selectionMode() === 'none') return;
    const selected = this.selected(node);
    if (this.selectionMode() === 'single') this.selection.set(selected ? null : node.key);
    else {
      const current = this.selection();
      const keys = Array.isArray(current) ? current : [];
      this.selection.set(selected ? keys.filter((key) => key !== node.key) : [...keys, node.key]);
    }
    (selected ? this.onNodeUnselect : this.onNodeSelect).emit({ node, originalEvent: event });
  }
  protected keydown(event: KeyboardEvent): void {
    if (event.target !== this.chart()?.nativeElement || this.disabled() || this.loading()) return;
    const rows = this.rows();
    const index = this.activeIndex();
    const row = rows[index];
    if (!row) return;
    let next = index;
    switch (event.key) {
      case 'ArrowDown':
        next = Math.min(rows.length - 1, index + 1);
        break;
      case 'ArrowUp':
        next = Math.max(0, index - 1);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = rows.length - 1;
        break;
      case 'ArrowRight':
        if (this.branch(row.node) && !this.expanded(row.node)) this.toggle(row.node, event);
        else if (this.expanded(row.node) && rows[index + 1]?.parent === row.node.key) next++;
        break;
      case 'ArrowLeft':
        if (this.expanded(row.node) && this.collapsible()) this.toggle(row.node, event);
        else if (row.parent !== null) next = this.indices().get(row.parent) ?? index;
        break;
      case 'Enter':
      case ' ':
        this.select(row.node, event);
        break;
      default:
        return;
    }
    event.preventDefault();
    this.focusedKey.set(rows[next].node.key);
  }
  private focus(node: AvOrganizationChartNode<T>): void {
    this.focusedKey.set(node.key);
    this.chart()?.nativeElement.focus({ preventScroll: true });
  }
}
