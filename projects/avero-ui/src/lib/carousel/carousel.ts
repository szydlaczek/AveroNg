import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  inject,
  input,
  model,
  output,
  signal,
  TemplateRef,
} from '@angular/core';

export interface AvCarouselResponsiveOptions {
  breakpoint: string;
  numVisible: number;
  numScroll: number;
}
export interface AvCarouselPageEvent {
  page: number;
}

function positive(value: number): number {
  return Number.isFinite(value) ? Math.max(1, Math.floor(value)) : 1;
}

@Component({
  selector: 'av-carousel',
  exportAs: 'avCarousel',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './carousel.html',
  styleUrl: './carousel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvCarousel<T = unknown> {
  protected readonly Math = Math;
  readonly value = input<readonly T[]>([]);
  readonly numVisible = input(1);
  readonly numScroll = input(1);
  readonly circular = input(false, { transform: booleanAttribute });
  readonly autoplayInterval = input(0);
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  readonly verticalViewPortHeight = input('360px');
  readonly responsiveOptions = input<readonly AvCarouselResponsiveOptions[]>([]);
  readonly showNavigators = input(true, { transform: booleanAttribute });
  readonly showIndicators = input(true, { transform: booleanAttribute });
  readonly ariaLabel = input('Carousel');
  readonly page = model(0);
  readonly onPage = output<AvCarouselPageEvent>();
  protected readonly itemTemplate =
    contentChild<TemplateRef<{ $implicit: T; index: number }>>('item');
  protected readonly width = signal<number | null>(null);
  protected readonly hovered = signal(false);
  protected readonly focused = signal(false);
  protected readonly paused = signal(false);
  private readonly reducedMotion = signal(false);
  private readonly hidden = signal(false);
  private readonly destroyRef = inject(DestroyRef);
  protected pointer: { x: number; y: number } | null = null;
  protected readonly sizes = computed(() => {
    const width = this.width();
    const option =
      width === null
        ? undefined
        : [...this.responsiveOptions()]
            .filter(
              (entry) =>
                /^\d+(\.\d+)?px$/.test(entry.breakpoint) && width <= parseFloat(entry.breakpoint),
            )
            .sort((a, b) => parseFloat(a.breakpoint) - parseFloat(b.breakpoint))[0];
    const visible = positive(option?.numVisible ?? this.numVisible());
    return { visible, scroll: Math.min(visible, positive(option?.numScroll ?? this.numScroll())) };
  });
  protected readonly pages = computed(() =>
    Array.from(
      {
        length: this.value().length
          ? Math.ceil(
              Math.max(0, this.value().length - this.sizes().visible) / this.sizes().scroll,
            ) + 1
          : 0,
      },
      (_, i) => i,
    ),
  );
  protected readonly currentPage = computed(() =>
    Math.max(
      0,
      Math.min(this.pages().length - 1, Number.isFinite(this.page()) ? Math.floor(this.page()) : 0),
    ),
  );
  protected readonly start = computed(() =>
    Math.min(
      this.currentPage() * this.sizes().scroll,
      Math.max(0, this.value().length - this.sizes().visible),
    ),
  );
  protected readonly looping = computed(() => this.circular() || this.autoplayInterval() > 0);
  protected readonly playing = computed(
    () =>
      this.autoplayInterval() > 0 &&
      this.pages().length > 1 &&
      !this.hovered() &&
      !this.focused() &&
      !this.paused() &&
      !this.reducedMotion() &&
      !this.hidden(),
  );
  protected readonly transform = computed(() => {
    const offset = -((100 * this.start()) / this.sizes().visible);
    return this.orientation() === 'vertical' ? `translateY(${offset}%)` : `translateX(${offset}%)`;
  });

  constructor() {
    afterNextRender(() => {
      const resize = () => this.width.set(window.innerWidth);
      const visibility = () => this.hidden.set(document.hidden);
      const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const updateMotion = () => this.reducedMotion.set(motion.matches);
      resize();
      visibility();
      updateMotion();
      window.addEventListener('resize', resize);
      document.addEventListener('visibilitychange', visibility);
      motion.addEventListener('change', updateMotion);
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('resize', resize);
        document.removeEventListener('visibilitychange', visibility);
        motion.removeEventListener('change', updateMotion);
      });
    });
    afterRenderEffect((cleanup) => {
      if (!this.playing()) return;
      const interval = this.autoplayInterval();
      if (!Number.isFinite(interval)) return;
      const timer = window.setInterval(() => this.move(1), Math.max(100, interval));
      cleanup(() => window.clearInterval(timer));
    });
  }
  protected visible(index: number): boolean {
    return index >= this.start() && index < this.start() + this.sizes().visible;
  }
  protected go(page: number): void {
    if (!this.pages().length) return;
    const next = Math.max(0, Math.min(this.pages().length - 1, page));
    if (next === this.currentPage()) return;
    this.page.set(next);
    this.onPage.emit({ page: next });
  }
  protected move(direction: number): void {
    const count = this.pages().length;
    if (count < 2) return;
    const next = this.currentPage() + direction;
    this.go(this.looping() ? (next + count) % count : next);
  }
  protected key(event: KeyboardEvent): void {
    if (event.target !== event.currentTarget) return;
    const vertical = this.orientation() === 'vertical';
    if (event.key === (vertical ? 'ArrowDown' : 'ArrowRight')) {
      event.preventDefault();
      this.move(1);
    } else if (event.key === (vertical ? 'ArrowUp' : 'ArrowLeft')) {
      event.preventDefault();
      this.move(-1);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      this.go(event.key === 'Home' ? 0 : this.pages().length - 1);
    }
  }
  protected blur(event: FocusEvent): void {
    if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null))
      this.focused.set(false);
  }
  protected touchStart(event: TouchEvent): void {
    this.pointer =
      event.touches.length === 1
        ? { x: event.touches[0].clientX, y: event.touches[0].clientY }
        : null;
  }
  protected touchEnd(event: TouchEvent): void {
    if (!this.pointer || !event.changedTouches.length) return;
    const dx = this.pointer.x - event.changedTouches[0].clientX;
    const dy = this.pointer.y - event.changedTouches[0].clientY;
    this.pointer = null;
    const vertical = this.orientation() === 'vertical';
    const delta = vertical ? dy : dx;
    if (Math.abs(delta) > 40 && Math.abs(delta) > Math.abs(vertical ? dx : dy))
      this.move(delta > 0 ? 1 : -1);
  }
}
