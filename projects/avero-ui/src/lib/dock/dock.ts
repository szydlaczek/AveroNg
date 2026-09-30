import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
} from '@angular/core';
import { Params, RouterLink, UrlTree } from '@angular/router';

export type AvDockPosition = 'bottom' | 'top' | 'left' | 'right';
export interface AvDockItem {
  /** Required accessible name, also displayed below the icon. */
  label: string;
  /** CSS class supplied by the application. */
  icon?: string;
  disabled?: boolean;
  visible?: boolean;
  routerLink?: string | any[] | UrlTree;
  queryParams?: Params;
  fragment?: string;
  url?: string;
  target?: string;
  command?: (event: AvDockEvent) => void;
}
export interface AvDockEvent {
  originalEvent: MouseEvent;
  item: AvDockItem;
}
export interface AvDockItemContext {
  $implicit: AvDockItem;
  index: number;
}

@Component({
  selector: 'av-dock',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink],
  templateUrl: './dock.html',
  styleUrl: './dock.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-position]': 'position()', '[class.no-magnification]': '!magnification()' },
})
export class AvDock {
  readonly model = input<readonly AvDockItem[]>([]);
  readonly position = input<AvDockPosition>('bottom');
  readonly magnification = input(true);
  readonly ariaLabel = input('Dock');
  readonly ariaLabelledBy = input<string | null>(null);
  readonly onItemClick = output<AvDockEvent>();
  protected readonly itemTemplate = contentChild<TemplateRef<AvDockItemContext>>('item');
  protected readonly items = computed(() => this.model().filter((item) => item.visible !== false));
  protected readonly vertical = computed(
    () => this.position() === 'left' || this.position() === 'right',
  );
  private readonly active = signal<AvDockItem | null>(null);
  protected readonly tabItem = computed(() => {
    const items = this.items();
    const active = this.active();
    return active && items.includes(active) && !active.disabled
      ? active
      : items.find((item) => !item.disabled);
  });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);
  private focusedElement: HTMLElement | null = null;

  constructor() {
    afterRenderEffect(() => {
      this.tabItem();
      // Recover focus when a focused item is removed or becomes disabled.
      if (
        this.focusedElement &&
        (!this.focusedElement.isConnected ||
          this.focusedElement.getAttribute('aria-disabled') === 'true')
      ) {
        const target = this.host.nativeElement.querySelector<HTMLElement>('[tabindex="0"]');
        target?.focus();
        this.focusedElement = target;
      }
    });
  }
  protected focus(item: AvDockItem, event: FocusEvent): void {
    this.active.set(item);
    this.focusedElement = event.target as HTMLElement;
  }
  protected leave(event: FocusEvent): void {
    if (event.relatedTarget && !this.host.nativeElement.contains(event.relatedTarget as Node))
      this.focusedElement = null;
  }
  protected activate(originalEvent: MouseEvent, item: AvDockItem): void {
    if (item.disabled) {
      originalEvent.preventDefault();
      return;
    }
    const event = { originalEvent, item };
    item.command?.(event);
    this.onItemClick.emit(event);
  }
  protected key(event: KeyboardEvent): void {
    const targets = Array.from(
      this.host.nativeElement.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not([aria-disabled="true"])',
      ),
    );
    const current = this.document.activeElement as HTMLElement;
    const index = targets.indexOf(current);
    const nextKey = this.vertical() ? 'ArrowDown' : 'ArrowRight';
    const previousKey = this.vertical() ? 'ArrowUp' : 'ArrowLeft';
    if ([nextKey, previousKey, 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? targets.length - 1
            : (index + (event.key === nextKey ? 1 : -1) + targets.length) % targets.length;
      targets[next]?.focus();
    } else if ((event.key === ' ' || event.key === 'Enter') && index >= 0) {
      event.preventDefault();
      if (!event.repeat) current.click();
    }
  }
}
