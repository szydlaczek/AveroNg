import {
  ChangeDetectionStrategy,
  Component,
  contentChild,
  Directive,
  inject,
  input,
  TemplateRef,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
export type AvTimelineLayout = 'vertical' | 'horizontal';
export type AvTimelineAlign = 'left' | 'right' | 'top' | 'bottom' | 'alternate';
export interface AvTimelineContext<T> {
  $implicit: T;
  index: number;
  first: boolean;
  last: boolean;
}
@Directive({ selector: 'ng-template[avTimelineContent]', standalone: true })
export class AvTimelineContent<T> {
  readonly avTimelineContent = input.required<readonly T[]>();
  readonly template = inject<TemplateRef<AvTimelineContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(
    _directive: AvTimelineContent<T>,
    context: unknown,
  ): context is AvTimelineContext<T> {
    return true;
  }
}
@Directive({ selector: 'ng-template[avTimelineOpposite]', standalone: true })
export class AvTimelineOpposite<T> {
  readonly avTimelineOpposite = input.required<readonly T[]>();
  readonly template = inject<TemplateRef<AvTimelineContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(
    _directive: AvTimelineOpposite<T>,
    context: unknown,
  ): context is AvTimelineContext<T> {
    return true;
  }
}
@Directive({ selector: 'ng-template[avTimelineMarker]', standalone: true })
export class AvTimelineMarker<T> {
  readonly avTimelineMarker = input.required<readonly T[]>();
  readonly template = inject<TemplateRef<AvTimelineContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(
    _directive: AvTimelineMarker<T>,
    context: unknown,
  ): context is AvTimelineContext<T> {
    return true;
  }
}
@Component({
  selector: 'av-timeline',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './timeline.html',
  styleUrl: './timeline.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvTimeline<T> {
  readonly value = input<readonly T[]>([]);
  readonly label = input('Timeline');
  readonly layout = input<AvTimelineLayout>('vertical');
  readonly align = input<AvTimelineAlign>('left');
  readonly emptyMessage = input('No events yet.');
  readonly trackBy = input<(index: number, item: T) => unknown>((_index, item) => item);
  protected readonly content = contentChild<AvTimelineContent<T>>(AvTimelineContent);
  protected readonly opposite = contentChild<AvTimelineOpposite<T>>(AvTimelineOpposite);
  protected readonly marker = contentChild<AvTimelineMarker<T>>(AvTimelineMarker);
  protected flipped(index: number): boolean {
    return this.align() === 'alternate'
      ? index % 2 === 1
      : this.layout() === 'vertical'
        ? this.align() === 'right'
        : this.align() === 'top';
  }
}
