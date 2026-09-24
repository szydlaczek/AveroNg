import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AvScrollPanel } from './scroll-panel';

describe('AvScrollPanel', () => {
  let resizeCallback: () => void;
  let disconnected: boolean;
  beforeEach(() => {
    disconnected = false;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resizeCallback = callback;
        }
        observe() {}
        disconnect() {
          disconnected = true;
        }
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());
  async function setup() {
    const fixture = TestBed.createComponent(AvScrollPanel);
    fixture.componentRef.setInput('inputId', 'scroll-test');
    fixture.componentRef.setInput('ariaLabel', 'Notes');
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const viewport = root.querySelector<HTMLElement>('.viewport')!;
    for (const [key, value] of Object.entries({
      clientWidth: 200,
      clientHeight: 100,
      scrollWidth: 600,
      scrollHeight: 500,
    })) {
      Object.defineProperty(viewport, key, { configurable: true, value });
    }
    fixture.componentInstance.refresh();
    await fixture.whenStable();
    const bar = (axis: string) => root.querySelector<HTMLElement>(`[aria-orientation="${axis}"]`)!;
    const key = async (axis: string, key: string) => {
      bar(axis).dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      );
      await fixture.whenStable();
    };
    return { fixture, root, viewport, bar, key };
  }
  it('exposes scroll ranges and clamps keyboard movement independently on each axis', async () => {
    const { viewport, bar, key } = await setup();
    expect(viewport.getAttribute('aria-label')).toBe('Notes');
    expect(bar('vertical').getAttribute('aria-controls')).toBe(viewport.id);
    expect(bar('vertical').getAttribute('aria-valuemax')).toBe('400');
    await key('vertical', 'ArrowDown');
    expect(viewport.scrollTop).toBe(40);
    await key('vertical', 'PageDown');
    expect(viewport.scrollTop).toBe(140);
    await key('vertical', 'End');
    expect(viewport.scrollTop).toBe(400);
    await key('vertical', 'ArrowDown');
    expect(viewport.scrollTop).toBe(400);
    await key('horizontal', 'ArrowRight');
    expect(viewport.scrollLeft).toBe(40);
    await key('vertical', 'Home');
    expect(viewport.scrollTop).toBe(0);
    expect(viewport.scrollLeft).toBe(40);
  });
  it('updates geometry after resizing, hides unnecessary tracks and cleans up observers', async () => {
    const { fixture, root, viewport } = await setup();
    Object.defineProperty(viewport, 'scrollHeight', { configurable: true, value: 100 });
    resizeCallback();
    await fixture.whenStable();
    expect(root.querySelector<HTMLElement>('.vertical')!.hidden).toBe(true);
    expect(root.querySelector<HTMLElement>('.horizontal')!.hidden).toBe(false);
    fixture.destroy();
    expect(disconnected).toBe(true);
  });
  it('supports RTL direction and emits native scroll coordinates', async () => {
    const { fixture, viewport, key } = await setup();
    viewport.style.direction = 'rtl';
    fixture.componentInstance.refresh();
    await key('horizontal', 'ArrowLeft');
    expect(viewport.scrollLeft).toBe(-40);
    const events: number[] = [];
    fixture.componentInstance.onScroll.subscribe((event) => events.push(event.scrollLeft));
    viewport.dispatchEvent(new Event('scroll'));
    expect(events).toEqual([-40]);
    await key('horizontal', 'ArrowRight');
    expect(viewport.scrollLeft).toBeCloseTo(0);
  });
  it('drags with pointer capture and stops after cancellation', async () => {
    const { viewport, bar } = await setup();
    const thumb = bar('vertical');
    let captured = false;
    thumb.setPointerCapture = () => {
      captured = true;
    };
    thumb.hasPointerCapture = () => captured;
    thumb.releasePointerCapture = () => {
      captured = false;
    };
    const pointer = (type: string, y: number, pointerId = 1) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.assign(event, { pointerId, clientY: y, clientX: 0, button: 0, isPrimary: true });
      thumb.dispatchEvent(event);
    };
    pointer('pointerdown', 0);
    expect(captured).toBe(true);
    pointer('pointermove', 38, 2);
    expect(viewport.scrollTop).toBe(0);
    pointer('pointermove', 38);
    expect(viewport.scrollTop).toBeCloseTo(200);
    pointer('pointercancel', 38);
    expect(captured).toBe(false);
    pointer('pointermove', 76);
    expect(viewport.scrollTop).toBeCloseTo(200);
  });
});
