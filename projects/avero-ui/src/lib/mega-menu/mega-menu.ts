import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
} from '@angular/core';
import { Params, RouterLink, UrlTree } from '@angular/router';

export interface AvMegaMenuAction {
  label?: string;
  icon?: string;
  description?: string;
  badge?: string | number;
  shortcut?: string;
  disabled?: boolean;
  visible?: boolean;
  separator?: boolean;
  routerLink?: string | any[] | UrlTree;
  queryParams?: Params;
  fragment?: string;
  url?: string;
  target?: string;
  command?: (event: AvMegaMenuEvent) => void;
}
export interface AvMegaMenuGroup {
  label?: string;
  disabled?: boolean;
  visible?: boolean;
  items?: readonly AvMegaMenuAction[];
}
export interface AvMegaMenuItem extends AvMegaMenuAction {
  /** Columns containing labeled groups of actions. */
  items?: readonly (readonly AvMegaMenuGroup[])[];
}
export interface AvMegaMenuEvent {
  originalEvent: MouseEvent;
  item: AvMegaMenuAction | AvMegaMenuItem;
}
let nextMegaMenuId = 0;

@Component({
  selector: 'av-mega-menu',
  exportAs: 'avMegaMenu',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink],
  templateUrl: './mega-menu.html',
  styleUrl: './mega-menu.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvMegaMenu {
  readonly inputId = input('av-mega-menu-' + nextMegaMenuId++);
  readonly model = input<readonly AvMegaMenuItem[]>([]);
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  readonly ariaLabel = input('Main navigation');
  readonly ariaLabelledBy = input<string | null>(null);
  readonly buttonLabel = input('Toggle navigation');
  readonly onItemClick = output<AvMegaMenuEvent>();
  protected readonly startTemplate = contentChild<TemplateRef<unknown>>('start');
  protected readonly endTemplate = contentChild<TemplateRef<unknown>>('end');
  protected readonly itemTemplate =
    contentChild<TemplateRef<{ $implicit: AvMegaMenuAction; root: boolean }>>('item');
  protected readonly groupTemplate =
    contentChild<TemplateRef<{ $implicit: AvMegaMenuGroup }>>('submenuheader');
  protected readonly expanded = signal<number | null>(null);
  protected readonly mobile = signal(false);
  protected readonly mobileOpen = signal(false);
  protected readonly horizontal = computed(
    () => this.orientation() === 'horizontal' && !this.mobile(),
  );
  private readonly activeRoot = signal(0);
  protected readonly tabRoot = computed(() => {
    const indices = this.model().flatMap((item, index) =>
      item.visible !== false && !item.disabled && !item.separator ? [index] : [],
    );
    return indices.includes(this.activeRoot()) ? this.activeRoot() : indices[0];
  });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private pendingFocus: 'root' | 'first' | 'last' | null = null;
  private focused: HTMLElement | null = null;
  private prefix = '';
  private typedAt = 0;

  constructor() {
    effect(() => {
      this.model();
      this.orientation();
      this.expanded.set(null);
    });
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const media = this.document.defaultView?.matchMedia?.('(max-width: 960px)');
      const resize = () => {
        if (this.host.contains(this.document.activeElement)) this.restoreRoot();
        this.mobile.set(media?.matches ?? false);
        this.close();
        if (this.mobile() && this.focused) this.host.querySelector<HTMLElement>('.toggle')?.focus();
      };
      resize();
      const outside = (event: Event) => {
        if (event.type === 'focusin' && this.host.contains(event.target as Node))
          this.focused = event.target as HTMLElement;
        if (!this.host.contains(event.target as Node)) {
          this.focused = null;
          this.close();
        }
      };
      this.document.addEventListener('pointerdown', outside, true);
      this.document.addEventListener('focusin', outside, true);
      this.document.addEventListener('scroll', outside, true);
      this.document.defaultView?.addEventListener('resize', resize);
      destroy.onDestroy(() => {
        this.document.removeEventListener('pointerdown', outside, true);
        this.document.removeEventListener('focusin', outside, true);
        this.document.removeEventListener('scroll', outside, true);
        this.document.defaultView?.removeEventListener('resize', resize);
      });
    });
    afterRenderEffect(() => {
      this.expanded();
      this.mobileOpen();
      this.tabRoot();
      const panel = this.host.querySelector<HTMLElement>('.panel');
      if (panel && !this.mobile()) {
        const anchor = this.rootElement(this.expanded())?.getBoundingClientRect();
        if (anchor) {
          const width = this.document.documentElement.clientWidth;
          const height = this.document.documentElement.clientHeight;
          let left = this.horizontal() ? anchor.left : anchor.right + 4;
          if (left + panel.offsetWidth > width - 8)
            left = this.horizontal()
              ? width - panel.offsetWidth - 8
              : anchor.left - panel.offsetWidth - 4;
          panel.style.left = `${Math.max(8, Math.min(left, width - panel.offsetWidth - 8))}px`;
          panel.style.top = `${Math.max(8, Math.min(this.horizontal() ? anchor.bottom + 4 : anchor.top, height - panel.offsetHeight - 8))}px`;
        }
      }
      if (this.pendingFocus) {
        const targets = this.pendingFocus === 'root' ? this.roots() : this.actions(panel);
        (targets[this.pendingFocus === 'last' ? targets.length - 1 : 0] ?? panel)?.focus();
        this.pendingFocus = null;
      } else if (
        this.focused &&
        (!this.focused.isConnected || this.focused.getAttribute('aria-disabled') === 'true')
      ) {
        this.rootElement(this.tabRoot())?.focus();
      }
    });
  }
  protected columns(item: AvMegaMenuItem): (readonly AvMegaMenuGroup[])[] {
    return (item.items ?? [])
      .map((column) => column.filter((group) => group.visible !== false))
      .filter((column) => column.length > 0);
  }
  protected hasPanel(item: AvMegaMenuItem): boolean {
    return this.columns(item).length > 0;
  }
  protected focusedItem(event: FocusEvent, index: number): void {
    this.activeRoot.set(index);
    this.focused = event.target as HTMLElement;
  }
  protected toggleMobile(): void {
    if (this.mobileOpen()) this.close();
    else {
      this.mobileOpen.set(true);
      this.pendingFocus = 'root';
    }
  }
  protected activate(
    event: MouseEvent,
    item: AvMegaMenuItem,
    root: boolean,
    index: number,
    disabled: boolean,
  ): void {
    if (disabled) {
      event.preventDefault();
      return;
    }
    if (root && this.hasPanel(item)) {
      event.preventDefault();
      if (this.expanded() === index) this.expanded.set(null);
      else this.open(index);
      return;
    }
    if (this.mobileOpen()) this.host.querySelector<HTMLElement>('.toggle')?.focus();
    else this.rootElement(index)?.focus();
    this.close();
    const selection = { originalEvent: event, item };
    item.command?.(selection);
    this.onItemClick.emit(selection);
  }
  protected key(event: KeyboardEvent, root: boolean, index: number): void {
    event.stopPropagation();
    const current = event.currentTarget as HTMLElement;
    const panel = this.host.querySelector<HTMLElement>('.panel');
    const targets = root ? this.roots() : this.actions(panel);
    const position = targets.indexOf(current);
    const next = root && this.horizontal() ? 'ArrowRight' : 'ArrowDown';
    const previous = root && this.horizontal() ? 'ArrowLeft' : 'ArrowUp';
    if ([next, previous, 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const targetIndex =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? targets.length - 1
            : (position + (event.key === next ? 1 : -1) + targets.length) % targets.length;
      const wasOpen = this.expanded() !== null;
      const target = targets[targetIndex];
      if (root) this.expanded.set(null);
      target?.focus();
      if (root && wasOpen && target?.getAttribute('aria-haspopup') === 'menu')
        this.open(Number(target.dataset['root']), false);
    } else if (
      root &&
      ((this.horizontal() && ['ArrowDown', 'ArrowUp'].includes(event.key)) ||
        (!this.horizontal() && event.key === 'ArrowRight'))
    ) {
      event.preventDefault();
      const item = this.model()[index];
      if (item && !item.disabled && this.hasPanel(item))
        this.open(index, true, event.key === 'ArrowUp');
    } else if (!root && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      const groups = Array.from(
        panel?.querySelectorAll<HTMLElement>('[role="group"]') ?? [],
      ).filter((group) => this.actions(group).length > 0);
      const groupIndex = groups.indexOf(current.closest<HTMLElement>('[role="group"]')!);
      const destination = groupIndex + (event.key === 'ArrowRight' ? 1 : -1);
      if (destination >= 0 && destination < groups.length)
        this.actions(groups[destination])[0]?.focus();
      else if (event.key === 'ArrowLeft') {
        this.restoreRoot();
        this.expanded.set(null);
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      if (!root) {
        this.restoreRoot();
        this.expanded.set(null);
      } else {
        if (this.mobileOpen()) this.host.querySelector<HTMLElement>('.toggle')?.focus();
        this.close();
      }
    } else if (event.key === 'Tab') {
      if (this.mobileOpen()) this.host.querySelector<HTMLElement>('.toggle')?.focus();
      else if (!root) this.restoreRoot();
      this.close();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) current.click();
    } else if (event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      const now = Date.now();
      this.prefix = now - this.typedAt > 700 ? event.key : this.prefix + event.key;
      this.typedAt = now;
      const prefix = /^(.)\1*$/.test(this.prefix) ? event.key : this.prefix;
      [...targets.slice(position + 1), ...targets.slice(0, position + 1)]
        .find((target) =>
          target
            .getAttribute('aria-label')
            ?.toLocaleLowerCase()
            .startsWith(prefix.toLocaleLowerCase()),
        )
        ?.focus();
    }
  }
  protected panelKey(event: KeyboardEvent): void {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') event.preventDefault();
      this.restoreRoot();
      this.expanded.set(null);
    }
  }
  private open(index: number, focus = true, last = false): void {
    this.expanded.set(index);
    if (focus) this.pendingFocus = last ? 'last' : 'first';
  }
  private close(): void {
    this.expanded.set(null);
    this.mobileOpen.set(false);
    this.pendingFocus = null;
  }
  private rootElement(index: number | null | undefined): HTMLElement | null {
    return this.host.querySelector(`[data-root="${index}"]`);
  }
  private restoreRoot(): void {
    this.rootElement(this.expanded() ?? this.tabRoot())?.focus();
  }
  private roots(): HTMLElement[] {
    return Array.from(
      this.host.querySelectorAll<HTMLElement>('[data-root]:not([aria-disabled="true"])'),
    );
  }
  private actions(container: HTMLElement | null): HTMLElement[] {
    return Array.from(
      container?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ??
        [],
    );
  }
}
