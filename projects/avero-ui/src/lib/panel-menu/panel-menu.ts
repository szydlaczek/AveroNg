import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  inject,
  input,
  model as signalModel,
  output,
  signal,
  TemplateRef,
} from '@angular/core';
import { Params, RouterLink, UrlTree } from '@angular/router';

export interface AvPanelMenuItem {
  label?: string;
  icon?: string;
  badge?: string | number;
  shortcut?: string;
  expanded?: boolean;
  disabled?: boolean;
  visible?: boolean;
  separator?: boolean;
  items?: readonly AvPanelMenuItem[];
  routerLink?: string | any[] | UrlTree;
  queryParams?: Params;
  fragment?: string;
  url?: string;
  target?: string;
  command?: (event: AvPanelMenuEvent) => void;
}
export interface AvPanelMenuEvent {
  originalEvent: Event;
  item: AvPanelMenuItem;
}
interface PanelNode {
  item: AvPanelMenuItem;
  path: string;
  level: number;
  children: PanelNode[];
  expanded: boolean;
}
let nextPanelMenuId = 0;

@Component({
  selector: 'av-panel-menu',
  exportAs: 'avPanelMenu',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink],
  templateUrl: './panel-menu.html',
  styleUrl: './panel-menu.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvPanelMenu {
  readonly inputId = input('av-panel-menu-' + nextPanelMenuId++);
  readonly model = signalModel<readonly AvPanelMenuItem[]>([]);
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input('Panel navigation');
  readonly ariaLabelledBy = input<string | null>(null);
  readonly onItemClick = output<AvPanelMenuEvent>();
  readonly onExpand = output<AvPanelMenuEvent>();
  readonly onCollapse = output<AvPanelMenuEvent>();
  protected readonly itemTemplate =
    contentChild<TemplateRef<{ $implicit: AvPanelMenuItem; root: boolean; expanded: boolean }>>(
      'item',
    );
  protected readonly nodes = computed(() => {
    let rootOpened = false;
    const visit = (items: readonly AvPanelMenuItem[], parent: string, level: number): PanelNode[] =>
      items.flatMap((item, index) => {
        if (item.visible === false) return [];
        const path = parent ? `${parent}-${index}` : `${index}`;
        const children = visit(item.items ?? [], path, level + 1);
        let expanded =
          !!item.expanded && !item.disabled && children.some((child) => !child.item.separator);
        if (level === 0 && expanded) {
          expanded = this.multiple() || !rootOpened;
          rootOpened = true;
        }
        return [{ item, path, level, children, expanded }];
      });
    return visit(this.model(), '', 0);
  });
  private readonly active = signal('');
  protected readonly visibleNodes = computed(() => {
    const visit = (nodes: PanelNode[]): PanelNode[] =>
      nodes.flatMap((node) =>
        node.item.disabled || node.item.separator
          ? []
          : [node, ...(node.expanded ? visit(node.children) : [])],
      );
    return visit(this.nodes());
  });
  protected readonly tabPath = computed(
    () =>
      this.visibleNodes().find((node) => node.path === this.active())?.path ??
      this.visibleNodes()[0]?.path,
  );
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private focused: HTMLElement | null = null;
  private prefix = '';
  private typedAt = 0;
  constructor() {
    afterRenderEffect(() => {
      this.nodes();
      this.tabPath();
      if (
        this.focused &&
        (!this.focused.isConnected || this.focused.getAttribute('aria-disabled') === 'true')
      ) {
        const path = this.active();
        const ancestor = [...this.visibleNodes()]
          .reverse()
          .find((node) => path.startsWith(node.path + '-'));
        this.focus(ancestor?.path ?? this.tabPath());
      }
    });
  }
  protected branch(node: PanelNode): boolean {
    return node.children.some((child) => !child.item.separator);
  }
  protected focusItem(event: FocusEvent, node: PanelNode): void {
    event.stopPropagation();
    this.active.set(node.path);
    this.focused = event.target as HTMLElement;
  }
  protected leave(event: FocusEvent): void {
    if (event.relatedTarget && !this.host.contains(event.relatedTarget as Node))
      this.focused = null;
  }
  protected activate(event: MouseEvent, node: PanelNode): void {
    event.stopPropagation();
    if (node.item.disabled) {
      event.preventDefault();
      return;
    }
    this.focus(node.path);
    if (this.branch(node)) {
      event.preventDefault();
      this.toggle(node, event);
    }
    const selection = { originalEvent: event, item: node.item };
    node.item.command?.(selection);
    this.onItemClick.emit(selection);
  }
  private toggle(node: PanelNode, event: Event): void {
    const expanded = !node.expanded;
    const update = (items: readonly AvPanelMenuItem[], parent = ''): AvPanelMenuItem[] =>
      items.map((item, index) => {
        const path = parent ? `${parent}-${index}` : `${index}`;
        if (path === node.path) return { ...item, expanded };
        if (!parent && node.level === 0 && expanded && !this.multiple())
          return { ...item, expanded: false };
        if (node.path.startsWith(path + '-') && item.items)
          return { ...item, items: update(item.items, path) };
        return item;
      });
    const previous = this.nodes().filter((entry) => entry.expanded && entry.path !== node.path);
    this.model.set(update(this.model()));
    if (node.level === 0 && expanded && !this.multiple())
      previous.forEach((entry) => this.onCollapse.emit({ originalEvent: event, item: entry.item }));
    (expanded ? this.onExpand : this.onCollapse).emit({ originalEvent: event, item: node.item });
  }
  protected key(event: KeyboardEvent, node: PanelNode): void {
    event.stopPropagation();
    if (node.item.disabled) return;
    const nodes = this.visibleNodes();
    const index = nodes.findIndex((entry) => entry.path === node.path);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.focus(
        nodes[(index + (event.key === 'ArrowDown' ? 1 : -1) + nodes.length) % nodes.length]?.path,
      );
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const candidates =
        node.level === 0
          ? nodes.filter((entry) => entry.level === 0)
          : nodes.filter(
              (entry) => entry.level > 0 && entry.path.split('-')[0] === node.path.split('-')[0],
            );
      this.focus(candidates[event.key === 'Home' ? 0 : candidates.length - 1]?.path);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      if (this.branch(node) && !node.expanded) this.toggle(node, event);
      else if (node.expanded)
        this.focus(
          node.children.find((child) => !child.item.disabled && !child.item.separator)?.path,
        );
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      if (node.expanded) this.toggle(node, event);
      else if (node.level > 0) this.focus(node.path.split('-').slice(0, -1).join('-'));
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) {
        const target = event.currentTarget as HTMLElement;
        (node.level === 0
          ? target
          : target.querySelector<HTMLElement>(':scope > .action')
        )?.click();
      }
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      const now = Date.now();
      this.prefix = now - this.typedAt > 700 ? event.key : this.prefix + event.key;
      this.typedAt = now;
      const prefix = /^(.)\1*$/.test(this.prefix) ? event.key : this.prefix;
      this.focus(
        [...nodes.slice(index + 1), ...nodes.slice(0, index + 1)].find((entry) =>
          entry.item.label?.toLocaleLowerCase().startsWith(prefix.toLocaleLowerCase()),
        )?.path,
      );
    }
  }
  private focus(path: string | undefined): void {
    if (path != null) this.host.querySelector<HTMLElement>(`[data-path="${path}"]`)?.focus();
  }
}
