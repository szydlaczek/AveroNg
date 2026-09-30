import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  viewChild,
  ElementRef,
} from '@angular/core';
import { Params, RouterLink, UrlTree } from '@angular/router';

export interface AvMenuItem {
  label?: string;
  icon?: string;
  badge?: string | number;
  shortcut?: string;
  separator?: boolean;
  disabled?: boolean;
  visible?: boolean;
  /** One level of groups is supported. */
  items?: readonly AvMenuItem[];
  routerLink?: string | any[] | UrlTree;
  queryParams?: Params;
  fragment?: string;
  url?: string;
  target?: string;
  command?: (event: AvMenuEvent) => void;
}
export interface AvMenuEvent {
  originalEvent: MouseEvent;
  item: AvMenuItem;
}
let nextMenuId = 0;

@Component({
  selector: 'av-menu',
  exportAs: 'avMenu',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink],
  templateUrl: './menu.html',
  styleUrl: './menu.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvMenu {
  readonly inputId = input('av-menu-' + nextMenuId++);
  readonly model = input<readonly AvMenuItem[]>([]);
  readonly popup = input(false);
  readonly ariaLabel = input('Menu');
  readonly ariaLabelledBy = input<string | null>(null);
  readonly onItemClick = output<AvMenuEvent>();
  readonly onShow = output<void>();
  readonly onHide = output<void>();
  private readonly shown = signal(false);
  readonly visible = computed(() => !this.popup() || this.shown());
  protected readonly itemTemplate = contentChild<TemplateRef<{ $implicit: AvMenuItem }>>('item');
  protected readonly groupTemplate =
    contentChild<TemplateRef<{ $implicit: AvMenuItem }>>('submenuheader');
  protected readonly startTemplate = contentChild<TemplateRef<unknown>>('start');
  protected readonly endTemplate = contentChild<TemplateRef<unknown>>('end');
  private readonly active = signal<AvMenuItem | null>(null);
  protected readonly enabled = computed(() =>
    this.model()
      .filter((item) => item.visible !== false)
      .flatMap((item) =>
        item.items
          ? item.items.filter((child) => !item.disabled && child.visible !== false)
          : [item],
      )
      .filter((item) => !item.separator && !item.disabled),
  );
  protected readonly tabItem = computed(() =>
    this.enabled().includes(this.active()!) ? this.active() : this.enabled()[0],
  );
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly document = inject(DOCUMENT);
  private trigger?: HTMLElement;
  private attributes?: (string | null)[];
  private cleanup?: () => void;
  private pendingFocus = false;
  private focused?: HTMLElement;
  private prefix = '';
  private typedAt = 0;
  constructor() {
    afterRenderEffect(() => {
      this.model();
      this.tabItem();
      const panel = this.panel()?.nativeElement;
      if (!panel) return;
      if (!this.popup() && this.shown()) this.hide();
      if (this.popup() && this.shown()) {
        if (panel.showPopover && !panel.matches(':popover-open')) panel.showPopover();
        this.positionPanel();
        if (this.pendingFocus) {
          this.pendingFocus = false;
          (
            panel.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ??
            panel.querySelector<HTMLElement>('[role="menu"]')
          )?.focus();
        }
      }
      if (
        this.focused &&
        (!this.focused.isConnected || this.focused.getAttribute('aria-disabled') === 'true') &&
        this.visible()
      ) {
        panel.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
      }
    });
    inject(DestroyRef).onDestroy(() => {
      this.hide();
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
    this.active.set(null);
    this.pendingFocus = true;
    this.shown.set(true);
    const outside = (e: Event) => {
      if (
        !this.panel()?.nativeElement.contains(e.target as Node) &&
        !this.trigger?.contains(e.target as Node)
      )
        this.hide();
    };
    const reposition = () => this.positionPanel();
    this.document.addEventListener('pointerdown', outside, true);
    this.document.addEventListener('focusin', outside, true);
    this.document.addEventListener('scroll', reposition, true);
    this.document.defaultView?.addEventListener('resize', reposition);
    this.cleanup = () => {
      this.document.removeEventListener('pointerdown', outside, true);
      this.document.removeEventListener('focusin', outside, true);
      this.document.removeEventListener('scroll', reposition, true);
      this.document.defaultView?.removeEventListener('resize', reposition);
    };
    this.onShow.emit();
  }
  hide(restoreFocus = false): void {
    if (!this.shown()) return;
    const panel = this.panel()?.nativeElement;
    if (panel?.hidePopover && panel.matches(':popover-open')) panel.hidePopover();
    this.shown.set(false);
    this.focused = undefined;
    this.cleanup?.();
    this.cleanup = undefined;
    const target = this.trigger;
    ['aria-haspopup', 'aria-controls', 'aria-expanded'].forEach((name, index) => {
      const value = this.attributes?.[index];
      if (value == null) target?.removeAttribute(name);
      else target?.setAttribute(name, value);
    });
    if (restoreFocus && target?.isConnected) target.focus();
    this.onHide.emit();
  }
  protected focus(item: AvMenuItem, event: FocusEvent): void {
    this.active.set(item);
    this.focused = event.target as HTMLElement;
  }
  protected leave(event: FocusEvent): void {
    if (event.relatedTarget && !this.panel()?.nativeElement.contains(event.relatedTarget as Node))
      this.focused = undefined;
  }
  protected activate(originalEvent: MouseEvent, item: AvMenuItem, disabled: boolean): void {
    if (disabled) {
      originalEvent.preventDefault();
      return;
    }
    if (this.popup()) this.hide(true);
    const event = { originalEvent, item };
    item.command?.(event);
    this.onItemClick.emit(event);
  }
  protected key(event: KeyboardEvent): void {
    const targets = Array.from(
      (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not([aria-disabled="true"])',
      ),
    );
    const current = this.document.activeElement as HTMLElement;
    const index = targets.indexOf(current);
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? targets.length - 1
            : (index + (event.key === 'ArrowDown' ? 1 : -1) + targets.length) % targets.length;
      targets[next]?.focus();
    } else if (event.key === 'Escape' && this.popup()) {
      event.preventDefault();
      event.stopPropagation();
      this.hide(true);
    } else if (event.key === 'Tab' && this.popup()) {
      this.hide(true);
    } else if ((event.key === 'Enter' || event.key === ' ') && index >= 0) {
      event.preventDefault();
      if (!event.repeat) current.click();
    } else if (event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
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
        ?.focus();
    }
  }
  private positionPanel(): void {
    const panel = this.panel()?.nativeElement;
    if (!panel || !this.shown()) return;
    if (!this.trigger?.isConnected) {
      this.hide();
      return;
    }
    const anchor = this.trigger.getBoundingClientRect();
    const rect = panel.getBoundingClientRect();
    const width = this.document.documentElement.clientWidth;
    const height = this.document.documentElement.clientHeight;
    panel.style.left = `${Math.max(8, Math.min(anchor.left, width - rect.width - 8))}px`;
    const top =
      anchor.bottom + 4 + rect.height <= height - 8
        ? anchor.bottom + 4
        : anchor.top - rect.height - 4;
    panel.style.top = `${Math.max(8, Math.min(top, height - rect.height - 8))}px`;
  }
}
