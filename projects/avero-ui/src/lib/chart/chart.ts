import type { InputSignal } from '@angular/core';
import {
  afterRenderEffect,
  booleanAttribute,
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
import type {
  ActiveElement,
  Chart,
  ChartConfiguration,
  ChartData,
  ChartEvent,
  ChartOptions,
  ChartType,
  Plugin,
  UpdateMode,
} from 'chart.js';

export type AvChartType = ChartType;
export type AvChartData<T extends ChartType = ChartType> = ChartData<T>;
export type AvChartOptions<T extends ChartType = ChartType> = ChartOptions<T>;
export interface AvChartSelectEvent {
  originalEvent: ChartEvent;
  element: ActiveElement;
  datasetIndex: number;
  index: number;
}

/** Copy plain configuration values without losing callbacks, gradients or plugin instances. */
function copyConfig<T>(value: T, seen = new WeakMap<object, unknown>()): T {
  if (!value || typeof value !== 'object') return value;
  const prototype = Object.getPrototypeOf(value);
  if (!Array.isArray(value) && prototype !== Object.prototype && prototype !== null) return value;
  if (seen.has(value)) return seen.get(value) as T;
  const result: any = Array.isArray(value) ? [] : {};
  seen.set(value, result);
  for (const key of Object.keys(value)) result[key] = copyConfig((value as any)[key], seen);
  return result as T;
}

@Component({
  selector: 'av-chart',
  exportAs: 'avChart',
  standalone: true,
  templateUrl: './chart.html',
  styleUrl: './chart.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvChart {
  readonly type = input<ChartType>('bar');
  readonly data = input<ChartData>({ datasets: [] });
  readonly options: InputSignal<ChartOptions> = input<ChartOptions>({});
  readonly plugins: InputSignal<readonly Plugin[]> = input<readonly Plugin[]>([]);
  readonly responsive = input(true, { transform: booleanAttribute });
  readonly width = input<string>('100%');
  readonly height = input<string>('320px');
  readonly ariaLabel = input('Chart');
  readonly ariaLabelledBy = input<string | null>(null);
  readonly ariaDescribedBy = input<string | null>(null);
  readonly onDataSelect = output<AvChartSelectEvent>();
  readonly onReady = output<Chart>();
  readonly onError = output<unknown>();
  protected readonly error = signal(false);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly destroyRef = inject(DestroyRef);
  private readonly revision = signal(0);
  private instance?: Chart;
  private generation = 0;
  private renderedType?: ChartType;
  private renderedPlugins?: readonly Plugin[];

  constructor() {
    // Render callbacks never run during SSR; Chart.js and canvas are browser-only.
    afterRenderEffect(() => {
      this.revision();
      this.width();
      this.height();
      const snapshot = {
        type: this.type(),
        data: this.data(),
        options: this.options(),
        plugins: this.plugins(),
        responsive: this.responsive(),
      };
      const generation = ++this.generation;
      void this.renderChart(snapshot, generation);
    });
    this.destroyRef.onDestroy(() => {
      ++this.generation;
      this.instance?.destroy();
      this.instance = undefined;
    });
  }

  getChart(): Chart | undefined {
    return this.instance;
  }
  getCanvas(): HTMLCanvasElement {
    return this.canvas().nativeElement;
  }
  getBase64Image(type?: string, quality?: number): string | undefined {
    return this.instance?.toBase64Image(type, quality);
  }
  /** Refresh after an in-place edit; replacing data/options references updates automatically. */
  refresh(): void {
    this.revision.update((value) => value + 1);
  }
  reinit(): void {
    this.instance?.destroy();
    this.instance = undefined;
    this.refresh();
  }
  update(mode?: UpdateMode): void {
    this.instance?.update(mode);
  }
  resize(): void {
    this.instance?.resize();
  }
  clear(): void {
    this.instance?.clear();
  }

  private async renderChart(
    snapshot: {
      type: ChartType;
      data: ChartData;
      options: ChartOptions;
      plugins: readonly Plugin[];
      responsive: boolean;
    },
    generation: number,
  ): Promise<void> {
    let Constructor: typeof Chart | undefined;
    try {
      const { default: ChartConstructor } = await import('chart.js/auto');
      if (this.destroyRef.destroyed || generation !== this.generation) return;
      Constructor = ChartConstructor;
      const options = copyConfig(snapshot.options);
      const onClick = options.onClick;
      options.onClick = (event, elements, chart) => {
        onClick?.call(chart, event, elements, chart);
        const element = elements[0];
        if (element && !this.destroyRef.destroyed)
          this.onDataSelect.emit({
            originalEvent: event,
            element,
            datasetIndex: element.datasetIndex,
            index: element.index,
          });
      };
      const config: ChartConfiguration = {
        type: snapshot.type,
        data: copyConfig(snapshot.data),
        options: { maintainAspectRatio: false, ...options, responsive: snapshot.responsive },
        plugins: [...snapshot.plugins],
      };
      if (
        this.instance &&
        (this.renderedType !== snapshot.type || this.renderedPlugins !== snapshot.plugins)
      ) {
        this.instance.destroy();
        this.instance = undefined;
      }
      if (this.instance) {
        this.instance.data = config.data;
        this.instance.options = config.options!;
        this.instance.update();
        this.instance.resize();
      } else {
        this.instance = new ChartConstructor(this.canvas().nativeElement, config);
        if (!this.instance.ctx)
          throw new Error('A 2D canvas context is required to render the chart.');
        this.renderedType = snapshot.type;
        this.renderedPlugins = snapshot.plugins;
        this.onReady.emit(this.instance);
      }
      this.error.set(false);
    } catch (error) {
      if (this.destroyRef.destroyed || generation !== this.generation) return;
      // A failed Chart.js constructor may have registered an instance before throwing.
      (this.instance ?? Constructor?.getChart(this.canvas().nativeElement))?.destroy();
      this.instance = undefined;
      this.error.set(true);
      this.onError.emit(error);
    }
  }
}
