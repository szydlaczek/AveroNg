import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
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
} from '@angular/core';
import { AvDialog } from '../dialog/dialog';

@Component({
  selector: 'av-image',
  exportAs: 'avImage',
  standalone: true,
  imports: [NgTemplateOutlet, AvDialog],
  templateUrl: './image.html',
  styleUrl: './image.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvImage {
  readonly src = input('');
  readonly alt = input('');
  readonly width = input<string | number | null>(null);
  readonly height = input<string | number | null>(null);
  readonly srcSet = input<string | null>(null);
  readonly sizes = input<string | null>(null);
  readonly loading = input<'eager' | 'lazy'>('eager');
  readonly preview = input(false, { transform: booleanAttribute });
  readonly previewSrc = input<string | null>(null);
  readonly previewAlt = input<string | null>(null);
  readonly previewLabel = input('Preview image');
  readonly onShow = output<void>();
  readonly onHide = output<void>();
  readonly onImageError = output<Event>();
  protected readonly imageTemplate = contentChild<TemplateRef<unknown>>('image');
  protected readonly indicatorTemplate = contentChild<TemplateRef<unknown>>('indicator');
  protected readonly previewTemplate = contentChild<TemplateRef<unknown>>('preview');
  protected readonly visible = signal(false);
  protected readonly zoom = signal(1);
  protected readonly rotation = signal(0);
  protected readonly failed = signal(false);
  private readonly natural = signal({ width: 1000, height: 700 });
  private readonly viewport = signal({ width: 1000, height: 700 });
  private readonly destroyRef = inject(DestroyRef);
  protected readonly fit = computed(() => {
    const size = this.natural(),
      viewport = this.viewport();
    const ratio = Math.min(
      1,
      Math.max(1, viewport.width - 48) / size.width,
      Math.max(1, viewport.height - 120) / size.height,
    );
    return { width: size.width * ratio, height: size.height * ratio };
  });
  protected readonly canvas = computed(() => {
    const size = this.fit(),
      rotated = Math.abs(this.rotation() % 180) === 90;
    return {
      width: (rotated ? size.height : size.width) * this.zoom(),
      height: (rotated ? size.width : size.height) * this.zoom(),
    };
  });
  protected readonly transform = computed(
    () => `translate(-50%, -50%) rotate(${this.rotation()}deg) scale(${this.zoom()})`,
  );
  protected readonly percent = computed(() => Math.round(this.zoom() * 100));
  constructor() {
    afterNextRender(() => {
      const resize = () =>
        this.viewport.set({ width: window.innerWidth, height: window.innerHeight });
      resize();
      window.addEventListener('resize', resize);
      this.destroyRef.onDestroy(() => window.removeEventListener('resize', resize));
    });
  }
  open(): void {
    if (!this.preview() || this.visible()) return;
    this.reset();
    this.failed.set(false);
    this.visible.set(true);
  }
  close(): void {
    this.visible.set(false);
  }
  protected reset(): void {
    this.zoom.set(1);
    this.rotation.set(0);
  }
  protected scale(delta: number): void {
    this.zoom.update((value) =>
      Math.max(0.5, Math.min(3, Math.round((value + delta) * 100) / 100)),
    );
  }
  protected rotate(delta: number): void {
    this.rotation.update((value) => (value + delta) % 360);
  }
  protected loaded(event: Event): void {
    const image = event.target as HTMLImageElement;
    if (image.naturalWidth && image.naturalHeight)
      this.natural.set({ width: image.naturalWidth, height: image.naturalHeight });
    this.failed.set(false);
  }
  protected error(event: Event): void {
    this.failed.set(true);
    this.onImageError.emit(event);
  }
}
