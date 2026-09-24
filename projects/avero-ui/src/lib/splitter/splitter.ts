import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  Directive,
  ElementRef,
  inject,
  input,
  model,
  output,
  TemplateRef,
} from '@angular/core';

export type AvSplitterLayout = 'horizontal' | 'vertical';
export interface AvSplitterResizeEvent {
  originalEvent: Event;
  sizes: number[];
}

@Directive({ selector: 'ng-template[avSplitterPanel]', standalone: true })
export class AvSplitterPanel {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

@Component({
  selector: 'av-splitter',
  standalone: true,
  imports: [NgTemplateOutlet],
  template: `@for (panel of panels(); track panel; let i = $index; let last = $last) {
    <div class="panel" [id]="inputId() + '-panel-' + i" [style.flex-grow]="sizes()[i]">
      <ng-container [ngTemplateOutlet]="panel" />
    </div>
    @if (!last) {
      <div
        class="gutter"
        role="separator"
        [attr.tabindex]="disabled() ? -1 : 0"
        [attr.aria-label]="separatorLabels()[i] || 'Resize panel ' + (i + 1)"
        [attr.aria-controls]="inputId() + '-panel-' + i"
        [attr.aria-orientation]="layout() === 'horizontal' ? 'vertical' : 'horizontal'"
        [attr.aria-valuemin]="minimums()[i]"
        [attr.aria-valuemax]="maximum(i)"
        [attr.aria-valuenow]="sizes()[i]"
        [attr.aria-disabled]="disabled()"
        [style.flex-basis.px]="gutter()"
        (keydown)="keydown(i, $event)"
        (pointerdown)="begin(i, $event)"
        (pointermove)="move($event)"
        (pointerup)="finish($event)"
        (pointercancel)="finish($event)"
        (lostpointercapture)="finish($event)"
      >
        <span class="handle" aria-hidden="true"></span>
      </div>
    }
  }`,
  styleUrl: './splitter.scss',
  host: { '[class.vertical]': "layout() === 'vertical'", '[class.disabled]': 'disabled()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvSplitter {
  readonly inputId = input.required<string>();
  readonly layout = input<AvSplitterLayout>('horizontal');
  readonly panelSizes = model<readonly number[]>([]);
  readonly minSizes = input<readonly number[]>([]);
  readonly gutterSize = input(10);
  readonly step = input(1);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly separatorLabels = input<readonly string[]>([]);
  readonly onResizeStart = output<AvSplitterResizeEvent>();
  readonly onResizeEnd = output<AvSplitterResizeEvent>();
  private readonly slots = contentChildren(AvSplitterPanel, { descendants: false });
  private readonly templates = contentChildren<TemplateRef<unknown>>('panel', {
    descendants: false,
  });
  protected readonly panels = computed(() =>
    this.slots().length ? this.slots().map((slot) => slot.template) : this.templates(),
  );
  protected readonly gutter = computed(() =>
    Number.isFinite(this.gutterSize()) ? Math.max(4, this.gutterSize()) : 10,
  );
  protected readonly minimums = computed(() => {
    const values = this.panels().map((_, i) =>
      Math.max(0, Math.min(100, this.finite(this.minSizes()[i], 0))),
    );
    const sum = values.reduce((a, b) => a + b, 0);
    return sum > 100 ? values.map((value) => (value * 100) / sum) : values;
  });
  protected readonly sizes = computed(() => {
    const values = this.panels().map((_, i) => Math.max(0, this.finite(this.panelSizes()[i], 1)));
    const sum = values.reduce((a, b) => a + b, 0);
    const normalized = values.map((value) => (sum ? (value * 100) / sum : 100 / values.length));
    const mins = this.minimums();
    const deficit = normalized.reduce((total, value, i) => total + Math.max(0, mins[i] - value), 0);
    const slack = normalized.reduce((total, value, i) => total + Math.max(0, value - mins[i]), 0);
    return normalized.map((value, i) =>
      value < mins[i] ? mins[i] : value - (slack ? (deficit * (value - mins[i])) / slack : 0),
    );
  });
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private drag: {
    pointer: number;
    index: number;
    position: number;
    extent: number;
    sizes: number[];
    layout: AvSplitterLayout;
    rtl: boolean;
    target: HTMLElement;
  } | null = null;
  private finite(value: number | undefined, fallback: number): number {
    return Number.isFinite(value) ? value! : fallback;
  }
  protected maximum(index: number): number {
    return this.sizes()[index] + this.sizes()[index + 1] - this.minimums()[index + 1];
  }
  private resize(index: number, value: number, source = this.sizes()): void {
    const sizes = [...source];
    const total = sizes[index] + sizes[index + 1];
    sizes[index] = Math.min(
      total - this.minimums()[index + 1],
      Math.max(this.minimums()[index], value),
    );
    sizes[index + 1] = total - sizes[index];
    this.panelSizes.set(sizes);
  }
  private rtl(): boolean {
    return (
      this.element.nativeElement.ownerDocument.defaultView?.getComputedStyle(
        this.element.nativeElement,
      ).direction === 'rtl'
    );
  }
  protected keydown(index: number, event: KeyboardEvent): void {
    if (this.disabled() || this.drag) return;
    const vertical = this.layout() === 'vertical';
    const previous = vertical ? 'ArrowUp' : 'ArrowLeft';
    const next = vertical ? 'ArrowDown' : 'ArrowRight';
    if (![previous, next, 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const increment = Math.max(0.1, this.finite(this.step(), 1));
    const delta = (event.key === next ? 1 : -1) * increment * (!vertical && this.rtl() ? -1 : 1);
    this.onResizeStart.emit({ originalEvent: event, sizes: [...this.sizes()] });
    this.resize(
      index,
      event.key === 'Home'
        ? this.minimums()[index]
        : event.key === 'End'
          ? this.maximum(index)
          : this.sizes()[index] + delta,
    );
    this.onResizeEnd.emit({ originalEvent: event, sizes: [...this.sizes()] });
  }
  protected begin(index: number, event: PointerEvent): void {
    if (this.disabled() || this.drag || event.button !== 0 || !event.isPrimary) return;
    const host = this.element.nativeElement;
    const vertical = this.layout() === 'vertical';
    const extent =
      (vertical ? host.clientHeight : host.clientWidth) -
      (this.panels().length - 1) * this.gutter();
    if (extent <= 0) return;
    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);
    target.focus();
    event.preventDefault();
    event.stopPropagation();
    this.drag = {
      pointer: event.pointerId,
      index,
      position: vertical ? event.clientY : event.clientX,
      extent,
      sizes: [...this.sizes()],
      layout: this.layout(),
      rtl: this.rtl(),
      target,
    };
    this.onResizeStart.emit({ originalEvent: event, sizes: [...this.sizes()] });
  }
  protected move(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || drag.pointer !== event.pointerId) return;
    if (
      this.disabled() ||
      drag.layout !== this.layout() ||
      drag.sizes.length !== this.panels().length
    ) {
      this.finish(event);
      return;
    }
    const position = drag.layout === 'vertical' ? event.clientY : event.clientX;
    const delta =
      ((position - drag.position) / drag.extent) *
      100 *
      (drag.layout === 'horizontal' && drag.rtl ? -1 : 1);
    this.resize(drag.index, drag.sizes[drag.index] + delta, drag.sizes);
  }
  protected finish(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || drag.pointer !== event.pointerId) return;
    this.drag = null;
    if (drag.target.hasPointerCapture(event.pointerId))
      drag.target.releasePointerCapture(event.pointerId);
    this.onResizeEnd.emit({ originalEvent: event, sizes: [...this.sizes()] });
  }
}
