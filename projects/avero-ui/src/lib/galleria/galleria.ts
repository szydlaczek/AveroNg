import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  inject,
  Injector,
  input,
  model,
  signal,
  TemplateRef,
} from '@angular/core';
import { AvDialog } from '../dialog/dialog';

export type AvGalleriaPosition = 'top' | 'bottom' | 'left' | 'right';
export interface AvGalleriaResponsiveOptions {
  breakpoint: string;
  numVisible: number;
}

@Component({
  selector: 'av-galleria',
  exportAs: 'avGalleria',
  standalone: true,
  imports: [NgTemplateOutlet, AvDialog],
  templateUrl: './galleria.html',
  styleUrl: './galleria.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvGalleria<T = unknown> {
  readonly value = input<readonly T[]>([]);
  readonly activeIndex = model(0);
  readonly visible = model(false);
  readonly fullScreen = input(false, { transform: booleanAttribute });
  readonly numVisible = input(5);
  readonly responsiveOptions = input<readonly AvGalleriaResponsiveOptions[]>([]);
  readonly showThumbnails = input(true, { transform: booleanAttribute });
  readonly showItemNavigators = input(false, { transform: booleanAttribute });
  readonly showItemNavigatorsOnHover = input(false, { transform: booleanAttribute });
  readonly showIndicators = input(false, { transform: booleanAttribute });
  readonly changeItemOnIndicatorHover = input(false, { transform: booleanAttribute });
  readonly thumbnailsPosition = input<AvGalleriaPosition>('bottom');
  readonly indicatorsPosition = input<AvGalleriaPosition>('bottom');
  readonly circular = input(false, { transform: booleanAttribute });
  readonly autoPlay = input(false, { transform: booleanAttribute });
  readonly transitionInterval = input(4000);
  readonly ariaLabel = input('Image gallery');
  protected readonly itemTemplate =
    contentChild<TemplateRef<{ $implicit: T; index: number }>>('item');
  protected readonly thumbnailTemplate =
    contentChild<TemplateRef<{ $implicit: T; index: number }>>('thumbnail');
  protected readonly captionTemplate =
    contentChild<TemplateRef<{ $implicit: T; index: number }>>('caption');
  protected readonly indicatorTemplate =
    contentChild<TemplateRef<{ $implicit: number }>>('indicator');
  protected readonly width = signal<number | null>(null);
  protected readonly paused = signal(false);
  protected readonly hovered = signal(false);
  protected readonly focused = signal(false);
  private readonly reduced = signal(false);
  private readonly hidden = signal(false);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  protected readonly index = computed(() =>
    Math.max(
      0,
      Math.min(
        this.value().length - 1,
        Number.isFinite(this.activeIndex()) ? Math.floor(this.activeIndex()) : 0,
      ),
    ),
  );
  protected readonly context = computed(() => ({
    $implicit: this.value()[this.index()],
    index: this.index(),
  }));
  protected readonly count = computed(() => {
    const width = this.width();
    const option =
      width === null
        ? undefined
        : [...this.responsiveOptions()]
            .filter(
              (o) => /^\d+(\.\d+)?px$/.test(o.breakpoint) && width <= parseFloat(o.breakpoint),
            )
            .sort((a, b) => parseFloat(a.breakpoint) - parseFloat(b.breakpoint))[0];
    const count = option?.numVisible ?? this.numVisible();
    return Number.isFinite(count) ? Math.max(1, Math.floor(count)) : 1;
  });
  protected readonly thumbStart = computed(() =>
    Math.max(
      0,
      Math.min(this.index() - Math.floor(this.count() / 2), this.value().length - this.count()),
    ),
  );
  protected readonly playing = computed(
    () =>
      this.autoPlay() &&
      !this.paused() &&
      !this.hovered() &&
      !this.focused() &&
      !this.reduced() &&
      !this.hidden() &&
      (!this.fullScreen() || this.visible()) &&
      this.value().length > 1 &&
      (this.circular() || this.index() < this.value().length - 1),
  );

  constructor() {
    afterNextRender(() => {
      const resize = () => this.width.set(window.innerWidth);
      const visibility = () => this.hidden.set(document.hidden);
      const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const reduce = () => this.reduced.set(motion.matches);
      resize();
      visibility();
      reduce();
      window.addEventListener('resize', resize);
      document.addEventListener('visibilitychange', visibility);
      motion.addEventListener('change', reduce);
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('resize', resize);
        document.removeEventListener('visibilitychange', visibility);
        motion.removeEventListener('change', reduce);
      });
    });
    afterRenderEffect((cleanup) => {
      if (!this.playing()) return;
      const interval = this.transitionInterval();
      if (!Number.isFinite(interval) || interval <= 0) return;
      const timer = window.setInterval(() => this.move(1), Math.max(100, interval));
      cleanup(() => window.clearInterval(timer));
    });
  }
  protected select(index: number): void {
    if (!this.value().length) return;
    const next = Math.max(0, Math.min(this.value().length - 1, index));
    if (next !== this.index()) this.activeIndex.set(next);
  }
  protected move(delta: number): void {
    const length = this.value().length;
    if (!length) return;
    const next = this.index() + delta;
    this.select(this.circular() ? (next + length) % length : next);
  }
  protected key(event: KeyboardEvent, controls = false): void {
    if (!controls && event.target !== event.currentTarget) return;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key))
      return;
    event.preventDefault();
    if (event.key === 'Home') this.select(0);
    else if (event.key === 'End') this.select(this.value().length - 1);
    else this.move(event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1);
    if (controls) {
      const group = event.currentTarget as HTMLElement;
      afterNextRender(
        () => group.querySelector<HTMLElement>(`[data-index="${this.index()}"]`)?.focus(),
        { injector: this.injector },
      );
    }
  }
  protected blur(event: FocusEvent): void {
    if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null))
      this.focused.set(false);
  }
}
