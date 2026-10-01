import { TestBed } from '@angular/core/testing';
import type { ChartConfiguration, ChartData, Plugin } from 'chart.js';
import { AvChart } from './chart';

const state = vi.hoisted(() => ({ instances: [] as any[], fail: false }));
vi.mock('chart.js/auto', () => {
  class MockChart {
    ctx = {};
    data: ChartData;
    options: any;
    update = vi.fn();
    resize = vi.fn();
    clear = vi.fn();
    destroy = vi.fn();
    toBase64Image = vi.fn(() => 'data:image/png;base64,test');
    constructor(
      readonly canvas: HTMLCanvasElement,
      readonly config: ChartConfiguration,
    ) {
      if (state.fail) throw new Error('Chart failed');
      this.data = config.data;
      this.options = config.options;
      state.instances.push(this);
    }
    static getChart() {
      return undefined;
    }
  }
  return { default: MockChart };
});

const initial: ChartData = {
  labels: ['Q1', 'Q2'],
  datasets: [{ label: 'Revenue', data: [10, 20] }],
};
async function settle(fixture: ReturnType<typeof TestBed.createComponent<AvChart>>) {
  await fixture.whenStable();
  await vi.waitFor(() => expect(fixture.componentInstance.getChart()).toBeDefined());
  await fixture.whenStable();
}
async function setup() {
  const fixture = TestBed.createComponent(AvChart);
  fixture.componentRef.setInput('data', initial);
  await settle(fixture);
  return fixture;
}

describe('AvChart', () => {
  beforeEach(() => {
    state.instances.length = 0;
    state.fail = false;
  });
  it('creates after rendering with accessible canvas and responsive defaults', async () => {
    const fixture = TestBed.createComponent(AvChart),
      ready = vi.fn();
    fixture.componentInstance.onReady.subscribe(ready);
    fixture.componentRef.setInput('ariaLabel', 'Revenue');
    fixture.componentRef.setInput('ariaDescribedBy', 'revenue-table');
    await settle(fixture);
    const chart = state.instances[0],
      canvas = fixture.nativeElement.querySelector('canvas');
    expect(chart.config.type).toBe('bar');
    expect(chart.options.responsive).toBe(true);
    expect(chart.options.maintainAspectRatio).toBe(false);
    expect(canvas.getAttribute('role')).toBe('img');
    expect(canvas.getAttribute('aria-label')).toBe('Revenue');
    expect(canvas.getAttribute('aria-describedby')).toBe('revenue-table');
    expect(ready).toHaveBeenCalledTimes(1);
    fixture.componentRef.setInput('ariaLabelledBy', 'heading');
    await fixture.whenStable();
    expect(canvas.getAttribute('aria-label')).toBeNull();
    expect(canvas.getAttribute('aria-labelledby')).toBe('heading');
  });
  it('updates data/options without recreating the chart or mutating caller data', async () => {
    const fixture = await setup(),
      chart = state.instances[0];
    chart.data.datasets[0].data[0] = 999;
    expect(initial.datasets[0].data[0]).toBe(10);
    const data: ChartData = { ...initial, datasets: [{ label: 'Changed', data: [30, 40] }] };
    fixture.componentRef.setInput('data', data);
    fixture.componentRef.setInput('options', { animation: false });
    await fixture.whenStable();
    await vi.waitFor(() => expect(chart.update).toHaveBeenCalled());
    expect(chart.data.datasets[0].data).toEqual([30, 40]);
    expect(chart.options.animation).toBe(false);
    expect(state.instances.length).toBe(1);
    expect(chart.destroy).not.toHaveBeenCalled();
  });
  it('preserves callback functions and emits selected data point indexes', async () => {
    const fixture = TestBed.createComponent(AvChart),
      callback = vi.fn(),
      select = vi.fn();
    const options = { onClick: callback };
    fixture.componentRef.setInput('options', options);
    fixture.componentInstance.onDataSelect.subscribe(select);
    await settle(fixture);
    const chart = state.instances[0],
      originalEvent = { type: 'click' },
      element = { datasetIndex: 1, index: 2 };
    chart.options.onClick(originalEvent, [element], chart);
    expect(callback).toHaveBeenCalledWith(originalEvent, [element], chart);
    expect(select).toHaveBeenCalledWith({ originalEvent, element, datasetIndex: 1, index: 2 });
    expect(options.onClick).toBe(callback);
    chart.options.onClick(originalEvent, [], chart);
    expect(select).toHaveBeenCalledTimes(1);
  });
  it('recreates on type or plugin changes and retains plugin identity', async () => {
    const fixture = await setup(),
      first = state.instances[0];
    fixture.componentRef.setInput('type', 'pie');
    await fixture.whenStable();
    await vi.waitFor(() => expect(state.instances.length).toBe(2));
    expect(first.destroy).toHaveBeenCalledTimes(1);
    expect(state.instances[1].config.type).toBe('pie');
    const plugin: Plugin = { id: 'test-plugin', beforeDraw: vi.fn() };
    fixture.componentRef.setInput('plugins', [plugin]);
    await fixture.whenStable();
    await vi.waitFor(() => expect(state.instances.length).toBe(3));
    expect(state.instances[2].config.plugins[0]).toBe(plugin);
    expect(state.instances[1].destroy).toHaveBeenCalledTimes(1);
  });
  it('refreshes in-place changes and exposes rendering and export methods', async () => {
    const fixture = await setup(),
      component = fixture.componentInstance,
      chart = state.instances[0];
    component.refresh();
    await fixture.whenStable();
    await vi.waitFor(() => expect(chart.update).toHaveBeenCalled());
    component.resize();
    component.clear();
    component.update('none');
    expect(chart.resize).toHaveBeenCalled();
    expect(chart.clear).toHaveBeenCalledOnce();
    expect(chart.update).toHaveBeenCalledWith('none');
    expect(component.getBase64Image()).toBe('data:image/png;base64,test');
    expect(component.getCanvas()).toBe(chart.canvas);
    component.reinit();
    await fixture.whenStable();
    await vi.waitFor(() => expect(state.instances.length).toBe(2));
    expect(chart.destroy).toHaveBeenCalledOnce();
  });
  it('destroys the instance on unmount', async () => {
    const fixture = await setup(),
      chart = state.instances[0];
    fixture.destroy();
    expect(chart.destroy).toHaveBeenCalledOnce();
    expect(fixture.componentInstance.getChart()).toBeUndefined();
  });
  it('does not create a late instance after destruction during loading', async () => {
    const fixture = TestBed.createComponent(AvChart);
    fixture.detectChanges();
    fixture.destroy();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(state.instances.length).toBe(0);
  });
  it('reports rendering errors and can recover on refresh', async () => {
    state.fail = true;
    const fixture = TestBed.createComponent(AvChart),
      error = vi.fn();
    fixture.componentInstance.onError.subscribe(error);
    await fixture.whenStable();
    await vi.waitFor(() => expect(error).toHaveBeenCalledOnce());
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Unable to render',
    );
    state.fail = false;
    fixture.componentInstance.refresh();
    await settle(fixture);
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });
});
