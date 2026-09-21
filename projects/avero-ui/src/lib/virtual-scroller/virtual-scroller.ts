import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

export type AvVirtualScrollerOrientation = 'vertical' | 'horizontal';
/** Zero-based range; last is exclusive, including the render buffer. */
export interface AvVirtualScrollerRange {
  first: number;
  last: number;
}
export interface AvVirtualScrollerContext<T> {
  $implicit: T | undefined;
  index: number;
  first: boolean;
  last: boolean;
  even: boolean;
  odd: boolean;
}
@Directive({ selector: 'ng-template[avVirtualScrollerItem]', standalone: true })
export class AvVirtualScrollerItem<T> {
  readonly avVirtualScrollerItem = input.required<readonly (T | undefined)[]>();
  readonly template = inject<TemplateRef<AvVirtualScrollerContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(
    _directive: AvVirtualScrollerItem<T>,
    context: unknown,
  ): context is AvVirtualScrollerContext<T> {
    return true;
  }
}
@Directive({ selector: 'ng-template[avVirtualScrollerLoader]', standalone: true })
export class AvVirtualScrollerLoader {
  readonly template = inject<TemplateRef<AvVirtualScrollerContext<unknown>>>(TemplateRef);
  static ngTemplateContextGuard(
    _directive: AvVirtualScrollerLoader,
    context: unknown,
  ): context is AvVirtualScrollerContext<unknown> {
    return true;
  }
}

@Component({
  selector: 'av-virtual-scroller',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './virtual-scroller.html',
  styleUrl: './virtual-scroller.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvVirtualScroller<T> {
  readonly items = input<readonly (T | undefined)[]>([]);
  /** Fixed row height or column width in pixels. Variable sizes are not supported. */
  readonly itemSize = input(48);
  readonly orientation = input<AvVirtualScrollerOrientation>('vertical');
  readonly scrollHeight = input('320px');
  readonly scrollWidth = input('100%');
  readonly buffer = input(3);
  readonly lazy = input(false);
  /** In lazy mode items are indexed by their absolute position, not by page. */
  readonly totalRecords = input<number | null>(null);
  readonly loading = input(false);
  readonly label = input('Scrollable items');
  readonly emptyMessage = input('No items found.');
  readonly trackBy = input<(index: number, item: T | undefined) => unknown>((index) => index);
  readonly onLazyLoad = output<AvVirtualScrollerRange>();
  readonly onScrollIndexChange = output<AvVirtualScrollerRange>();

  protected readonly itemTemplate = contentChild<AvVirtualScrollerItem<T>>(AvVirtualScrollerItem);
  protected readonly loaderTemplate = contentChild(AvVirtualScrollerLoader);
  private readonly viewport = viewChild<ElementRef<HTMLElement>>('viewport');
  private readonly destroyRef = inject(DestroyRef);
  private readonly offset = signal(0);
  private readonly extent = signal(0);
  protected readonly horizontal = computed(() => this.orientation() === 'horizontal');
  protected readonly size = computed(() => this.positive(this.itemSize(), 48));
  protected readonly count = computed(() =>
    this.lazy()
      ? this.nonnegative(this.totalRecords() ?? this.items().length)
      : this.items().length,
  );
  protected readonly totalSize = computed(() => this.count() * this.size());
  protected readonly range = computed<AvVirtualScrollerRange>(() => {
    const count = this.count();
    const extent = this.extent();
    if (!count || !extent) return { first: 0, last: 0 };
    const offset = Math.min(this.offset(), Math.max(0, this.totalSize() - extent));
    const buffer = this.nonnegative(this.buffer());
    return {
      first: Math.max(0, Math.floor(offset / this.size()) - buffer),
      last: Math.min(count, Math.ceil((offset + extent) / this.size()) + buffer),
    };
  });
  protected readonly translation = computed(() => {
    const offset = this.range().first * this.size();
    return this.horizontal() ? `translateX(${offset}px)` : `translateY(${offset}px)`;
  });
  protected readonly visible = computed(() => {
    const { first, last } = this.range();
    const items = this.items();
    return Array.from({ length: last - first }, (_, i) => {
      const index = first + i;
      return {
        $implicit: items[index],
        index,
        first: index === 0,
        last: index === this.count() - 1,
        even: index % 2 === 0,
        odd: index % 2 !== 0,
      };
    });
  });

  constructor() {
    afterNextRender(() => {
      const element = this.viewport()?.nativeElement;
      if (element && typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(() => this.measure());
        observer.observe(element);
        this.destroyRef.onDestroy(() => observer.disconnect());
      }
    });
    let previousOrientation = this.orientation();
    afterRenderEffect(() => {
      const orientation = this.orientation();
      this.scrollHeight();
      this.scrollWidth();
      this.totalSize();
      untracked(() => {
        if (orientation !== previousOrientation) {
          const element = this.viewport()?.nativeElement;
          if (element) {
            element.scrollTop = 0;
            element.scrollLeft = 0;
          }
          this.offset.set(0);
          previousOrientation = orientation;
        }
        this.measure();
      });
    });
    let lastRange = '';
    let lastLazyRange = '';
    afterRenderEffect(() => {
      const range = this.range();
      const lazy = this.lazy();
      const key = `${this.orientation()}:${this.count()}:${range.first}:${range.last}`;
      untracked(() => {
        if (key !== lastRange) {
          lastRange = key;
          this.onScrollIndexChange.emit(range);
        }
        if (!lazy) lastLazyRange = '';
        else if (range.last > range.first && key !== lastLazyRange) {
          lastLazyRange = key;
          this.onLazyLoad.emit(range);
        }
      });
    });
  }

  /** Scroll so index starts the viewport, clamped at the end of the collection. */
  scrollToIndex(index: number): void {
    const element = this.viewport()?.nativeElement;
    if (!element) return;
    const offset = Math.min(
      this.nonnegative(index) * this.size(),
      Math.max(0, this.totalSize() - this.extent()),
    );
    if (this.horizontal()) element.scrollLeft = offset;
    else element.scrollTop = offset;
    this.offset.set(offset);
  }

  protected onScroll(): void {
    this.measure();
  }

  private measure(): void {
    const element = this.viewport()?.nativeElement;
    if (!element) return;
    const extent = this.horizontal() ? element.clientWidth : element.clientHeight;
    this.extent.set(extent);
    const current = this.horizontal() ? element.scrollLeft : element.scrollTop;
    const clamped = Math.max(0, Math.min(current, this.totalSize() - extent));
    if (current !== clamped) {
      if (this.horizontal()) element.scrollLeft = clamped;
      else element.scrollTop = clamped;
    }
    this.offset.set(clamped);
  }
  private positive(value: number, fallback: number): number {
    return Number.isFinite(value) && value > 0 ? value : fallback;
  }
  private nonnegative(value: number): number {
    return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  }
}
