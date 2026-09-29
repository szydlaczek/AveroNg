import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvTooltip } from './tooltip';

@Component({
  imports: [AvTooltip],
  template: `<button
      [avTooltip]="text()"
      aria-describedby="existing"
      [tooltipDisabled]="disabled()"
      [showDelay]="delay()"
      [hideDelay]="hideDelay()"
      [autoHide]="autoHide()"
      [tooltipEvent]="mode()"
    >
      Trigger
    </button>
    <button [avTooltip]="custom">Template</button
    ><ng-template #custom><strong>Custom hint</strong></ng-template>`,
})
class Host {
  text = signal('Helpful hint');
  disabled = signal(false);
  delay = signal(0);
  hideDelay = signal(0);
  autoHide = signal(true);
  mode = signal<'hover' | 'focus'>('hover');
  tooltip = viewChild.required(AvTooltip);
}

describe('AvTooltip', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [Host] }));
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const trigger = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    return { fixture, host: fixture.componentInstance, trigger };
  }
  const tip = () => document.querySelector<HTMLElement>('[role="tooltip"]');

  it('shows on hover without moving focus and preserves existing descriptions', async () => {
    const { trigger } = await setup();
    const active = document.activeElement;
    trigger.dispatchEvent(new MouseEvent('mouseenter'));
    expect(tip()?.textContent).toContain('Helpful hint');
    expect(document.activeElement).toBe(active);
    expect(trigger.getAttribute('aria-describedby')).toBe(`existing ${tip()!.id}`);
    trigger.dispatchEvent(new MouseEvent('mouseleave'));
    expect(tip()).toBeNull();
    expect(trigger.getAttribute('aria-describedby')).toBe('existing');
  });

  it('supports focus-only mode and Escape without blurring the trigger', async () => {
    const { fixture, trigger, host } = await setup();
    host.mode.set('focus');
    await fixture.whenStable();
    trigger.dispatchEvent(new MouseEvent('mouseenter'));
    expect(tip()).toBeNull();
    trigger.focus();
    expect(tip()).not.toBeNull();
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(tip()).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('cancels delayed shows on leave and Escape and applies hide delay', async () => {
    const { fixture, trigger, host } = await setup();
    host.delay.set(100);
    host.hideDelay.set(200);
    await fixture.whenStable();
    vi.useFakeTimers();
    trigger.dispatchEvent(new MouseEvent('mouseenter'));
    vi.advanceTimersByTime(99);
    expect(tip()).toBeNull();
    trigger.dispatchEvent(new MouseEvent('mouseleave'));
    vi.advanceTimersByTime(300);
    expect(tip()).toBeNull();
    trigger.dispatchEvent(new MouseEvent('mouseenter'));
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    vi.advanceTimersByTime(100);
    expect(tip()).toBeNull();
    trigger.dispatchEvent(new MouseEvent('mouseenter'));
    vi.advanceTimersByTime(100);
    expect(tip()).not.toBeNull();
    trigger.dispatchEvent(new MouseEvent('mouseleave'));
    vi.advanceTimersByTime(199);
    expect(tip()).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(tip()).toBeNull();
  });

  it('updates visible text safely and closes when disabled or cleared', async () => {
    const { fixture, trigger, host } = await setup();
    trigger.dispatchEvent(new MouseEvent('mouseenter'));
    host.text.set('<b>Plain text</b>');
    await fixture.whenStable();
    expect(tip()?.textContent).toContain('<b>Plain text</b>');
    expect(tip()?.querySelector('b')).toBeNull();
    host.disabled.set(true);
    await fixture.whenStable();
    expect(tip()).toBeNull();
    host.disabled.set(false);
    await fixture.whenStable();
    host.tooltip().show();
    expect(tip()).not.toBeNull();
    host.text.set('');
    await fixture.whenStable();
    expect(tip()).toBeNull();
  });

  it('renders template content and destroys the overlay with its host', async () => {
    const { fixture } = await setup();
    fixture.nativeElement.querySelectorAll('button')[1].dispatchEvent(new MouseEvent('mouseenter'));
    expect(tip()?.querySelector('strong')?.textContent).toBe('Custom hint');
    fixture.destroy();
    expect(tip()).toBeNull();
  });

  it('allows moving the pointer onto a hoverable tooltip', async () => {
    const { fixture, trigger, host } = await setup();
    host.autoHide.set(false);
    await fixture.whenStable();
    vi.useFakeTimers();
    trigger.dispatchEvent(new MouseEvent('mouseenter'));
    trigger.dispatchEvent(new MouseEvent('mouseleave'));
    tip()!.dispatchEvent(new MouseEvent('mouseenter'));
    vi.advanceTimersByTime(150);
    expect(tip()).not.toBeNull();
    tip()!.dispatchEvent(new MouseEvent('mouseleave'));
    vi.advanceTimersByTime(100);
    expect(tip()).toBeNull();
  });

  it('flips a right tooltip to the left and follows scroll', async () => {
    const { trigger } = await setup();
    const width = document.documentElement.clientWidth || window.innerWidth;
    const rect = vi
      .spyOn(trigger, 'getBoundingClientRect')
      .mockReturnValue({
        left: width - 30,
        right: width - 10,
        top: 100,
        bottom: 130,
        width: 20,
        height: 30,
      } as DOMRect);
    trigger.dispatchEvent(new MouseEvent('mouseenter'));
    vi.spyOn(tip()!, 'getBoundingClientRect').mockReturnValue({
      width: 100,
      height: 40,
    } as DOMRect);
    document.dispatchEvent(new Event('scroll'));
    expect(tip()?.dataset['position']).toBe('left');
    expect(tip()?.style.left).toBe(`${width - 138}px`);
    rect.mockReturnValue({
      left: 10,
      right: 30,
      top: 100,
      bottom: 130,
      width: 20,
      height: 30,
    } as DOMRect);
    window.dispatchEvent(new Event('resize'));
    expect(tip()?.dataset['position']).toBe('right');
  });
});
