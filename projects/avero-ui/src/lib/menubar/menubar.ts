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

export interface AvMenubarItem {
  label?: string;
  icon?: string;
  badge?: string | number;
  shortcut?: string;
  separator?: boolean;
  disabled?: boolean;
  visible?: boolean;
  items?: readonly AvMenubarItem[];
  routerLink?: string | any[] | UrlTree;
  queryParams?: Params;
  fragment?: string;
  url?: string;
  target?: string;
  command?: (event: AvMenubarEvent) => void;
}
export interface AvMenubarEvent {
  originalEvent: MouseEvent;
  item: AvMenubarItem;
}
let nextMenubarId = 0;

@Component({
  selector: 'av-menubar',
  exportAs: 'avMenubar',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink],
  templateUrl: './menubar.html',
  styleUrl: './menubar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvMenubar {
  readonly inputId = input('av-menubar-' + nextMenubarId++);
  readonly model = input<readonly AvMenubarItem[]>([]);
  readonly ariaLabel = input('Main navigation');
  readonly ariaLabelledBy = input<string | null>(null);
  readonly buttonLabel = input('Toggle navigation');
  readonly onItemClick = output<AvMenubarEvent>();
  protected readonly startTemplate = contentChild<TemplateRef<unknown>>('start');
  protected readonly endTemplate = contentChild<TemplateRef<unknown>>('end');
  protected readonly itemTemplate =
    contentChild<TemplateRef<{ $implicit: AvMenubarItem; root: boolean }>>('item');
  protected readonly expanded = signal<readonly string[]>([]);
  protected readonly mobile = signal(false);
  protected readonly mobileOpen = signal(false);
  private readonly activeRoot = signal('');
  protected readonly tabRoot = computed(() => {
    const roots = this.model()
      .map((item, index) => ({ item, path: String(index) }))
      .filter(({ item }) => item.visible !== false && !item.disabled && !item.separator);
    return roots.find(({ path }) => path === this.activeRoot())?.path ?? roots[0]?.path;
  });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private pendingFocus: { path: string; last: boolean } | null = null;
  private prefix = '';
  private typedAt = 0;

  constructor() {
    effect(() => {
      this.model();
      this.expanded.set([]);
    });
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const media = this.document.defaultView?.matchMedia?.('(max-width: 960px)');
      const resize = () => {
        this.mobile.set(media?.matches ?? false);
        this.close();
      };
      resize();
      const outside = (event: Event) => {
        if (!this.host.contains(event.target as Node)) this.close();
      };
      const scroll = (event: Event) => {
        if (!this.host.contains(event.target as Node)) this.close();
      };
      this.document.addEventListener('pointerdown', outside, true);
      this.document.addEventListener('focusin', outside, true);
      this.document.addEventListener('scroll', scroll, true);
      this.document.defaultView?.addEventListener('resize', resize);
      destroy.onDestroy(() => {
        this.document.removeEventListener('pointerdown', outside, true);
        this.document.removeEventListener('focusin', outside, true);
        this.document.removeEventListener('scroll', scroll, true);
        this.document.defaultView?.removeEventListener('resize', resize);
      });
    });
    afterRenderEffect(() => {
      this.expanded();
      this.mobileOpen();
      if (!this.mobile()) {
        this.host.querySelectorAll<HTMLElement>('.submenu').forEach((menu) => {
          const anchor = menu.parentElement?.querySelector<HTMLElement>(
            ':scope > [role="menuitem"]',
          );
          if (!anchor) return;
          const rect = anchor.getBoundingClientRect();
          const width = this.document.documentElement.clientWidth;
          const height = this.document.documentElement.clientHeight;
          const nested = menu.dataset['level'] !== '1';
          let left = nested ? rect.right : rect.left;
          if (left + menu.offsetWidth > width - 8)
            left = nested ? rect.left - menu.offsetWidth : width - menu.offsetWidth - 8;
          menu.style.left = `${Math.max(8, left)}px`;
          menu.style.top = `${Math.max(8, Math.min(nested ? rect.top : rect.bottom + 4, height - menu.offsetHeight - 8))}px`;
        });
      }
      if (this.pendingFocus) {
        const { path, last } = this.pendingFocus;
        const menu =
          path === ''
            ? this.rootMenu()
            : this.host.querySelector<HTMLElement>(`[data-menu="${path}"]`);
        const targets = this.targets(menu);
        targets[last ? targets.length - 1 : 0]?.focus();
        this.pendingFocus = null;
      }
    });
  }

  protected children(item: AvMenubarItem): boolean {
    return !!item.items?.some((child) => child.visible !== false && !child.separator);
  }
  protected toggleMobile(): void {
    if (this.mobileOpen()) this.close();
    else {
      this.mobileOpen.set(true);
      this.pendingFocus = { path: '', last: false };
    }
  }
  protected focusRoot(path: string): void {
    this.activeRoot.set(path.split('-')[0]);
  }
  protected activate(event: MouseEvent, item: AvMenubarItem, path: string, level: number): void {
    if (item.disabled) {
      event.preventDefault();
      return;
    }
    if (this.children(item)) {
      event.preventDefault();
      if (this.expanded()[level] === path) this.expanded.set(this.expanded().slice(0, level));
      else this.open(path, level);
      return;
    }
    const restore = this.mobile() && this.mobileOpen();
    if (restore) this.host.querySelector<HTMLElement>('.toggle')?.focus();
    else this.itemElement(path.split('-')[0])?.focus();
    this.close();
    const selection = { originalEvent: event, item };
    item.command?.(selection);
    this.onItemClick.emit(selection);
  }
  protected key(event: KeyboardEvent, item: AvMenubarItem, path: string, level: number): void {
    event.stopPropagation();
    const current = event.currentTarget as HTMLElement;
    const targets = this.targets(current.parentElement?.parentElement);
    const index = targets.indexOf(current);
    const horizontal = level === 0 && !this.mobile();
    const nextKey = horizontal ? 'ArrowRight' : 'ArrowDown';
    const previousKey = horizontal ? 'ArrowLeft' : 'ArrowUp';
    if ([nextKey, previousKey, 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? targets.length - 1
            : (index + (event.key === nextKey ? 1 : -1) + targets.length) % targets.length;
      const target = targets[next];
      const wasOpen = this.expanded().length > level;
      this.expanded.set(this.expanded().slice(0, level));
      target?.focus();
      if (horizontal && wasOpen && target?.getAttribute('aria-haspopup') === 'menu')
        this.open(target.dataset['path']!, level, false);
    } else if (
      (horizontal && ['ArrowDown', 'ArrowUp'].includes(event.key)) ||
      (!horizontal && event.key === 'ArrowRight' && this.children(item))
    ) {
      event.preventDefault();
      if (!item.disabled && this.children(item))
        this.open(path, level, true, event.key === 'ArrowUp');
    } else if ((event.key === 'ArrowLeft' || event.key === 'Escape') && level > 0) {
      event.preventDefault();
      this.itemElement(this.expanded()[level - 1])?.focus();
      this.expanded.set(this.expanded().slice(0, level - 1));
    } else if (event.key === 'ArrowRight' && level > 0 && !this.mobile()) {
      event.preventDefault();
      const roots = this.targets(this.rootMenu());
      const rootIndex = roots.findIndex((root) => root.dataset['path'] === path.split('-')[0]);
      const target = roots[(rootIndex + 1) % roots.length];
      this.expanded.set([]);
      target?.focus();
      if (target?.getAttribute('aria-haspopup') === 'menu') this.open(target.dataset['path']!, 0);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      if (this.mobileOpen()) this.host.querySelector<HTMLElement>('.toggle')?.focus();
      this.close();
    } else if (event.key === 'Tab') {
      // Restore a persistent tab stop before removing the focused submenu.
      if (this.mobileOpen()) this.host.querySelector<HTMLElement>('.toggle')?.focus();
      else this.itemElement(path.split('-')[0])?.focus();
      this.close();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) current.click();
    } else if (event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey) {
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
        ?.focus();
    }
  }
  private open(path: string, level: number, focus = true, last = false): void {
    this.expanded.set([...this.expanded().slice(0, level), path]);
    if (focus) this.pendingFocus = { path, last };
  }
  private close(): void {
    this.expanded.set([]);
    this.mobileOpen.set(false);
    this.pendingFocus = null;
  }
  private rootMenu(): HTMLElement | null {
    return this.host.querySelector('.root-menu');
  }
  private itemElement(path: string): HTMLElement | null {
    return this.host.querySelector(`[data-path="${path}"]`);
  }
  private targets(menu: HTMLElement | null | undefined): HTMLElement[] {
    return Array.from(
      menu?.querySelectorAll<HTMLElement>(
        ':scope > li > [role="menuitem"]:not([aria-disabled="true"])',
      ) ?? [],
    );
  }
}
