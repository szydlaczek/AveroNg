import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  contentChild,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

export interface AvContextMenuItem {
  label?: string;
  icon?: string;
  shortcut?: string;
  badge?: string | number;
  disabled?: boolean;
  visible?: boolean;
  separator?: boolean;
  items?: readonly AvContextMenuItem[];
  routerLink?: string | any[];
  url?: string;
  target?: string;
  command?: (event: AvContextMenuEvent) => void;
}
export interface AvContextMenuEvent {
  originalEvent: Event;
  item: AvContextMenuItem;
}

let nextContextMenuId = 0;

@Component({
  selector: 'av-context-menu',
  exportAs: 'avContextMenu',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink],
  templateUrl: './context-menu.html',
  styleUrl: './context-menu.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvContextMenu {
  readonly inputId = input('av-context-menu-' + nextContextMenuId++);
  readonly model = input<readonly AvContextMenuItem[]>([]);
  readonly target = input<HTMLElement | null>(null);
  readonly global = input(false);
  readonly disabled = input(false);
  readonly ariaLabel = input('Context menu');
  readonly onShow = output<void>();
  readonly onHide = output<void>();
  readonly onItemClick = output<AvContextMenuEvent>();
  private readonly document = inject(DOCUMENT);
  private readonly root = viewChild<ElementRef<HTMLElement>>('root');
  private readonly shown = signal(false);
  readonly visible = this.shown.asReadonly();
  protected readonly levels = signal<readonly (readonly AvContextMenuItem[])[]>([]);
  protected readonly parents = signal<readonly AvContextMenuItem[]>([]);
  protected readonly itemTemplate =
    contentChild<TemplateRef<{ $implicit: AvContextMenuItem }>>('item');
  private origin: HTMLElement | null = null;
  private point = { x: 0, y: 0 };
  private pendingFocus = -1;
  private prefix = '';
  private typedAt = 0;
  private removeListeners?: () => void;

  constructor() {
    effect((cleanup) => {
      const target = this.global() ? this.document : this.target();
      const disabled = this.disabled();
      untracked(() => this.hide());
      if (!target || disabled) return;
      const context = (event: Event) => this.show(event as MouseEvent);
      const keyboard = (event: Event) => {
        const key = event as KeyboardEvent;
        if (key.key === 'ContextMenu' || (key.shiftKey && key.key === 'F10')) this.show(key);
      };
      target.addEventListener('contextmenu', context);
      target.addEventListener('keydown', keyboard);
      cleanup(() => {
        target.removeEventListener('contextmenu', context);
        target.removeEventListener('keydown', keyboard);
      });
    });
    afterRenderEffect(() => {
      this.model();
      this.levels();
      if (!this.shown()) return;
      const root = this.root()?.nativeElement;
      if (!root) return;
      if (root.showPopover && !root.matches(':popover-open')) root.showPopover();
      const menus = Array.from(root.querySelectorAll<HTMLElement>('[role="menu"]'));
      const width = this.document.documentElement.clientWidth;
      const height = this.document.documentElement.clientHeight;
      menus.forEach((menu, level) => {
        const anchor = level
          ? menus[level - 1]
              .querySelector<HTMLElement>('[aria-expanded="true"]')
              ?.getBoundingClientRect()
          : null;
        const rect = menu.getBoundingClientRect();
        let x = anchor ? anchor.right + 4 : this.point.x;
        const y = anchor ? anchor.top : this.point.y;
        if (anchor && x + rect.width > width - 8) x = anchor.left - rect.width - 4;
        menu.style.left = `${Math.max(8, Math.min(x, width - rect.width - 8))}px`;
        menu.style.top = `${Math.max(8, Math.min(y, height - rect.height - 8))}px`;
      });
      if (this.pendingFocus >= 0) {
        const menu = menus[this.pendingFocus];
        (
          menu?.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? menu
        )?.focus({ preventScroll: true });
        this.pendingFocus = -1;
      }
    });
    inject(DestroyRef).onDestroy(() => this.removeListeners?.());
  }

  show(event: MouseEvent | KeyboardEvent): void {
    if (this.disabled() || !this.model().some((item) => item.visible !== false && !item.separator))
      return;
    event.preventDefault();
    event.stopPropagation();
    this.origin =
      (event.target instanceof HTMLElement
        ? (event.target.closest<HTMLElement>('button, a, input, [tabindex]') ?? event.target)
        : null) ?? this.target();
    const rect = this.origin?.getBoundingClientRect();
    this.point =
      'clientX' in event && (event.clientX || event.clientY)
        ? { x: event.clientX, y: event.clientY }
        : { x: rect?.left ?? 8, y: rect?.bottom ?? 8 };
    this.levels.set([this.model()]);
    this.parents.set([]);
    this.pendingFocus = 0;
    this.prefix = '';
    const wasVisible = this.shown();
    this.shown.set(true);
    this.listen();
    if (!wasVisible) this.onShow.emit();
  }

  hide(restoreFocus = false): void {
    if (!this.shown()) return;
    const root = this.root()?.nativeElement;
    if (root?.hidePopover && root.matches(':popover-open')) root.hidePopover();
    this.shown.set(false);
    this.levels.set([]);
    this.parents.set([]);
    this.removeListeners?.();
    this.removeListeners = undefined;
    if (restoreFocus && this.origin?.isConnected) this.origin.focus({ preventScroll: true });
    this.onHide.emit();
  }

  protected children(item: AvContextMenuItem): boolean {
    return !!item.items?.some((child) => child.visible !== false);
  }
  protected open(item: AvContextMenuItem, level: number, focus = true): void {
    if (item.disabled || !this.children(item)) return;
    if (focus) this.pendingFocus = level + 1;
    this.parents.set([...this.parents().slice(0, level), item]);
    this.levels.set([...this.levels().slice(0, level + 1), item.items!]);
  }
  protected hover(item: AvContextMenuItem, level: number): void {
    if (this.parents()[level] === item) return;
    if (!item.disabled && this.children(item)) this.open(item, level, false);
    else {
      this.parents.set(this.parents().slice(0, level));
      this.levels.set(this.levels().slice(0, level + 1));
    }
  }
  protected activate(event: Event, item: AvContextMenuItem, level: number): void {
    if (item.disabled) {
      event.preventDefault();
      return;
    }
    if (this.children(item)) {
      event.preventDefault();
      this.open(item, level);
      return;
    }
    this.hide(true);
    const selection = { originalEvent: event, item };
    item.command?.(selection);
    this.onItemClick.emit(selection);
  }
  protected key(event: KeyboardEvent, level: number): void {
    const menu = event.currentTarget as HTMLElement;
    const buttons = Array.from(
      menu.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])'),
    );
    const current = this.document.activeElement as HTMLElement;
    const index = buttons.indexOf(current);
    const itemIndex = Number(current?.dataset['index']);
    const item = this.levels()[level]?.[itemIndex];
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? buttons.length - 1
            : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
      buttons[next]?.focus({ preventScroll: true });
    } else if (event.key === 'ArrowRight' && item) {
      event.preventDefault();
      this.open(item, level);
    } else if (event.key === 'ArrowLeft' && level > 0) {
      event.preventDefault();
      const parentMenu = this.root()?.nativeElement.querySelectorAll('[role="menu"]')[level - 1];
      parentMenu
        ?.querySelector<HTMLElement>('[aria-expanded="true"]')
        ?.focus({ preventScroll: true });
      this.levels.set(this.levels().slice(0, level));
      this.parents.set(this.parents().slice(0, level - 1));
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.hide(true);
    } else if (event.key === 'Tab') {
      this.hide(true);
    } else if ((event.key === 'Enter' || event.key === ' ') && index >= 0) {
      event.preventDefault();
      current.click();
    } else if (event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      const now = Date.now();
      this.prefix = now - this.typedAt > 700 ? event.key : this.prefix + event.key;
      this.typedAt = now;
      const ordered = [...buttons.slice(index + 1), ...buttons.slice(0, index + 1)];
      ordered
        .find((button) =>
          button
            .getAttribute('aria-label')
            ?.toLocaleLowerCase()
            .startsWith(this.prefix.toLocaleLowerCase()),
        )
        ?.focus({ preventScroll: true });
    }
  }
  private listen(): void {
    this.removeListeners?.();
    const outside = (event: Event) => {
      if (!this.root()?.nativeElement.contains(event.target as Node)) this.hide();
    };
    const scroll = (event: Event) => {
      if (!this.root()?.nativeElement.contains(event.target as Node)) this.hide();
    };
    const resize = () => this.hide();
    this.document.addEventListener('pointerdown', outside, true);
    this.document.addEventListener('focusin', outside, true);
    this.document.addEventListener('scroll', scroll, true);
    this.document.defaultView?.addEventListener('resize', resize);
    this.removeListeners = () => {
      this.document.removeEventListener('pointerdown', outside, true);
      this.document.removeEventListener('focusin', outside, true);
      this.document.removeEventListener('scroll', scroll, true);
      this.document.defaultView?.removeEventListener('resize', resize);
    };
  }
}
