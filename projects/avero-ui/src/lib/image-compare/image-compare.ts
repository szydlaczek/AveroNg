import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  input,
  model,
  output,
  TemplateRef,
} from '@angular/core';

export interface AvImageCompareChangeEvent {
  value: number;
  originalEvent: Event;
}

@Component({
  selector: 'av-image-compare',
  exportAs: 'avImageCompare',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './image-compare.html',
  styleUrl: './image-compare.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvImageCompare {
  /** Percentage of the left image revealed. */
  readonly value = model(50);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input('Compare images');
  readonly ariaLabelledBy = input<string | null>(null);
  readonly ariaDescribedBy = input<string | null>(null);
  readonly leftLabel = input('Before');
  readonly rightLabel = input('After');
  readonly aspectRatio = input('16 / 9');
  readonly onChange = output<AvImageCompareChangeEvent>();
  readonly onSlideEnd = output<AvImageCompareChangeEvent>();
  protected readonly leftTemplate = contentChild<TemplateRef<unknown>>('left');
  protected readonly rightTemplate = contentChild<TemplateRef<unknown>>('right');
  protected readonly position = computed(() =>
    Number.isFinite(this.value()) ? Math.max(0, Math.min(100, Math.round(this.value()))) : 50,
  );
  protected readonly valueText = computed(
    () => `${this.leftLabel()} ${this.position()}%, ${this.rightLabel()} ${100 - this.position()}%`,
  );
  protected change(event: Event): void {
    if (this.disabled()) return;
    this.set((event.target as HTMLInputElement).valueAsNumber, event);
  }
  protected finish(event: Event): void {
    if (this.disabled()) return;
    this.change(event);
    this.onSlideEnd.emit({ value: this.position(), originalEvent: event });
  }
  protected key(event: KeyboardEvent): void {
    if (this.disabled()) return;
    const changes: Record<string, number> = {
      ArrowLeft: -1,
      ArrowUp: -1,
      ArrowRight: 1,
      ArrowDown: 1,
      PageUp: 10,
      PageDown: -10,
    };
    if (!(event.key in changes) && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    this.set(
      event.key === 'Home' ? 0 : event.key === 'End' ? 100 : this.position() + changes[event.key],
      event,
    );
    this.onSlideEnd.emit({ value: this.position(), originalEvent: event });
  }
  private set(value: number, originalEvent: Event): void {
    if (!Number.isFinite(value)) return;
    const next = Math.max(0, Math.min(100, Math.round(value)));
    if (next === this.position()) return;
    this.value.set(next);
    this.onChange.emit({ value: next, originalEvent });
  }
}
