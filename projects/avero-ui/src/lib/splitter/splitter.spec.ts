import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvSplitter, AvSplitterPanel, AvSplitterLayout, AvSplitterResizeEvent } from './splitter';

@Component({
  imports: [AvSplitter, AvSplitterPanel],
  template: `<av-splitter
    inputId="test"
    [(panelSizes)]="sizes"
    [minSizes]="mins()"
    [layout]="layout()"
    [disabled]="disabled()"
    [separatorLabels]="['Resize navigation']"
    (onResizeStart)="starts.push($event)"
    (onResizeEnd)="ends.push($event)"
  >
    <ng-template avSplitterPanel>A</ng-template><ng-template avSplitterPanel>B</ng-template
    ><ng-template avSplitterPanel>C</ng-template>
  </av-splitter>`,
})
class Host {
  readonly sizes = signal<readonly number[]>([30, 40, 30]);
  readonly mins = signal<readonly number[]>([10, 20, 10]);
  readonly layout = signal<AvSplitterLayout>('horizontal');
  readonly disabled = signal(false);
  readonly starts: AvSplitterResizeEvent[] = [];
  readonly ends: AvSplitterResizeEvent[] = [];
}

describe('AvSplitter', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const bars = root.querySelectorAll<HTMLElement>('[role="separator"]');
    const key = async (key: string, index = 0) => {
      bars[index].dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      );
      await fixture.whenStable();
    };
    return { fixture, root, bars, key, host: fixture.componentInstance };
  }
  it('links accessible separators and resizes only adjacent panels within limits', async () => {
    const { bars, key, host } = await setup();
    expect(bars).toHaveLength(2);
    expect(bars[0].getAttribute('aria-controls')).toBe('test-panel-0');
    expect(bars[0].getAttribute('aria-label')).toBe('Resize navigation');
    expect(bars[0].getAttribute('aria-orientation')).toBe('vertical');
    await key('ArrowRight');
    expect(host.sizes()).toEqual([31, 39, 30]);
    await key('Home');
    expect(host.sizes()).toEqual([10, 60, 30]);
    await key('End');
    expect(host.sizes()).toEqual([50, 20, 30]);
    expect(host.starts).toHaveLength(3);
    expect(host.ends[2].sizes).toEqual([50, 20, 30]);
  });
  it('uses vertical keys and blocks interaction while disabled', async () => {
    const { fixture, bars, key, host } = await setup();
    host.layout.set('vertical');
    await fixture.whenStable();
    expect(bars[0].getAttribute('aria-orientation')).toBe('horizontal');
    await key('ArrowRight');
    expect(host.starts).toHaveLength(0);
    await key('ArrowDown');
    expect(host.sizes()).toEqual([31, 39, 30]);
    host.disabled.set(true);
    await fixture.whenStable();
    await key('ArrowUp');
    expect(host.sizes()).toEqual([31, 39, 30]);
    expect(bars[0].tabIndex).toBe(-1);
    host.sizes.set([25, 45, 30]);
    await fixture.whenStable();
    expect(bars[0].getAttribute('aria-valuenow')).toBe('25');
  });
  it('normalizes invalid weights and impossible minimum totals without NaN', async () => {
    const { fixture, root, host } = await setup();
    host.sizes.set([NaN, -1, Infinity]);
    host.mins.set([80, 80, 40]);
    await fixture.whenStable();
    const values = Array.from(root.querySelectorAll<HTMLElement>('.panel')).map((el) =>
      Number(el.style.flexGrow),
    );
    expect(values[0]).toBeCloseTo(40);
    expect(values[1]).toBeCloseTo(40);
    expect(values[2]).toBeCloseTo(20);
    expect(values.reduce((a, b) => a + b, 0)).toBeCloseTo(100);
  });
  it('captures dragging, excludes gutters from percentages and ends only once', async () => {
    const { fixture, root, bars, host } = await setup();
    Object.defineProperty(root.querySelector('av-splitter'), 'clientWidth', { value: 1020 });
    let captured = false;
    bars[0].setPointerCapture = () => {
      captured = true;
    };
    bars[0].hasPointerCapture = () => captured;
    bars[0].releasePointerCapture = () => {
      captured = false;
    };
    const pointer = (type: string, x: number, id = 1) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.assign(event, { pointerId: id, clientX: x, clientY: 0, button: 0, isPrimary: true });
      bars[0].dispatchEvent(event);
    };
    pointer('pointerdown', 300);
    expect(captured).toBe(true);
    pointer('pointermove', 400, 2);
    expect(host.sizes()).toEqual([30, 40, 30]);
    pointer('pointermove', 400);
    await fixture.whenStable();
    expect(host.sizes()).toEqual([40, 30, 30]);
    pointer('pointermove', 2000);
    await fixture.whenStable();
    expect(host.sizes()).toEqual([50, 20, 30]);
    pointer('pointercancel', 2000);
    pointer('lostpointercapture', 2000);
    expect(captured).toBe(false);
    expect(host.starts).toHaveLength(1);
    expect(host.ends).toHaveLength(1);
    pointer('pointermove', 0);
    expect(host.sizes()).toEqual([50, 20, 30]);
  });
});
