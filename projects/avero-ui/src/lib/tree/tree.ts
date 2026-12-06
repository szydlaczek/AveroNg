import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  Directive,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  TemplateRef,
  viewChild,
  afterRenderEffect,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
export interface AvTreeNode<T = unknown> {
  key: string;
  label: string;
  data?: T;
  children?: readonly AvTreeNode<T>[];
  leaf?: boolean;
  disabled?: boolean;
  selectable?: boolean;
}
export interface AvTreeNodeEvent<T> {
  node: AvTreeNode<T>;
  originalEvent: Event;
}
export interface AvTreeNodeContext<T> {
  $implicit: AvTreeNode<T>;
  level: number;
  expanded: boolean;
  selected: boolean;
}
interface TreeRow<T> {
  node: AvTreeNode<T>;
  level: number;
  position: number;
  size: number;
  parent: string | null;
}
@Directive({ selector: 'ng-template[avTreeNode]', standalone: true })
export class AvTreeNodeTemplate<T> {
  readonly avTreeNode = input.required<readonly AvTreeNode<T>[]>();
  readonly template = inject<TemplateRef<AvTreeNodeContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(
    _directive: AvTreeNodeTemplate<T>,
    context: unknown,
  ): context is AvTreeNodeContext<T> {
    return true;
  }
}
@Component({
  selector: 'av-tree',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './tree.html',
  styleUrl: './tree.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvTree<T = unknown> {
  readonly inputId = input.required<string>();
  readonly label = input('Tree');
  readonly value = input<readonly AvTreeNode<T>[]>([]);
  readonly selectionMode = input<'none' | 'single'>('none');
  readonly selection = model<string | null>(null);
  readonly expandedKeys = model<readonly string[]>([]);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly emptyMessage = input('No nodes found.');
  readonly onNodeSelect = output<AvTreeNodeEvent<T>>();
  readonly onNodeUnselect = output<AvTreeNodeEvent<T>>();
  readonly onNodeExpand = output<AvTreeNodeEvent<T>>();
  readonly onNodeCollapse = output<AvTreeNodeEvent<T>>();
  protected readonly renderer = contentChild<AvTreeNodeTemplate<T>>(AvTreeNodeTemplate);
  protected readonly tree = viewChild<ElementRef<HTMLElement>>('tree');
  private readonly focusedKey = signal<string | null>(null);
  private readonly expandedKeySet = computed(() => new Set(this.expandedKeys()));
  protected readonly rows = computed(() => {
    const result: TreeRow<T>[] = [];
    const visit = (nodes: readonly AvTreeNode<T>[], level: number, parent: string | null) => {
      nodes.forEach((node, index) => {
        result.push({ node, level, parent, position: index + 1, size: nodes.length });
        if (this.expanded(node) && node.children) visit(node.children, level + 1, node.key);
      });
    };
    visit(this.value(), 1, null);
    return result;
  });
  protected readonly activeIndex = computed(() => {
    const index = this.rows().findIndex((row) => row.node.key === this.focusedKey());
    return index >= 0 ? index : this.rows().length ? 0 : -1;
  });
  constructor() {
    afterRenderEffect(() => {
      const index = this.activeIndex();
      const tree = this.tree()?.nativeElement;
      if (index >= 0 && tree && tree.ownerDocument.activeElement === tree)
        tree
          .querySelectorAll<HTMLElement>('[role="treeitem"]')
          [index]?.scrollIntoView?.({ block: 'nearest' });
    });
  }
  protected branch(node: AvTreeNode<T>): boolean {
    return !!node.children?.length || node.leaf === false;
  }
  protected expanded(node: AvTreeNode<T>): boolean {
    return this.branch(node) && this.expandedKeySet().has(node.key);
  }
  protected blocked(node: AvTreeNode<T>): boolean {
    return this.disabled() || this.loading() || !!node.disabled;
  }
  protected toggle(node: AvTreeNode<T>, event: Event): void {
    event.stopPropagation();
    if (this.blocked(node) || !this.branch(node)) return;
    this.focusedKey.set(node.key);
    const open = this.expanded(node);
    this.expandedKeys.set(
      open
        ? this.expandedKeys().filter((key) => key !== node.key)
        : [...this.expandedKeys(), node.key],
    );
    this.tree()?.nativeElement.focus();
    (open ? this.onNodeCollapse : this.onNodeExpand).emit({ node, originalEvent: event });
  }
  protected select(node: AvTreeNode<T>, event: Event): void {
    if (this.disabled() || this.loading()) return;
    this.focusedKey.set(node.key);
    this.tree()?.nativeElement.focus();
    if (this.blocked(node) || node.selectable === false || this.selectionMode() === 'none') return;
    const selected = this.selection() === node.key;
    this.selection.set(selected ? null : node.key);
    (selected ? this.onNodeUnselect : this.onNodeSelect).emit({ node, originalEvent: event });
  }
  protected keydown(event: KeyboardEvent): void {
    if (this.disabled() || this.loading() || event.target !== this.tree()?.nativeElement) return;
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
        else if (this.expanded(row.node) && rows[index + 1]?.parent === row.node.key)
          next = index + 1;
        break;
      case 'ArrowLeft':
        if (this.expanded(row.node)) this.toggle(row.node, event);
        else if (row.parent !== null) next = rows.findIndex((item) => item.node.key === row.parent);
        break;
      case 'Enter':
      case ' ':
        this.select(row.node, event);
        break;
      default:
        if (event.key.length !== 1 || event.ctrlKey || event.altKey || event.metaKey) return;
        for (let offset = 1; offset <= rows.length; offset++) {
          const candidate = (index + offset) % rows.length;
          if (
            rows[candidate].node.label.toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase())
          ) {
            next = candidate;
            break;
          }
        }
    }
    event.preventDefault();
    this.focusedKey.set(rows[next].node.key);
  }
}
