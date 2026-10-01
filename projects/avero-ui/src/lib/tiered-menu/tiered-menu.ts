import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { Params, RouterLink, UrlTree } from '@angular/router';

export interface AvTieredMenuItem {
  label?: string;
  icon?: string;
  badge?: string | number;
  shortcut?: string;
  disabled?: boolean;
  visible?: boolean;
  separator?: boolean;
  items?: readonly AvTieredMenuItem[];
  routerLink?: string | any[] | UrlTree;
  queryParams?: Params;
  fragment?: string;
  url?: string;
  target?: string;
  command?: (event: AvTieredMenuEvent) => void;
}
export interface AvTieredMenuEvent {
  originalEvent: Event;
  item: AvTieredMenuItem;
}
let nextTieredMenuId = 0;

@Component({
  selector: 'av-tiered-menu',
  exportAs: 'avTieredMenu',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink],
  templateUrl: './tiered-menu.html',
  styleUrl: './tiered-menu.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvTieredMenu {
  readonly inputId = input('av-tiered-menu-' + nextTieredMenuId++);
  readonly model = input<readonly AvTieredMenuItem[]>([]);
  readonly popup = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input('Tiered navigation');
  readonly ariaLabelledBy = input<string | null>(null);
  readonly onItemClick = output<AvTieredMenuEvent>();
  readonly onShow = output<void>();
  readonly onHide = output<void>();
  private readonly shown = signal(false);
  readonly visible = computed(() => !this.popup() || this.shown());
  private readonly requestedParents = signal<readonly AvTieredMenuItem[]>([]);
  protected readonly parents = computed(() => {
    const result: AvTieredMenuItem[] = [];
    let items = this.model();
    for (const item of this.requestedParents()) {
      if (!items.includes(item) || item.disabled || item.visible === false || !this.children(item))
        break;
      result.push(item);
      items = item.items!;
    }
    return result;
  });
  protected readonly levels = computed(() => [
    this.model(),
    ...this.parents().map((item) => item.items!),
  ]);
  protected readonly itemTemplate =
    contentChild<TemplateRef<{ $implicit: AvTieredMenuItem; hasSubmenu: boolean }>>('item');
  private readonly active = signal<AvTieredMenuItem | null>(null);
  protected readonly tabItem = computed(() => {
    const enabled = this.levels().flatMap((items) =>
      items.filter((item) => !item.disabled && !item.separator && item.visible !== false),
    );
    return enabled.includes(this.active()!) ? this.active() : enabled[0];
  });
  private readonly root = viewChild<ElementRef<HTMLElement>>('root');
  private readonly document = inject(DOCUMENT);
  private trigger?: HTMLElement;
  private attributes?: (string | null)[];
  private focused?: HTMLElement;
  private pendingFocus = -1;
  private prefix = '';
  private typedAt = 0;
  private cleanup?: () => void;

  constructor() {
    afterRenderEffect(() => {
      this.levels();
      this.tabItem();
      if (!this.popup() && this.shown()) this.hide();
      if (!this.visible()) return;
      this.position();
      const menus = this.menus();
      if (this.pendingFocus >= 0) {
        const menu = menus[this.pendingFocus];
        this.pendingFocus = -1;
        (
          menu?.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? menu
        )?.focus({ preventScroll: true });
      } else if (
        this.focused &&
        (!this.focused.isConnected || this.focused.getAttribute('aria-disabled') === 'true')
      ) {
        this.root()
          ?.nativeElement.querySelector<HTMLElement>('[tabindex="0"]')
          ?.focus({ preventScroll: true });
      }
    });
    inject(DestroyRef).onDestroy(() => {
      this.hide();
      this.cleanup?.();
    });
  }
  toggle(event: Event): void {
    this.shown() ? this.hide(true) : this.show(event);
  }
  show(event: Event): void {
    if (!this.popup()) return;
    const target = (event.currentTarget ?? event.target) as HTMLElement | null;
    if (!target?.getBoundingClientRect) return;
    if (this.shown()) this.hide();
    this.trigger = target;
    this.attributes = ['aria-haspopup', 'aria-controls', 'aria-expanded'].map((name) =>
      target.getAttribute(name),
    );
    target.setAttribute('aria-haspopup', 'menu');
    target.setAttribute('aria-controls', this.inputId());
    target.setAttribute('aria-expanded', 'true');
    this.requestedParents.set([]);
    this.active.set(null);
    this.prefix = '';
    this.pendingFocus = 0;
    this.shown.set(true);
    this.listen();
    this.onShow.emit();
  }
  hide(restoreFocus = false): void {
    const wasShown = this.shown();
    for (const menu of this.menus().reverse()) {
      if (menu.hidePopover && menu.matches(':popover-open')) menu.hidePopover();
    }
    this.requestedParents.set([]);
    this.shown.set(false);
    this.focused = undefined;
    this.pendingFocus = -1;
    this.cleanup?.();
    this.cleanup = undefined;
    if (wasShown) {
      ['aria-haspopup', 'aria-controls', 'aria-expanded'].forEach((name, index) => {
        const value = this.attributes?.[index];
        if (value == null) this.trigger?.removeAttribute(name);
        else this.trigger?.setAttribute(name, value);
      });
      if (restoreFocus && this.trigger?.isConnected) this.trigger.focus({ preventScroll: true });
      this.onHide.emit();
    }
  }
  protected children(item: AvTieredMenuItem): boolean {
    return !!item.items?.some((child) => child.visible !== false && !child.separator);
  }
  protected itemId(level: number, index: number): string {
    return `${this.inputId()}-item-${level}-${index}`;
  }
  protected parentId(level: number): string | null {
    return level
      ? this.itemId(level - 1, this.levels()[level - 1].indexOf(this.parents()[level - 1]))
      : null;
  }
  protected focus(item: AvTieredMenuItem, event: FocusEvent): void {
    this.active.set(item);
    this.focused = event.target as HTMLElement;
  }
  protected leave(event: FocusEvent): void {
    if (
      event.relatedTarget &&
      !this.root()?.nativeElement.contains(event.relatedTarget as Node) &&
      !this.trigger?.contains(event.relatedTarget as Node)
    ) {
      this.focused = undefined;
      this.hide();
    }
  }
  protected open(item: AvTieredMenuItem, level: number, focus = true): void {
    if (item.disabled || !this.children(item)) return;
    if (focus) this.pendingFocus = level + 1;
    this.requestedParents.set([...this.parents().slice(0, level), item]);
    this.listen();
  }
  protected hover(item: AvTieredMenuItem, level: number): void {
    if (this.parents()[level] === item) return;
    if (!item.disabled && this.children(item)) this.open(item, level, false);
    else this.requestedParents.set(this.parents().slice(0, level));
  }
  private closeLevel(level: number): void {
    this.menus()
      [level - 1]?.querySelector<HTMLElement>('[aria-expanded="true"]')
      ?.focus({ preventScroll: true });
    this.requestedParents.set(this.parents().slice(0, level - 1));
  }
  protected activate(event: MouseEvent, item: AvTieredMenuItem, level: number): void {
    if (item.disabled) {
      event.preventDefault();
      return;
    }
    if (this.children(item)) {
      event.preventDefault();
      // Pointer entry may already have opened this branch before the click.
      if (event.detail === 0 && this.parents()[level] === item) this.closeLevel(level + 1);
      else this.open(item, level);
      return;
    }
    if (!this.popup())
      this.menus()[0]
        ?.querySelector<HTMLElement>('[aria-expanded="true"]')
        ?.focus({ preventScroll: true });
    this.hide(true);
    const selection = { originalEvent: event, item };
    item.command?.(selection);
    this.onItemClick.emit(selection);
  }
  protected key(event: KeyboardEvent, level: number): void {
    event.stopPropagation();
    const menu = event.currentTarget as HTMLElement;
    const targets = Array.from(
      menu.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])'),
    );
    const current = this.document.activeElement as HTMLElement;
    const index = targets.indexOf(current);
    const item = this.levels()[level]?.[Number(current?.dataset['index'])];
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? targets.length - 1
            : (index + (event.key === 'ArrowDown' ? 1 : -1) + targets.length) % targets.length;
      targets[next]?.focus({ preventScroll: true });
    } else if (event.key === 'ArrowRight' && item) {
      event.preventDefault();
      this.open(item, level);
    } else if ((event.key === 'ArrowLeft' || event.key === 'Escape') && level > 0) {
      event.preventDefault();
      this.closeLevel(level);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this.hide(true);
    } else if (event.key === 'Tab') {
      // Remove closing overlays from the native tab order before Angular removes their DOM.
      for (const closingMenu of this.menus().slice(this.popup() ? 0 : 1)) {
        closingMenu.tabIndex = -1;
        closingMenu
          .querySelectorAll<HTMLElement>('[tabindex]')
          .forEach((target) => (target.tabIndex = -1));
      }
      if (!this.popup() && level > 0)
        this.menus()[0]?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus();
      this.hide(true);
    } else if ((event.key === 'Enter' || event.key === ' ') && index >= 0) {
      event.preventDefault();
      if (!event.repeat) current.click();
    } else if (event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      const now = Date.now();
      this.prefix = now - this.typedAt > 700 ? event.key : this.prefix + event.key;
      this.typedAt = now;
      const prefix = /^(.)\1*$/.test(this.prefix) ? event.key : this.prefix;
      [...targets.slice(index + 1), ...targets.slice(0, index + 1)]
        .find((target) =>
          target
            .getAttribute('aria-label')
            ?.toLocaleLowerCase()
            .startsWith(prefix.toLocaleLowerCase()),
        )
        ?.focus({ preventScroll: true });
    }
  }
  private menus(): HTMLElement[] {
    return Array.from(
      this.root()?.nativeElement.querySelectorAll<HTMLElement>('[data-menu]') ?? [],
    );
  }
  private position(): void {
    if (this.popup() && !this.trigger?.isConnected) {
      this.hide();
      return;
    }
    const menus = this.menus();
    const width = this.document.documentElement.clientWidth;
    const height = this.document.documentElement.clientHeight;
    menus.forEach((menu, level) => {
      if (!level && !this.popup()) return;
      if (menu.showPopover && !menu.matches(':popover-open')) menu.showPopover();
      const anchor = (
        level ? menus[level - 1].querySelector<HTMLElement>('[aria-expanded="true"]') : this.trigger
      )?.getBoundingClientRect();
      if (!anchor) return;
      const rect = menu.getBoundingClientRect();
      let x = level ? anchor.right : anchor.left;
      let y = level ? anchor.top : anchor.bottom + 4;
      if (level && x + rect.width > width - 8) x = anchor.left - rect.width;
      if (!level && y + rect.height > height - 8) y = anchor.top - rect.height - 4;
      menu.style.left = `${Math.max(8, Math.min(x, width - rect.width - 8))}px`;
      menu.style.top = `${Math.max(8, Math.min(y, height - rect.height - 8))}px`;
    });
  }
  private listen(): void {
    if (this.cleanup) return;
    const outside = (event: Event) => {
      if (
        !this.root()?.nativeElement.contains(event.target as Node) &&
        !this.trigger?.contains(event.target as Node)
      )
        this.hide();
    };
    const reposition = () => this.position();
    this.document.addEventListener('pointerdown', outside, true);
    this.document.addEventListener('click', outside, true);
    this.document.addEventListener('focusin', outside, true);
    this.document.addEventListener('scroll', reposition, true);
    this.document.defaultView?.addEventListener('resize', reposition);
    this.cleanup = () => {
      this.document.removeEventListener('pointerdown', outside, true);
      this.document.removeEventListener('click', outside, true);
      this.document.removeEventListener('focusin', outside, true);
      this.document.removeEventListener('scroll', reposition, true);
      this.document.defaultView?.removeEventListener('resize', reposition);
    };
  }
}
