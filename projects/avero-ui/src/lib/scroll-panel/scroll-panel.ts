import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

export interface AvScrollPanelEvent {
  originalEvent: Event;
  scrollTop: number;
  scrollLeft: number;
}
type Axis = 'x' | 'y';
interface Metrics {
  width: number;
  height: number;
  maxX: number;
  maxY: number;
  x: number;
  y: number;
  rtl: boolean;
}

@Component({
  selector: 'av-scroll-panel',
  standalone: true,
  template: `<div
      #viewport
      class="viewport"
      role="region"
      tabindex="0"
      [id]="inputId()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledBy()"
      (scroll)="scrolled($event)"
    >
      <div #content class="content"><ng-content /></div>
    </div>
    @for (axis of axes; track axis) {
      <div
        class="track"
        [class.horizontal]="axis === 'x'"
        [class.vertical]="axis === 'y'"
        [hidden]="maximum(axis) <= 0"
        (pointerdown)="trackClick(axis, $event)"
      >
        <div
          class="thumb"
          role="scrollbar"
          tabindex="0"
          [attr.aria-controls]="inputId()"
          [attr.aria-label]="axis === 'x' ? horizontalLabel() : verticalLabel()"
          [attr.aria-orientation]="axis === 'x' ? 'horizontal' : 'vertical'"
          aria-valuemin="0"
          [attr.aria-valuemax]="maximum(axis)"
          [attr.aria-valuenow]="position(axis)"
          [style.width.px]="axis === 'x' ? thumbSize(axis) : null"
          [style.height.px]="axis === 'y' ? thumbSize(axis) : null"
          [style.left.px]="axis === 'x' ? offset(axis) : null"
          [style.top.px]="axis === 'y' ? offset(axis) : null"
          (keydown)="keydown(axis, $event)"
          (pointerdown)="begin(axis, $event)"
          (pointermove)="move($event)"
          (pointerup)="finish($event)"
          (pointercancel)="finish($event)"
          (lostpointercapture)="finish($event)"
        ></div>
      </div>
    }`,
  styleUrl: './scroll-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvScrollPanel {
  readonly inputId = input.required<string>();
  readonly ariaLabel = input('Scrollable content');
  readonly ariaLabelledBy = input<string | null>(null);
  readonly horizontalLabel = input('Horizontal scroll');
  readonly verticalLabel = input('Vertical scroll');
  readonly step = input(40);
  readonly onScroll = output<AvScrollPanelEvent>();
  protected readonly axes: readonly Axis[] = ['x', 'y'];
  private readonly viewport = viewChild<ElementRef<HTMLElement>>('viewport');
  private readonly content = viewChild<ElementRef<HTMLElement>>('content');
  private readonly metrics = signal<Metrics>({
    width: 0,
    height: 0,
    maxX: 0,
    maxY: 0,
    x: 0,
    y: 0,
    rtl: false,
  });
  private drag: {
    axis: Axis;
    pointer: number;
    start: number;
    position: number;
    ratio: number;
    target: HTMLElement;
  } | null = null;
  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const viewport = this.viewport()!.nativeElement;
      const content = this.content()!.nativeElement;
      const resize = new ResizeObserver(() => this.refresh());
      resize.observe(viewport);
      resize.observe(content);
      const mutation = new MutationObserver(() => this.refresh());
      mutation.observe(content, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
      });
      content.addEventListener('load', this.loaded, true);
      this.refresh();
      destroy.onDestroy(() => {
        resize.disconnect();
        mutation.disconnect();
        content.removeEventListener('load', this.loaded, true);
        this.drag = null;
      });
    });
  }
  private readonly loaded = (): void => this.refresh();
  /** Recalculate after application-driven layout changes, including direction changes. */
  refresh(): void {
    const el = this.viewport()?.nativeElement;
    if (!el) return;
    const rtl = el.ownerDocument.defaultView?.getComputedStyle(el).direction === 'rtl';
    const maxX = Math.max(0, el.scrollWidth - el.clientWidth);
    const maxY = Math.max(0, el.scrollHeight - el.clientHeight);
    const next = {
      width: el.clientWidth,
      height: el.clientHeight,
      maxX,
      maxY,
      x: Math.min(maxX, Math.abs(el.scrollLeft)),
      y: Math.max(0, Math.min(maxY, el.scrollTop)),
      rtl,
    };
    const old = this.metrics();
    if (Object.keys(next).some((key) => next[key as keyof Metrics] !== old[key as keyof Metrics]))
      this.metrics.set(next);
  }
  /** Uses native pixel coordinates (negative left values in RTL). */
  scrollTo(options: ScrollToOptions): void {
    const el = this.viewport()?.nativeElement;
    if (!el) return;
    const reduced = el.ownerDocument.defaultView?.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    el.scrollTo({ ...options, behavior: reduced ? 'auto' : options.behavior });
    this.refresh();
  }
  protected maximum(axis: Axis): number {
    return axis === 'x' ? this.metrics().maxX : this.metrics().maxY;
  }
  protected position(axis: Axis): number {
    return axis === 'x' ? this.metrics().x : this.metrics().y;
  }
  private extent(axis: Axis): number {
    return axis === 'x' ? this.metrics().width : this.metrics().height;
  }
  protected thumbSize(axis: Axis): number {
    const extent = this.extent(axis);
    return Math.min(extent, Math.max(24, (extent * extent) / (extent + this.maximum(axis) || 1)));
  }
  protected offset(axis: Axis): number {
    const fraction = this.maximum(axis) ? this.position(axis) / this.maximum(axis) : 0;
    return (
      (axis === 'x' && this.metrics().rtl ? 1 - fraction : fraction) *
      (this.extent(axis) - this.thumbSize(axis))
    );
  }
  private setPosition(axis: Axis, value: number): void {
    const el = this.viewport()?.nativeElement;
    if (!el) return;
    const bounded = Math.max(0, Math.min(this.maximum(axis), value));
    if (axis === 'x') el.scrollLeft = this.metrics().rtl ? -bounded : bounded;
    else el.scrollTop = bounded;
    this.refresh();
  }
  protected scrolled(originalEvent: Event): void {
    this.refresh();
    const el = this.viewport()!.nativeElement;
    this.onScroll.emit({ originalEvent, scrollTop: el.scrollTop, scrollLeft: el.scrollLeft });
  }
  protected keydown(axis: Axis, event: KeyboardEvent): void {
    const previous = axis === 'x' ? 'ArrowLeft' : 'ArrowUp';
    const next = axis === 'x' ? 'ArrowRight' : 'ArrowDown';
    if (![previous, next, 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    this.refresh();
    const step = Number.isFinite(this.step()) ? Math.max(1, this.step()) : 40;
    const direction = axis === 'x' && this.metrics().rtl ? -1 : 1;
    const delta =
      event.key === 'PageDown'
        ? this.extent(axis)
        : event.key === 'PageUp'
          ? -this.extent(axis)
          : (event.key === next ? 1 : -1) * step * direction;
    this.setPosition(
      axis,
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? this.maximum(axis)
          : this.position(axis) + delta,
    );
  }
  protected trackClick(axis: Axis, event: PointerEvent): void {
    if (event.button !== 0 || event.target !== event.currentTarget) return;
    this.refresh();
    const track = event.currentTarget as HTMLElement;
    const rect = track.getBoundingClientRect();
    const click = axis === 'x' ? event.clientX - rect.left : event.clientY - rect.top;
    const direction =
      (click < this.offset(axis) ? -1 : 1) * (axis === 'x' && this.metrics().rtl ? -1 : 1);
    this.setPosition(axis, this.position(axis) + direction * this.extent(axis));
    track.querySelector<HTMLElement>('.thumb')?.focus();
    event.preventDefault();
  }
  protected begin(axis: Axis, event: PointerEvent): void {
    if (event.button !== 0 || !event.isPrimary || this.drag) return;
    this.refresh();
    const travel = this.extent(axis) - this.thumbSize(axis);
    if (travel <= 0) return;
    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);
    target.focus();
    this.drag = {
      axis,
      pointer: event.pointerId,
      start: axis === 'x' ? event.clientX : event.clientY,
      position: this.position(axis),
      ratio: (this.maximum(axis) / travel) * (axis === 'x' && this.metrics().rtl ? -1 : 1),
      target,
    };
    event.preventDefault();
    event.stopPropagation();
  }
  protected move(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || drag.pointer !== event.pointerId) return;
    this.setPosition(
      drag.axis,
      drag.position +
        ((drag.axis === 'x' ? event.clientX : event.clientY) - drag.start) * drag.ratio,
    );
  }
  protected finish(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || drag.pointer !== event.pointerId) return;
    this.drag = null;
    if (drag.target.hasPointerCapture(event.pointerId))
      drag.target.releasePointerCapture(event.pointerId);
  }
}
