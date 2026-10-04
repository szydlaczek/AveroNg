import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AvCarousel } from './carousel';

describe('AvCarousel', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: false, addEventListener() {}, removeEventListener() {} })),
    );
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  async function setup() {
    const fixture = TestBed.createComponent(AvCarousel);
    fixture.componentRef.setInput('value', ['A', 'B', 'C', 'D', 'E', 'F', 'G']);
    fixture.componentRef.setInput('numVisible', 3);
    fixture.componentRef.setInput('numScroll', 3);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const events: number[] = [];
    fixture.componentInstance.onPage.subscribe((event) => events.push(event.page));
    const click = async (label: string) => {
      root.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!.click();
      await fixture.whenStable();
    };
    const visible = () =>
      [...root.querySelectorAll('.slide[aria-hidden="false"]')].map((el) => el.textContent?.trim());
    return { fixture, root, events, click, visible };
  }
  it('bounds navigation, shows the final partial group and makes hidden slides inert', async () => {
    const { root, events, click, visible } = await setup();
    expect(visible()).toEqual(['A', 'B', 'C']);
    expect(root.querySelector<HTMLButtonElement>('[aria-label="Previous page"]')!.disabled).toBe(
      true,
    );
    await click('Next page');
    expect(visible()).toEqual(['D', 'E', 'F']);
    await click('Next page');
    expect(visible()).toEqual(['E', 'F', 'G']);
    expect((root.querySelector('.slide') as HTMLElement).inert).toBe(true);
    await click('Next page');
    expect(events).toEqual([1, 2]);
  });
  it('loops and supports keyboard navigation without intercepting child controls', async () => {
    const { fixture, root, click, visible } = await setup();
    fixture.componentRef.setInput('circular', true);
    await fixture.whenStable();
    await click('Previous page');
    expect(visible()).toEqual(['E', 'F', 'G']);
    await click('Next page');
    const viewport = root.querySelector('.viewport')!;
    viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    await fixture.whenStable();
    expect(visible()).toEqual(['E', 'F', 'G']);
    root
      .querySelector('.slide')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    await fixture.whenStable();
    expect(visible()).toEqual(['E', 'F', 'G']);
  });
  it('adapts at the smallest breakpoint and safely clamps after data changes', async () => {
    const { fixture, visible, root } = await setup();
    fixture.componentRef.setInput('responsiveOptions', [
      { breakpoint: '1200px', numVisible: 2, numScroll: 2 },
      { breakpoint: '700px', numVisible: 1, numScroll: 1 },
    ]);
    vi.stubGlobal('innerWidth', 600);
    window.dispatchEvent(new Event('resize'));
    await fixture.whenStable();
    expect(visible()).toEqual(['A']);
    fixture.componentRef.setInput('page', 50);
    await fixture.whenStable();
    expect(visible()).toEqual(['G']);
    fixture.componentRef.setInput('value', []);
    await fixture.whenStable();
    expect(root.textContent).toContain('No items to display');
    expect(root.querySelectorAll('.indicator')).toHaveLength(0);
  });
  it('autoplays, pauses on hover and cleans its timer on destruction', async () => {
    const { fixture, root } = await setup();
    vi.useFakeTimers();
    fixture.componentRef.setInput('autoplayInterval', 1000);
    fixture.detectChanges();
    TestBed.tick();
    vi.advanceTimersByTime(1000);
    expect(fixture.componentInstance.page()).toBe(1);
    root.querySelector('.carousel')!.dispatchEvent(new Event('mouseenter'));
    fixture.detectChanges();
    TestBed.tick();
    vi.advanceTimersByTime(2000);
    expect(fixture.componentInstance.page()).toBe(1);
    fixture.destroy();
    vi.advanceTimersByTime(2000);
    expect(fixture.componentInstance.page()).toBe(1);
  });
});
